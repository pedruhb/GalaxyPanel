"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserManagementService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const LogService_1 = require("./LogService");
class UserManagementService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
    }
    /**
     * Buscar usuário por ID ou username
     */
    async findUser(identifier) {
        try {
            const isNumeric = typeof identifier === 'number' || /^\d+$/.test(identifier.toString());
            let sql;
            let params;
            if (isNumeric) {
                sql = `
          SELECT id, username, figure, gender, motto, credits, diamonds, duckets,
                 last_online, online, ip_current, ip_registered, home_room, rank,
                 created_at, updated_at
          FROM users
          WHERE id = ?
        `;
                params = [parseInt(identifier.toString())];
            }
            else {
                sql = `
          SELECT id, username, figure, gender, motto, credits, diamonds, duckets,
                 last_online, online, ip_current, ip_registered, home_room, rank,
                 created_at, updated_at
          FROM users
          WHERE username = ?
        `;
                params = [identifier.toString()];
            }
            const rows = await this.db.query(sql, params);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                username: row.username,
                figure: row.figure,
                gender: row.gender,
                motto: row.motto,
                credits: row.credits,
                diamonds: row.diamonds,
                duckets: row.duckets,
                last_online: row.last_online ? new Date(row.last_online) : undefined,
                online: row.online === 1,
                ip_current: row.ip_current,
                ip_registered: row.ip_registered,
                home_room: row.home_room,
                rank: row.rank,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar usuário:', error);
            return null;
        }
    }
    /**
     * Listar usuários com filtros
     */
    async listUsers(filters = {}) {
        try {
            const page = Math.max(1, filters.page || 1);
            const limit = Math.min(100, Math.max(10, filters.limit || 50));
            const offset = (page - 1) * limit;
            let conditions = [];
            let params = [];
            if (filters.online !== undefined) {
                conditions.push('online = ?');
                params.push(filters.online ? 1 : 0);
            }
            if (filters.rank_min !== undefined) {
                conditions.push('rank >= ?');
                params.push(filters.rank_min);
            }
            if (filters.rank_max !== undefined) {
                conditions.push('rank <= ?');
                params.push(filters.rank_max);
            }
            if (filters.credits_min !== undefined) {
                conditions.push('credits >= ?');
                params.push(filters.credits_min);
            }
            if (filters.credits_max !== undefined) {
                conditions.push('credits <= ?');
                params.push(filters.credits_max);
            }
            if (filters.search && filters.search.trim()) {
                conditions.push('(username LIKE ? OR motto LIKE ?)');
                const searchPattern = `%${filters.search.trim()}%`;
                params.push(searchPattern, searchPattern);
            }
            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
            // Contar total
            const countSql = `SELECT COUNT(*) as total FROM users ${whereClause}`;
            const countRows = await this.db.query(countSql, params);
            const total = countRows[0].total;
            // Buscar usuários
            const sql = `
        SELECT id, username, figure, gender, motto, credits, diamonds, duckets,
               last_online, online, ip_current, ip_registered, home_room, rank,
               created_at, updated_at
        FROM users
        ${whereClause}
        ORDER BY
          CASE WHEN online = 1 THEN 0 ELSE 1 END,
          last_online DESC,
          username ASC
        LIMIT ? OFFSET ?
      `;
            params.push(limit, offset);
            const rows = await this.db.query(sql, params);
            const users = rows.map(row => ({
                id: row.id,
                username: row.username,
                figure: row.figure,
                gender: row.gender,
                motto: row.motto,
                credits: row.credits,
                diamonds: row.diamonds,
                duckets: row.duckets,
                last_online: row.last_online ? new Date(row.last_online) : undefined,
                online: row.online === 1,
                ip_current: row.ip_current,
                ip_registered: row.ip_registered,
                home_room: row.home_room,
                rank: row.rank,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
            return {
                users,
                total,
                page,
                pages: Math.ceil(total / limit)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar usuários:', error);
            return { users: [], total: 0, page: 1, pages: 0 };
        }
    }
    /**
     * Atualizar usuário
     */
    async updateUser(userId, updates) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (updates.motto !== undefined) {
                updateFields.push('motto = ?');
                updateValues.push(updates.motto.trim());
            }
            if (updates.credits !== undefined) {
                updateFields.push('credits = ?');
                updateValues.push(Math.max(0, updates.credits));
            }
            if (updates.diamonds !== undefined) {
                updateFields.push('diamonds = ?');
                updateValues.push(Math.max(0, updates.diamonds));
            }
            if (updates.duckets !== undefined) {
                updateFields.push('duckets = ?');
                updateValues.push(Math.max(0, updates.duckets));
            }
            if (updates.rank !== undefined) {
                updateFields.push('rank = ?');
                updateValues.push(Math.max(1, updates.rank));
            }
            if (updates.home_room !== undefined) {
                updateFields.push('home_room = ?');
                updateValues.push(updates.home_room);
            }
            if (updateFields.length === 0) {
                return await this.findUser(userId);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(userId);
            const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            const user = await this.findUser(userId);
            if (user) {
                logger_1.Logger.info(`Usuário atualizado: ${user.username} (ID: ${userId})`);
                // Registrar log
                await this.logService.logUserAction(userId, 'PROFILE_UPDATED', `Perfil do usuário ${user.username} atualizado`, undefined);
            }
            return user;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar usuário:', error);
            throw error;
        }
    }
    /**
     * Obter inventário do usuário
     */
    async getUserInventory(userId, type, page = 1, limit = 50) {
        try {
            const offset = (page - 1) * limit;
            let conditions = ['ui.user_id = ?'];
            let params = [userId];
            if (type) {
                conditions.push('ui.type = ?');
                params.push(type);
            }
            const whereClause = conditions.join(' AND ');
            // Contar total
            const countSql = `
        SELECT COUNT(*) as total
        FROM user_inventory ui
        WHERE ${whereClause}
      `;
            const countRows = await this.db.query(countSql, params);
            const total = countRows[0].total;
            // Buscar itens
            const sql = `
        SELECT ui.id, ui.user_id, ui.item_id, ui.item_name, ui.type, ui.amount, ui.rare, ui.created_at
        FROM user_inventory ui
        WHERE ${whereClause}
        ORDER BY ui.rare DESC, ui.created_at DESC
        LIMIT ? OFFSET ?
      `;
            params.push(limit, offset);
            const rows = await this.db.query(sql, params);
            const items = rows.map(row => ({
                id: row.id,
                user_id: row.user_id,
                item_id: row.item_id,
                item_name: row.item_name,
                type: row.type,
                amount: row.amount,
                rare: row.rare === 1,
                created_at: new Date(row.created_at)
            }));
            return {
                items,
                total,
                page,
                pages: Math.ceil(total / limit)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter inventário do usuário:', error);
            return { items: [], total: 0, page: 1, pages: 0 };
        }
    }
    /**
     * Dar item ao usuário
     */
    async giveItemToUser(userId, itemId, itemName, type, amount = 1) {
        try {
            // Verificar se usuário existe
            const user = await this.findUser(userId);
            if (!user) {
                throw new Error('Usuário não encontrado');
            }
            // Se for badge, verificar se já tem
            if (type === 'badge') {
                const existingBadge = await this.db.query('SELECT id FROM user_inventory WHERE user_id = ? AND item_id = ? AND type = "badge"', [userId, itemId]);
                if (existingBadge.length > 0) {
                    throw new Error('Usuário já possui este badge');
                }
            }
            const sql = `
        INSERT INTO user_inventory (user_id, item_id, item_name, type, amount, rare, created_at)
        VALUES (?, ?, ?, ?, ?, FALSE, NOW())
      `;
            await this.db.query(sql, [userId, itemId, itemName, type, amount]);
            logger_1.Logger.info(`Item dado ao usuário: ${itemName} x${amount} para ${user.username}`);
            // Registrar log
            await this.logService.logAdminAction(0, 'ITEM_GIVEN', `Item ${itemName} x${amount} dado ao usuário ${user.username}`, undefined);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao dar item ao usuário:', error);
            throw error;
        }
    }
    /**
     * Remover item do usuário
     */
    async removeItemFromUser(userId, itemId, type, amount) {
        try {
            const user = await this.findUser(userId);
            if (!user) {
                throw new Error('Usuário não encontrado');
            }
            if (amount && amount > 0) {
                // Diminuir quantidade
                const sql = `
          UPDATE user_inventory
          SET amount = GREATEST(0, amount - ?)
          WHERE user_id = ? AND item_id = ? AND type = ?
        `;
                await this.db.query(sql, [amount, userId, itemId, type]);
            }
            else {
                // Remover completamente
                const sql = 'DELETE FROM user_inventory WHERE user_id = ? AND item_id = ? AND type = ?';
                await this.db.query(sql, [userId, itemId, type]);
            }
            logger_1.Logger.info(`Item removido do usuário: item ${itemId} (${type}) de ${user.username}`);
            // Registrar log
            await this.logService.logAdminAction(0, 'ITEM_REMOVED', `Item ${itemId} (${type}) removido do usuário ${user.username}`, undefined);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover item do usuário:', error);
            throw error;
        }
    }
    /**
     * Listar staff
     */
    async getStaff(onlineOnly = false) {
        try {
            let sql = `
        SELECT u.id, u.username, u.rank, r.name as rank_name, u.motto, u.last_online, u.online,
               GROUP_CONCAT(p.name) as permissions, u.created_at
        FROM users u
        LEFT JOIN ranks r ON u.rank = r.id
        LEFT JOIN rank_permissions rp ON r.id = rp.rank_id
        LEFT JOIN permissions p ON rp.permission_id = p.id
        WHERE u.rank > 1
      `;
            const params = [];
            if (onlineOnly) {
                sql += ' AND u.online = 1';
            }
            sql += `
        GROUP BY u.id
        ORDER BY u.rank DESC, u.online DESC, u.last_online DESC
      `;
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                user_id: row.id,
                username: row.username,
                rank: row.rank,
                rank_name: row.rank_name || `Rank ${row.rank}`,
                permissions: row.permissions ? row.permissions.split(',') : [],
                motto: row.motto,
                last_login: row.last_online ? new Date(row.last_online) : undefined,
                online: row.online === 1,
                created_at: new Date(row.created_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar staff:', error);
            return [];
        }
    }
    /**
     * Listar quartos
     */
    async getRooms(filters = {}) {
        try {
            const page = Math.max(1, filters.page || 1);
            const limit = Math.min(100, Math.max(10, filters.limit || 50));
            const offset = (page - 1) * limit;
            let conditions = [];
            let params = [];
            if (filters.owner_id) {
                conditions.push('owner_id = ?');
                params.push(filters.owner_id);
            }
            if (filters.category) {
                conditions.push('category = ?');
                params.push(filters.category);
            }
            if (filters.search && filters.search.trim()) {
                conditions.push('(name LIKE ? OR description LIKE ?)');
                const searchPattern = `%${filters.search.trim()}%`;
                params.push(searchPattern, searchPattern);
            }
            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
            // Contar total
            const countSql = `SELECT COUNT(*) as total FROM rooms ${whereClause}`;
            const countRows = await this.db.query(countSql, params);
            const total = countRows[0].total;
            // Buscar quartos
            const sql = `
        SELECT r.id, r.owner_id, u.username as owner_name, r.name, r.description, r.model,
               r.users_now, r.users_max, r.score, r.category, r.password, r.thumbnail,
               r.allow_pets, r.allow_pets_eat, r.allow_walkthrough, r.allow_hide_walls,
               r.wall_thickness, r.floor_thickness, r.chat_mode, r.chat_weight,
               r.chat_speed, r.chat_hearing_distance, r.chat_protection, r.created_at
        FROM rooms r
        LEFT JOIN users u ON r.owner_id = u.id
        ${whereClause}
        ORDER BY r.users_now DESC, r.score DESC, r.created_at DESC
        LIMIT ? OFFSET ?
      `;
            params.push(limit, offset);
            const rows = await this.db.query(sql, params);
            const rooms = rows.map(row => ({
                id: row.id,
                owner_id: row.owner_id,
                owner_name: row.owner_name || 'Unknown',
                name: row.name,
                description: row.description,
                model: row.model,
                users_now: row.users_now,
                users_max: row.users_max,
                score: row.score,
                category: row.category,
                password: row.password,
                thumbnail: row.thumbnail,
                allow_pets: row.allow_pets === 1,
                allow_pets_eat: row.allow_pets_eat === 1,
                allow_walkthrough: row.allow_walkthrough === 1,
                allow_hide_walls: row.allow_hide_walls === 1,
                wall_thickness: row.wall_thickness,
                floor_thickness: row.floor_thickness,
                chat_mode: row.chat_mode,
                chat_weight: row.chat_weight,
                chat_speed: row.chat_speed,
                chat_hearing_distance: row.chat_hearing_distance,
                chat_protection: row.chat_protection,
                created_at: new Date(row.created_at)
            }));
            return {
                rooms,
                total,
                page,
                pages: Math.ceil(total / limit)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar quartos:', error);
            return { rooms: [], total: 0, page: 1, pages: 0 };
        }
    }
    /**
     * Atualizar quarto
     */
    async updateRoom(roomId, updates) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (updates.name !== undefined) {
                if (!updates.name.trim()) {
                    throw new Error('Nome do quarto é obrigatório');
                }
                updateFields.push('name = ?');
                updateValues.push(updates.name.trim());
            }
            if (updates.description !== undefined) {
                updateFields.push('description = ?');
                updateValues.push(updates.description || '');
            }
            if (updates.users_max !== undefined) {
                updateFields.push('users_max = ?');
                updateValues.push(Math.max(1, Math.min(100, updates.users_max)));
            }
            if (updates.password !== undefined) {
                updateFields.push('password = ?');
                updateValues.push(updates.password || null);
            }
            if (updates.allow_pets !== undefined) {
                updateFields.push('allow_pets = ?');
                updateValues.push(updates.allow_pets ? 1 : 0);
            }
            if (updates.allow_pets_eat !== undefined) {
                updateFields.push('allow_pets_eat = ?');
                updateValues.push(updates.allow_pets_eat ? 1 : 0);
            }
            if (updates.allow_walkthrough !== undefined) {
                updateFields.push('allow_walkthrough = ?');
                updateValues.push(updates.allow_walkthrough ? 1 : 0);
            }
            if (updates.allow_hide_walls !== undefined) {
                updateFields.push('allow_hide_walls = ?');
                updateValues.push(updates.allow_hide_walls ? 1 : 0);
            }
            if (updates.chat_mode !== undefined) {
                updateFields.push('chat_mode = ?');
                updateValues.push(Math.max(0, Math.min(2, updates.chat_mode)));
            }
            if (updates.chat_speed !== undefined) {
                updateFields.push('chat_speed = ?');
                updateValues.push(Math.max(0, Math.min(2, updates.chat_speed)));
            }
            if (updateFields.length === 0) {
                return await this.getRoomById(roomId);
            }
            updateValues.push(roomId);
            const sql = `UPDATE rooms SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            const room = await this.getRoomById(roomId);
            if (room) {
                logger_1.Logger.info(`Quarto atualizado: ${room.name} (ID: ${roomId})`);
                // Registrar log
                await this.logService.logAdminAction(0, 'ROOM_UPDATED', `Quarto ${room.name} atualizado`, undefined);
            }
            return room;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar quarto:', error);
            throw error;
        }
    }
    /**
     * Buscar quarto por ID
     */
    async getRoomById(roomId) {
        try {
            const result = await this.getRooms({ page: 1, limit: 1 });
            const rooms = result.rooms.filter(r => r.id === roomId);
            return rooms.length > 0 ? rooms[0] : null;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar quarto por ID:', error);
            return null;
        }
    }
    /**
     * Obter estatísticas dos usuários
     */
    async getUserStats() {
        try {
            // Estatísticas gerais
            const generalStats = await this.db.query(`
        SELECT
          COUNT(*) as total_users,
          SUM(CASE WHEN online = 1 THEN 1 ELSE 0 END) as online_users,
          SUM(credits) as total_credits,
          SUM(diamonds) as total_diamonds,
          SUM(duckets) as total_duckets
        FROM users
      `);
            // Usuários por rank
            const rankStats = await this.db.query(`
        SELECT rank, COUNT(*) as count
        FROM users
        GROUP BY rank
        ORDER BY rank
      `);
            const usersByRank = {};
            rankStats.forEach(row => {
                usersByRank[`Rank ${row.rank}`] = row.count;
            });
            // Top usuários
            const topCredits = await this.db.query(`
        SELECT id, username, credits
        FROM users
        ORDER BY credits DESC
        LIMIT 10
      `);
            const topDiamonds = await this.db.query(`
        SELECT id, username, diamonds
        FROM users
        ORDER BY diamonds DESC
        LIMIT 10
      `);
            const topDuckets = await this.db.query(`
        SELECT id, username, duckets
        FROM users
        ORDER BY duckets DESC
        LIMIT 10
      `);
            return {
                total_users: generalStats[0].total_users || 0,
                online_users: generalStats[0].online_users || 0,
                total_credits: generalStats[0].total_credits || 0,
                total_diamonds: generalStats[0].total_diamonds || 0,
                total_duckets: generalStats[0].total_duckets || 0,
                users_by_rank: usersByRank,
                top_credits: topCredits.map(row => ({
                    id: row.id,
                    username: row.username,
                    credits: row.credits
                })),
                top_diamonds: topDiamonds.map(row => ({
                    id: row.id,
                    username: row.username,
                    diamonds: row.diamonds
                })),
                top_duckets: topDuckets.map(row => ({
                    id: row.id,
                    username: row.username,
                    duckets: row.duckets
                }))
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos usuários:', error);
            return {
                total_users: 0,
                online_users: 0,
                total_credits: 0,
                total_diamonds: 0,
                total_duckets: 0,
                users_by_rank: {},
                top_credits: [],
                top_diamonds: [],
                top_duckets: []
            };
        }
    }
    /**
     * Kick usuário do quarto
     */
    async kickUserFromRoom(userId, roomId, reason) {
        try {
            // Verificar se usuário está no quarto
            const roomUser = await this.db.query('SELECT id FROM room_users WHERE user_id = ? AND room_id = ?', [userId, roomId]);
            if (roomUser.length === 0) {
                throw new Error('Usuário não está neste quarto');
            }
            // Remover usuário do quarto
            await this.db.query('DELETE FROM room_users WHERE user_id = ? AND room_id = ?', [userId, roomId]);
            const user = await this.findUser(userId);
            if (user) {
                logger_1.Logger.info(`Usuário kickado do quarto: ${user.username} do quarto ${roomId}`);
                // Registrar log
                await this.logService.logAdminAction(0, 'USER_KICKED_FROM_ROOM', `Usuário ${user.username} kickado do quarto ${roomId}${reason ? `: ${reason}` : ''}`, undefined);
            }
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao kickar usuário do quarto:', error);
            throw error;
        }
    }
    /**
     * Banir usuário do quarto
     */
    async banUserFromRoom(userId, roomId, reason) {
        try {
            const user = await this.findUser(userId);
            if (!user) {
                throw new Error('Usuário não encontrado');
            }
            // Verificar se já está banido
            const existingBan = await this.db.query('SELECT id FROM room_bans WHERE user_id = ? AND room_id = ?', [userId, roomId]);
            if (existingBan.length > 0) {
                throw new Error('Usuário já está banido deste quarto');
            }
            // Adicionar ban
            await this.db.query('INSERT INTO room_bans (user_id, room_id, reason, created_at) VALUES (?, ?, ?, NOW())', [userId, roomId, reason || 'Banido pelo staff']);
            logger_1.Logger.info(`Usuário banido do quarto: ${user.username} do quarto ${roomId}`);
            // Registrar log
            await this.logService.logAdminAction(0, 'USER_BANNED_FROM_ROOM', `Usuário ${user.username} banido do quarto ${roomId}${reason ? `: ${reason}` : ''}`, undefined);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao banir usuário do quarto:', error);
            throw error;
        }
    }
}
exports.UserManagementService = UserManagementService;
//# sourceMappingURL=UserManagementService.js.map