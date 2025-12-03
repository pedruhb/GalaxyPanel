"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HotelDashboardService = void 0;
const promise_1 = __importDefault(require("mysql2/promise"));
const logger_1 = require("../utils/logger");
const ServerService_1 = require("./ServerService");
class HotelDashboardService {
    constructor() {
        this.serverService = new ServerService_1.ServerService();
    }
    /**
     * Conecta à base de dados do servidor do usuário
     */
    async connectToHotelDB(serverId) {
        const server = await this.serverService.findById(serverId);
        if (!server) {
            throw new Error('Servidor não encontrado');
        }
        // Configuração da conexão para o banco do hotel
        const connectionConfig = {
            host: process.env.DB_HOST || 'localhost',
            user: `hotel_${server.username}`,
            password: process.env.DB_PASSWORD || '',
            database: `hotel_${server.username}`,
            port: parseInt(process.env.DB_PORT || '3306')
        };
        try {
            const connection = await promise_1.default.createConnection(connectionConfig);
            logger_1.Logger.info(`Conectado à DB do hotel: ${server.usuario}`);
            return connection;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao conectar à DB do hotel ${server.usuario}:`, error);
            throw new Error('Não foi possível conectar à base de dados do servidor');
        }
    }
    /**
     * Obtém estatísticas gerais do hotel
     */
    async getHotelStats(serverId) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            // Buscar estatísticas básicas
            const [userStats] = await connection.execute(`
        SELECT
          COUNT(*) as total_users,
          SUM(CASE WHEN online = '1' THEN 1 ELSE 0 END) as online_users
        FROM users
      `);
            const [roomStats] = await connection.execute(`
        SELECT
          COUNT(*) as total_rooms,
          SUM(CASE WHEN state = '1' THEN 1 ELSE 0 END) as active_rooms
        FROM rooms
      `);
            const [currencyStats] = await connection.execute(`
        SELECT
          SUM(credits) as total_credits,
          SUM(activity_points) as total_pixels,
          SUM(vip_points) as total_diamonds
        FROM users
      `);
            const [furnitureStats] = await connection.execute(`
        SELECT COUNT(*) as total_furniture FROM items
      `);
            // Calcular usuários online (baseado na última atividade)
            const [onlineUsers] = await connection.execute(`
        SELECT COUNT(*) as online_count
        FROM users
        WHERE last_online > DATE_SUB(NOW(), INTERVAL 5 MINUTE)
      `);
            return {
                total_users: userStats[0]?.total_users || 0,
                online_users: onlineUsers[0]?.online_count || 0,
                rooms_loaded: roomStats[0]?.total_rooms || 0,
                total_credits: currencyStats[0]?.total_credits || 0,
                total_pixels: currencyStats[0]?.total_pixels || 0,
                total_diamonds: currencyStats[0]?.total_diamonds || 0,
                active_rooms: roomStats[0]?.active_rooms || 0,
                total_furniture: furnitureStats[0]?.total_furniture || 0
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas do hotel:', error);
            return {
                total_users: 0,
                online_users: 0,
                rooms_loaded: 0,
                total_credits: 0,
                total_pixels: 0,
                total_diamonds: 0,
                active_rooms: 0,
                total_furniture: 0
            };
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Obtém dados de atividade de usuários (últimos 30 dias)
     */
    async getUserActivityData(serverId, days = 30) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            const [rows] = await connection.execute(`
        SELECT
          DATE(timestamp) as date,
          SUM(CASE WHEN type = 1 THEN 1 ELSE 0 END) as logins,
          0 as registrations,  -- Não temos dados de registro na tabela user_logs
          0 as purchases        -- Não temos dados de compra na tabela user_logs
        FROM user_logs
        WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)
          AND type = 1  -- Apenas logins
        GROUP BY DATE(timestamp)
        ORDER BY date DESC
        LIMIT ?
      `, [days, days]);
            return rows.map(row => ({
                date: row.date,
                logins: row.logins || 0,
                registrations: row.registrations || 0,
                purchases: row.purchases || 0
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter dados de atividade de usuários:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Obtém dados de receita (últimos 30 dias)
     */
    async getRevenueData(serverId, days = 30) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            const [rows] = await connection.execute(`
        SELECT
          DATE(timestamp) as date,
          SUM(CASE WHEN currency = 'credits' THEN amount ELSE 0 END) as credits,
          SUM(CASE WHEN currency = 'pixels' THEN amount ELSE 0 END) as pixels,
          SUM(CASE WHEN currency = 'diamonds' THEN amount ELSE 0 END) as diamonds,
          SUM(amount) as total
        FROM purchase_logs
        WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(timestamp)
        ORDER BY date DESC
        LIMIT ?
      `, [days, days]);
            return rows.map(row => ({
                date: row.date,
                credits: row.credits || 0,
                pixels: row.pixels || 0,
                diamonds: row.diamonds || 0,
                total: row.total || 0
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter dados de receita:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Obtém top usuários por créditos
     */
    async getTopUsers(serverId, limit = 10) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            const [rows] = await connection.execute(`
        SELECT
          id,
          username,
          look,
          credits,
          activity_points as pixels,
          vip_points as diamonds,
          last_online
        FROM users
        WHERE rank > 1  -- Excluir bots/usuários do sistema
        ORDER BY credits DESC
        LIMIT ?
      `, [limit]);
            return rows.map(row => ({
                id: row.id,
                username: row.username,
                look: row.look,
                credits: row.credits || 0,
                pixels: row.pixels || 0,
                diamonds: row.diamonds || 0,
                last_online: new Date(row.last_online)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter top usuários:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Obtém mensagens recentes do chat
     */
    async getRecentMessages(serverId, limit = 20) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            const [rows] = await connection.execute(`
        SELECT
          cl.id,
          cl.user_from_id as user_id,
          u.username,
          cl.message,
          cl.timestamp,
          cl.room_id,
          r.name as room_name
        FROM chatlogs cl
        LEFT JOIN users u ON cl.user_from_id = u.id
        LEFT JOIN rooms r ON cl.room_id = r.id
        WHERE cl.timestamp >= DATE_SUB(NOW(), INTERVAL 1 HOUR)  -- Última hora
          AND LENGTH(cl.message) > 3  -- Evitar mensagens muito curtas
        ORDER BY cl.timestamp DESC
        LIMIT ?
      `, [limit]);
            return rows.map(row => ({
                id: row.id,
                user_id: row.user_id,
                username: row.username,
                message: row.message,
                timestamp: new Date(row.timestamp),
                room_id: row.room_id,
                room_name: row.room_name
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter mensagens recentes:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Obtém dados completos do dashboard
     */
    async getDashboardData(serverId) {
        const [stats, userActivity, revenue, topUsers, recentMessages] = await Promise.all([
            this.getHotelStats(serverId),
            this.getUserActivityData(serverId),
            this.getRevenueData(serverId),
            this.getTopUsers(serverId),
            this.getRecentMessages(serverId)
        ]);
        return {
            stats,
            user_activity: userActivity,
            revenue,
            top_users: topUsers,
            recent_messages: recentMessages,
            last_updated: new Date()
        };
    }
    /**
     * Busca usuários do hotel
     */
    async getHotelUsers(serverId, filters = {}) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            let sql = `
        SELECT
          id,
          username,
          real_name,
          mail,
          mail_verified,
          motto,
          look,
          gender,
          rank,
          credits,
          pixels,
          points,
          online,
          last_online,
          account_created,
          ip_current,
          role
        FROM users
        WHERE 1=1
      `;
            const params = [];
            if (filters.online !== undefined) {
                sql += ' AND online = ?';
                params.push(filters.online ? '1' : '0');
            }
            if (filters.username) {
                sql += ' AND username LIKE ?';
                params.push(`%${filters.username}%`);
            }
            if (filters.rank !== undefined) {
                sql += ' AND rank = ?';
                params.push(filters.rank);
            }
            sql += ' ORDER BY last_online DESC, username ASC';
            if (filters.limit) {
                sql += ' LIMIT ?';
                params.push(filters.limit);
                if (filters.offset) {
                    sql += ' OFFSET ?';
                    params.push(filters.offset);
                }
            }
            const [rows] = await connection.execute(sql, params);
            return rows.map(row => ({
                id: row.id,
                username: row.username,
                real_name: row.real_name,
                mail: row.mail,
                mail_verified: row.mail_verified === '1',
                motto: row.motto,
                look: row.look,
                gender: row.gender,
                rank: row.rank,
                credits: row.credits,
                pixels: row.pixels,
                points: row.points,
                online: row.online === '1',
                last_online: new Date(row.last_online * 1000), // Unix timestamp
                account_created: new Date(row.account_created * 1000), // Unix timestamp
                ip_current: row.ip_current,
                role: row.role
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar usuários do hotel:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Busca permissões disponíveis
     */
    async getPermissions(serverId) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            const [rows] = await connection.execute(`
        SELECT id, rank_name
        FROM permissions
        ORDER BY id ASC
      `);
            return rows.map(row => ({
                id: row.id,
                rank_name: row.rank_name
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar permissões:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Busca um usuário específico
     */
    async getHotelUser(serverId, userId) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            const [rows] = await connection.execute(`
        SELECT
          id,
          username,
          real_name,
          mail,
          mail_verified,
          motto,
          look,
          gender,
          rank,
          credits,
          pixels,
          points,
          online,
          last_online,
          account_created,
          ip_current,
          role
        FROM users
        WHERE id = ?
      `, [userId]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                username: row.username,
                real_name: row.real_name,
                mail: row.mail,
                mail_verified: row.mail_verified === '1',
                motto: row.motto,
                look: row.look,
                gender: row.gender,
                rank: row.rank,
                credits: row.credits,
                pixels: row.pixels,
                points: row.points,
                online: row.online === '1',
                last_online: new Date(row.last_online * 1000),
                account_created: new Date(row.account_created * 1000),
                ip_current: row.ip_current,
                role: row.role
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar usuário do hotel:', error);
            return null;
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Atualiza um usuário do hotel
     */
    async updateHotelUser(serverId, userId, updates) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            const updateFields = [];
            const params = [];
            if (updates.mail !== undefined) {
                updateFields.push('mail = ?');
                params.push(updates.mail);
            }
            if (updates.motto !== undefined) {
                updateFields.push('motto = ?');
                params.push(updates.motto);
            }
            if (updates.rank !== undefined) {
                updateFields.push('rank = ?');
                params.push(updates.rank);
            }
            if (updateFields.length === 0) {
                return false;
            }
            const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
            params.push(userId);
            const [result] = await connection.execute(sql, params);
            return result.affectedRows > 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar usuário do hotel:', error);
            return false;
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Buscar hotéis criados recentemente (últimos N hotéis)
     */
    async getRecentHotels(limit = 5) {
        try {
            // Buscar servidores criados recentemente na base administrativa
            const rows = await this.serverService.db.query(`
        SELECT
          s.id,
          s.usuario,
          s.hotel_nome,
          s.hotel_url,
          s.cliente_email,
          s.created_at as data_criacao
        FROM servers s
        WHERE s.hotel_nome IS NOT NULL AND s.hotel_url IS NOT NULL
        ORDER BY s.created_at DESC
        LIMIT ?
      `, [limit]);
            return rows.map(row => ({
                id: row.id,
                usuario: row.usuario,
                hotel_nome: row.hotel_nome,
                hotel_url: row.hotel_url,
                cliente_email: row.cliente_email,
                data_criacao: Math.floor(new Date(row.data_criacao).getTime() / 1000) // timestamp em segundos
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar hotéis recentes:', error);
            return [];
        }
    }
    /**
     * Obtém informações do servidor do usuário
     */
    async getServerInfo(serverId) {
        // Por enquanto retorna informações básicas
        // Futuramente pode ser expandido para buscar dados reais do servidor
        return {
            disk_usage: {
                used: 0, // Será implementado quando houver integração com HestiaCP
                total: 1000, // MB
                percentage: 0
            }
        };
    }
}
exports.HotelDashboardService = HotelDashboardService;
//# sourceMappingURL=HotelDashboardService.js.map