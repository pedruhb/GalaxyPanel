"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HotelLogsService = void 0;
const promise_1 = __importDefault(require("mysql2/promise"));
const logger_1 = require("../utils/logger");
const ServerService_1 = require("./ServerService");
class HotelLogsService {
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
        // As credenciais da DB do hotel podem estar armazenadas de forma diferente
        // Por enquanto, assumiremos que temos acesso direto ou via configuração
        // Em produção, isso deveria vir de uma configuração segura
        const connectionConfig = {
            host: process.env.DB_HOST || 'localhost',
            user: `hotel_${server.username}`, // Usuário específico do hotel
            password: process.env.DB_PASSWORD || '',
            database: `hotel_${server.username}`, // Database específica do hotel
            port: parseInt(process.env.DB_PORT || '3306')
        };
        try {
            const connection = await promise_1.default.createConnection(connectionConfig);
            logger_1.Logger.info(`Conectado à DB do hotel: ${server.username}`);
            return connection;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao conectar à DB do hotel ${server.username}:`, error);
            throw new Error('Não foi possível conectar à base de dados do servidor');
        }
    }
    /**
     * Busca logs do chat/conversas
     */
    async getChatLogs(serverId, filters = {}) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            let sql = `
        SELECT
          id,
          user_from_id as user_id,
          (SELECT username FROM users WHERE id = user_from_id) as username,
          'chat' as type,
          message,
          'chat' as category,
          timestamp,
          NULL as ip
        FROM chatlogs
        WHERE 1=1
      `;
            const params = [];
            if (filters.user_id) {
                sql += ' AND user_from_id = ?';
                params.push(filters.user_id);
            }
            if (filters.username) {
                sql += ' AND user_from_id IN (SELECT id FROM users WHERE username LIKE ?)';
                params.push(`%${filters.username}%`);
            }
            if (filters.date_from) {
                sql += ' AND timestamp >= ?';
                params.push(filters.date_from);
            }
            if (filters.date_to) {
                sql += ' AND timestamp <= ?';
                params.push(filters.date_to);
            }
            sql += ' ORDER BY timestamp DESC';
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
                user_id: row.user_id,
                username: row.username,
                type: row.type,
                message: row.message,
                category: row.category,
                timestamp: new Date(row.timestamp),
                ip: row.ip
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs de chat:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Busca logs de comandos do console
     */
    async getConsoleLogs(serverId, filters = {}) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            let sql = `
        SELECT
          id,
          user_id,
          (SELECT username FROM users WHERE id = user_id) as username,
          'command' as type,
          CONCAT('Comando: ', command, ' - Resultado: ', result) as message,
          'console' as category,
          timestamp,
          NULL as ip
        FROM commandlogs
        WHERE 1=1
      `;
            const params = [];
            if (filters.user_id) {
                sql += ' AND user_id = ?';
                params.push(filters.user_id);
            }
            if (filters.username) {
                sql += ' AND user_id IN (SELECT id FROM users WHERE username LIKE ?)';
                params.push(`%${filters.username}%`);
            }
            if (filters.date_from) {
                sql += ' AND timestamp >= ?';
                params.push(filters.date_from);
            }
            if (filters.date_to) {
                sql += ' AND timestamp <= ?';
                params.push(filters.date_to);
            }
            sql += ' ORDER BY timestamp DESC';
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
                user_id: row.user_id,
                username: row.username,
                type: row.type,
                message: row.message,
                category: row.category,
                timestamp: new Date(row.timestamp),
                ip: row.ip
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs do console:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Busca logs de login/logout
     */
    async getLoginLogs(serverId, filters = {}) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            let sql = `
        SELECT
          id,
          user_id,
          (SELECT username FROM users WHERE id = user_id) as username,
          CASE WHEN type = 1 THEN 'login' ELSE 'logout' END as type,
          CASE WHEN type = 1 THEN 'Usuário fez login' ELSE 'Usuário fez logout' END as message,
          'login' as category,
          timestamp,
          ip
        FROM user_logs
        WHERE type IN (1, 2)  -- 1 = login, 2 = logout
      `;
            const params = [];
            if (filters.user_id) {
                sql += ' AND user_id = ?';
                params.push(filters.user_id);
            }
            if (filters.username) {
                sql += ' AND user_id IN (SELECT id FROM users WHERE username LIKE ?)';
                params.push(`%${filters.username}%`);
            }
            if (filters.date_from) {
                sql += ' AND timestamp >= ?';
                params.push(filters.date_from);
            }
            if (filters.date_to) {
                sql += ' AND timestamp <= ?';
                params.push(filters.date_to);
            }
            sql += ' ORDER BY timestamp DESC';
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
                user_id: row.user_id,
                username: row.username,
                type: row.type,
                message: row.message,
                category: row.category,
                timestamp: new Date(row.timestamp),
                ip: row.ip
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs de login:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Busca logs de compras/pagamentos
     */
    async getPurchaseLogs(serverId, filters = {}) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            let sql = `
        SELECT
          id,
          user_id,
          (SELECT username FROM users WHERE id = user_id) as username,
          'purchase' as type,
          CONCAT('Comprou: ', item_name, ' por ', amount, ' ', currency) as message,
          'purchase' as category,
          timestamp,
          NULL as ip
        FROM purchase_logs
        WHERE 1=1
      `;
            const params = [];
            if (filters.user_id) {
                sql += ' AND user_id = ?';
                params.push(filters.user_id);
            }
            if (filters.username) {
                sql += ' AND user_id IN (SELECT id FROM users WHERE username LIKE ?)';
                params.push(`%${filters.username}%`);
            }
            if (filters.date_from) {
                sql += ' AND timestamp >= ?';
                params.push(filters.date_from);
            }
            if (filters.date_to) {
                sql += ' AND timestamp <= ?';
                params.push(filters.date_to);
            }
            sql += ' ORDER BY timestamp DESC';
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
                user_id: row.user_id,
                username: row.username,
                type: row.type,
                message: row.message,
                category: row.category,
                timestamp: new Date(row.timestamp),
                ip: row.ip
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs de compras:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Busca logs de staff/admin
     */
    async getStaffLogs(serverId, filters = {}) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            let sql = `
        SELECT
          id,
          user_id,
          (SELECT username FROM users WHERE id = user_id) as username,
          'staff' as type,
          message,
          'staff' as category,
          timestamp,
          NULL as ip
        FROM staff_logs
        WHERE 1=1
      `;
            const params = [];
            if (filters.user_id) {
                sql += ' AND user_id = ?';
                params.push(filters.user_id);
            }
            if (filters.username) {
                sql += ' AND user_id IN (SELECT id FROM users WHERE username LIKE ?)';
                params.push(`%${filters.username}%`);
            }
            if (filters.date_from) {
                sql += ' AND timestamp >= ?';
                params.push(filters.date_from);
            }
            if (filters.date_to) {
                sql += ' AND timestamp <= ?';
                params.push(filters.date_to);
            }
            sql += ' ORDER BY timestamp DESC';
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
                user_id: row.user_id,
                username: row.username,
                type: row.type,
                message: row.message,
                category: row.category,
                timestamp: new Date(row.timestamp),
                ip: row.ip
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs de staff:', error);
            return [];
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
    /**
     * Busca todos os logs (combinado)
     */
    async getAllLogs(serverId, filters = {}) {
        const [chatLogs, consoleLogs, loginLogs, purchaseLogs, staffLogs] = await Promise.all([
            this.getChatLogs(serverId, filters),
            this.getConsoleLogs(serverId, filters),
            this.getLoginLogs(serverId, filters),
            this.getPurchaseLogs(serverId, filters),
            this.getStaffLogs(serverId, filters)
        ]);
        // Combinar todos os logs e ordenar por timestamp
        const allLogs = [...chatLogs, ...consoleLogs, ...loginLogs, ...purchaseLogs, ...staffLogs]
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        // Aplicar paginação se especificada
        if (filters.limit) {
            const offset = filters.offset || 0;
            return allLogs.slice(offset, offset + filters.limit);
        }
        return allLogs;
    }
    /**
     * Busca estatísticas dos logs
     */
    async getLogStats(serverId) {
        let connection = null;
        try {
            connection = await this.connectToHotelDB(serverId);
            // Contagem total por tipo
            const [chatStats] = await connection.execute('SELECT COUNT(*) as count FROM chatlogs');
            const [commandStats] = await connection.execute('SELECT COUNT(*) as count FROM commandlogs');
            const [loginStats] = await connection.execute('SELECT COUNT(*) as count FROM user_logs WHERE type IN (1,2)');
            const [purchaseStats] = await connection.execute('SELECT COUNT(*) as count FROM purchase_logs');
            const [staffStats] = await connection.execute('SELECT COUNT(*) as count FROM staff_logs');
            const logsByType = {
                chat: chatStats[0]?.count || 0,
                command: commandStats[0]?.count || 0,
                login: loginStats[0]?.count || 0,
                purchase: purchaseStats[0]?.count || 0,
                staff: staffStats[0]?.count || 0
            };
            const logsByCategory = {
                chat: logsByType.chat,
                console: logsByType.command,
                login: logsByType.login,
                purchase: logsByType.purchase,
                staff: logsByType.staff
            };
            // Atividade recente (últimas 10 entradas de cada tipo)
            const recentActivity = await this.getAllLogs(serverId, { limit: 10 });
            return {
                total_logs: Object.values(logsByType).reduce((sum, count) => sum + count, 0),
                logs_by_type: logsByType,
                logs_by_category: logsByCategory,
                recent_activity: recentActivity
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas de logs:', error);
            return {
                total_logs: 0,
                logs_by_type: {},
                logs_by_category: {},
                recent_activity: []
            };
        }
        finally {
            if (connection) {
                await connection.end();
            }
        }
    }
}
exports.HotelLogsService = HotelLogsService;
//# sourceMappingURL=HotelLogsService.js.map