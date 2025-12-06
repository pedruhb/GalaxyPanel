"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ModerationService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const LogService_1 = require("./LogService");
class ModerationService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
    }
    /**
     * Listar bans
     */
    async getBans(activeOnly = false, page = 1, limit = 50) {
        try {
            let sql = `
        SELECT id, user_id, username, ip_address, machine_id, reason, moderator_id, moderator_name,
               ban_type, duration, is_active, expires_at, created_at, updated_at
        FROM bans
        WHERE 1=1
      `;
            const params = [];
            if (activeOnly) {
                sql += ' AND is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())';
            }
            sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
            const offset = (page - 1) * limit;
            params.push(limit, offset);
            const rows = await this.db.query(sql, params);
            // Contar total
            const countSql = activeOnly
                ? 'SELECT COUNT(*) as total FROM bans WHERE is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())'
                : 'SELECT COUNT(*) as total FROM bans';
            const countRows = await this.db.query(countSql);
            const total = countRows[0].total;
            const bans = rows.map(row => ({
                id: row.id,
                user_id: row.user_id,
                username: row.username,
                ip_address: row.ip_address,
                machine_id: row.machine_id,
                reason: row.reason,
                moderator_id: row.moderator_id,
                moderator_name: row.moderator_name,
                ban_type: row.ban_type,
                duration: row.duration,
                is_active: row.is_active === 1,
                expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
            return {
                bans,
                total,
                page,
                pages: Math.ceil(total / limit)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar bans:', error);
            return { bans: [], total: 0, page: 1, pages: 0 };
        }
    }
    /**
     * Criar ban
     */
    async createBan(request, moderatorId, moderatorName) {
        try {
            // Validar dados
            if (!request.username && !request.ip_address && !request.machine_id) {
                throw new Error('Pelo menos um identificador (username, IP ou machine ID) é obrigatório');
            }
            if (!request.reason || request.reason.trim().length === 0) {
                throw new Error('Motivo do ban é obrigatório');
            }
            // Calcular data de expiração
            let expiresAt = null;
            if (request.duration && request.duration > 0) {
                expiresAt = new Date();
                expiresAt.setMinutes(expiresAt.getMinutes() + request.duration);
            }
            const sql = `
        INSERT INTO bans (user_id, username, ip_address, machine_id, reason, moderator_id, moderator_name,
                         ban_type, duration, is_active, expires_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                request.user_id || null,
                request.username || null,
                request.ip_address || null,
                request.machine_id || null,
                request.reason.trim(),
                moderatorId,
                moderatorName,
                request.ban_type,
                request.duration || null,
                expiresAt
            ]);
            const banId = result.insertId;
            logger_1.Logger.info(`Ban criado: ${request.username || request.ip_address || request.machine_id} (ID: ${banId})`);
            // Registrar log
            await this.logService.logAdminAction(moderatorId, 'BAN_CREATED', `Ban criado para ${request.username || request.ip_address || request.machine_id}: ${request.reason}`, undefined);
            const ban = await this.getBanById(banId);
            if (!ban) {
                throw new Error('Erro ao recuperar ban criado');
            }
            return ban;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar ban:', error);
            throw error;
        }
    }
    /**
     * Revogar ban
     */
    async revokeBan(banId, revokedBy) {
        try {
            const ban = await this.getBanById(banId);
            if (!ban) {
                return false;
            }
            const sql = 'UPDATE bans SET is_active = FALSE, updated_at = NOW() WHERE id = ?';
            const result = await this.db.query(sql, [banId]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Ban revogado: ${ban.username || ban.ip_address || ban.machine_id} (ID: ${banId})`);
                // Registrar log
                await this.logService.logAdminAction(revokedBy, 'BAN_REVOKED', `Ban revogado para ${ban.username || ban.ip_address || ban.machine_id}`, undefined);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao revogar ban:', error);
            return false;
        }
    }
    /**
     * Verificar se usuário/IP/machine está banido
     */
    async checkBan(username, ipAddress, machineId) {
        try {
            if (!username && !ipAddress && !machineId) {
                return null;
            }
            const conditions = [];
            const params = [];
            if (username) {
                conditions.push('(username = ? OR user_id = (SELECT id FROM users WHERE username = ?))');
                params.push(username, username);
            }
            if (ipAddress) {
                conditions.push('ip_address = ?');
                params.push(ipAddress);
            }
            if (machineId) {
                conditions.push('machine_id = ?');
                params.push(machineId);
            }
            const sql = `
        SELECT id, user_id, username, ip_address, machine_id, reason, moderator_id, moderator_name,
               ban_type, duration, is_active, expires_at, created_at, updated_at
        FROM bans
        WHERE is_active = TRUE
          AND (${conditions.join(' OR ')})
          AND (expires_at IS NULL OR expires_at > NOW())
        ORDER BY created_at DESC
        LIMIT 1
      `;
            const rows = await this.db.query(sql, params);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                username: row.username,
                ip_address: row.ip_address,
                machine_id: row.machine_id,
                reason: row.reason,
                moderator_id: row.moderator_id,
                moderator_name: row.moderator_name,
                ban_type: row.ban_type,
                duration: row.duration,
                is_active: row.is_active === 1,
                expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar ban:', error);
            return null;
        }
    }
    /**
     * Buscar ban por ID
     */
    async getBanById(id) {
        try {
            const sql = `
        SELECT id, user_id, username, ip_address, machine_id, reason, moderator_id, moderator_name,
               ban_type, duration, is_active, expires_at, created_at, updated_at
        FROM bans
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                username: row.username,
                ip_address: row.ip_address,
                machine_id: row.machine_id,
                reason: row.reason,
                moderator_id: row.moderator_id,
                moderator_name: row.moderator_name,
                ban_type: row.ban_type,
                duration: row.duration,
                is_active: row.is_active === 1,
                expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar ban por ID:', error);
            return null;
        }
    }
    /**
     * Listar mutes
     */
    async getMutes(activeOnly = false, page = 1, limit = 50) {
        try {
            let sql = `
        SELECT id, user_id, username, reason, moderator_id, moderator_name, duration, is_active,
               expires_at, created_at, updated_at
        FROM mutes
        WHERE 1=1
      `;
            const params = [];
            if (activeOnly) {
                sql += ' AND is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())';
            }
            sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
            const offset = (page - 1) * limit;
            params.push(limit, offset);
            const rows = await this.db.query(sql, params);
            // Contar total
            const countSql = activeOnly
                ? 'SELECT COUNT(*) as total FROM mutes WHERE is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())'
                : 'SELECT COUNT(*) as total FROM mutes';
            const countRows = await this.db.query(countSql);
            const total = countRows[0].total;
            const mutes = rows.map(row => ({
                id: row.id,
                user_id: row.user_id,
                username: row.username,
                reason: row.reason,
                moderator_id: row.moderator_id,
                moderator_name: row.moderator_name,
                duration: row.duration,
                is_active: row.is_active === 1,
                expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
            return {
                mutes,
                total,
                page,
                pages: Math.ceil(total / limit)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar mutes:', error);
            return { mutes: [], total: 0, page: 1, pages: 0 };
        }
    }
    /**
     * Criar mute
     */
    async createMute(request, moderatorId, moderatorName) {
        try {
            if (!request.user_id || !request.username) {
                throw new Error('ID do usuário e nome são obrigatórios');
            }
            if (!request.reason || request.reason.trim().length === 0) {
                throw new Error('Motivo do mute é obrigatório');
            }
            // Calcular data de expiração
            let expiresAt = null;
            if (request.duration && request.duration > 0) {
                expiresAt = new Date();
                expiresAt.setMinutes(expiresAt.getMinutes() + request.duration);
            }
            const sql = `
        INSERT INTO mutes (user_id, username, reason, moderator_id, moderator_name, duration,
                          is_active, expires_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, TRUE, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                request.user_id,
                request.username,
                request.reason.trim(),
                moderatorId,
                moderatorName,
                request.duration || null,
                expiresAt
            ]);
            const muteId = result.insertId;
            logger_1.Logger.info(`Mute criado: ${request.username} (ID: ${muteId})`);
            // Registrar log
            await this.logService.logAdminAction(moderatorId, 'MUTE_CREATED', `Mute criado para ${request.username}: ${request.reason}`, undefined);
            const mute = await this.getMuteById(muteId);
            if (!mute) {
                throw new Error('Erro ao recuperar mute criado');
            }
            return mute;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar mute:', error);
            throw error;
        }
    }
    /**
     * Revogar mute
     */
    async revokeMute(muteId, revokedBy) {
        try {
            const mute = await this.getMuteById(muteId);
            if (!mute) {
                return false;
            }
            const sql = 'UPDATE mutes SET is_active = FALSE, updated_at = NOW() WHERE id = ?';
            const result = await this.db.query(sql, [muteId]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Mute revogado: ${mute.username} (ID: ${muteId})`);
                // Registrar log
                await this.logService.logAdminAction(revokedBy, 'MUTE_REVOKED', `Mute revogado para ${mute.username}`, undefined);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao revogar mute:', error);
            return false;
        }
    }
    /**
     * Verificar se usuário está mutado
     */
    async checkMute(userId) {
        try {
            const sql = `
        SELECT id, user_id, username, reason, moderator_id, moderator_name, duration, is_active,
               expires_at, created_at, updated_at
        FROM mutes
        WHERE user_id = ? AND is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())
        ORDER BY created_at DESC
        LIMIT 1
      `;
            const rows = await this.db.query(sql, [userId]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                username: row.username,
                reason: row.reason,
                moderator_id: row.moderator_id,
                moderator_name: row.moderator_name,
                duration: row.duration,
                is_active: row.is_active === 1,
                expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar mute:', error);
            return null;
        }
    }
    /**
     * Buscar mute por ID
     */
    async getMuteById(id) {
        try {
            const sql = `
        SELECT id, user_id, username, reason, moderator_id, moderator_name, duration, is_active,
               expires_at, created_at, updated_at
        FROM mutes
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                username: row.username,
                reason: row.reason,
                moderator_id: row.moderator_id,
                moderator_name: row.moderator_name,
                duration: row.duration,
                is_active: row.is_active === 1,
                expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar mute por ID:', error);
            return null;
        }
    }
    /**
     * Criar kick
     */
    async createKick(request, moderatorId, moderatorName) {
        try {
            if (!request.user_id || !request.username) {
                throw new Error('ID do usuário e nome são obrigatórios');
            }
            if (!request.reason || request.reason.trim().length === 0) {
                throw new Error('Motivo do kick é obrigatório');
            }
            const sql = `
        INSERT INTO kicks (user_id, username, reason, moderator_id, moderator_name, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
      `;
            const result = await this.db.query(sql, [
                request.user_id,
                request.username,
                request.reason.trim(),
                moderatorId,
                moderatorName
            ]);
            const kickId = result.insertId;
            logger_1.Logger.info(`Kick criado: ${request.username} (ID: ${kickId})`);
            // Registrar log
            await this.logService.logAdminAction(moderatorId, 'KICK_CREATED', `Kick aplicado para ${request.username}: ${request.reason}`, undefined);
            const kick = await this.getKickById(kickId);
            if (!kick) {
                throw new Error('Erro ao recuperar kick criado');
            }
            return kick;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar kick:', error);
            throw error;
        }
    }
    /**
     * Listar kicks
     */
    async getKicks(page = 1, limit = 50) {
        try {
            const sql = `
        SELECT id, user_id, username, reason, moderator_id, moderator_name, created_at
        FROM kicks
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `;
            const offset = (page - 1) * limit;
            const rows = await this.db.query(sql, [limit, offset]);
            // Contar total
            const countRows = await this.db.query('SELECT COUNT(*) as total FROM kicks');
            const total = countRows[0].total;
            const kicks = rows.map(row => ({
                id: row.id,
                user_id: row.user_id,
                username: row.username,
                reason: row.reason,
                moderator_id: row.moderator_id,
                moderator_name: row.moderator_name,
                created_at: new Date(row.created_at)
            }));
            return {
                kicks,
                total,
                page,
                pages: Math.ceil(total / limit)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar kicks:', error);
            return { kicks: [], total: 0, page: 1, pages: 0 };
        }
    }
    /**
     * Buscar kick por ID
     */
    async getKickById(id) {
        try {
            const sql = `
        SELECT id, user_id, username, reason, moderator_id, moderator_name, created_at
        FROM kicks
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                username: row.username,
                reason: row.reason,
                moderator_id: row.moderator_id,
                moderator_name: row.moderator_name,
                created_at: new Date(row.created_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar kick por ID:', error);
            return null;
        }
    }
    /**
     * Obter estatísticas de moderação
     */
    async getModerationStats() {
        try {
            // Estatísticas de bans
            const banStats = await this.db.query(`
        SELECT
          COUNT(*) as total_bans,
          SUM(CASE WHEN is_active = 1 AND (expires_at IS NULL OR expires_at > NOW()) THEN 1 ELSE 0 END) as active_bans,
          SUM(CASE WHEN duration IS NULL THEN 1 ELSE 0 END) as permanent_bans
        FROM bans
      `);
            // Estatísticas de mutes
            const muteStats = await this.db.query(`
        SELECT
          COUNT(*) as total_mutes,
          SUM(CASE WHEN is_active = 1 AND (expires_at IS NULL OR expires_at > NOW()) THEN 1 ELSE 0 END) as active_mutes,
          SUM(CASE WHEN duration IS NULL THEN 1 ELSE 0 END) as permanent_mutes
        FROM mutes
      `);
            // Estatísticas de kicks
            const kickStats = await this.db.query('SELECT COUNT(*) as total_kicks FROM kicks');
            // Bans por tipo
            const bansByType = await this.db.query(`
        SELECT ban_type, COUNT(*) as count
        FROM bans
        GROUP BY ban_type
      `);
            // Bans por moderador
            const bansByModerator = await this.db.query(`
        SELECT moderator_name, COUNT(*) as count
        FROM bans
        GROUP BY moderator_name
        ORDER BY count DESC
        LIMIT 10
      `);
            const bansByTypeMap = {};
            bansByType.forEach(row => {
                bansByTypeMap[row.ban_type] = row.count;
            });
            const bansByModeratorMap = {};
            bansByModerator.forEach(row => {
                bansByModeratorMap[row.moderator_name] = row.count;
            });
            return {
                total_bans: banStats[0].total_bans || 0,
                active_bans: banStats[0].active_bans || 0,
                permanent_bans: banStats[0].permanent_bans || 0,
                total_mutes: muteStats[0].total_mutes || 0,
                active_mutes: muteStats[0].active_mutes || 0,
                permanent_mutes: muteStats[0].permanent_mutes || 0,
                total_kicks: kickStats[0].total_kicks || 0,
                bans_by_type: bansByTypeMap,
                bans_by_moderator: bansByModeratorMap
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas de moderação:', error);
            return {
                total_bans: 0,
                active_bans: 0,
                permanent_bans: 0,
                total_mutes: 0,
                active_mutes: 0,
                permanent_mutes: 0,
                total_kicks: 0,
                bans_by_type: {},
                bans_by_moderator: {}
            };
        }
    }
    /**
     * Limpar ações expiradas
     */
    async cleanExpiredActions() {
        try {
            // Desativar bans expirados
            const expiredBansResult = await this.db.query(`
        UPDATE bans
        SET is_active = FALSE, updated_at = NOW()
        WHERE is_active = TRUE AND expires_at IS NOT NULL AND expires_at <= NOW()
      `);
            // Desativar mutes expirados
            const expiredMutesResult = await this.db.query(`
        UPDATE mutes
        SET is_active = FALSE, updated_at = NOW()
        WHERE is_active = TRUE AND expires_at IS NOT NULL AND expires_at <= NOW()
      `);
            const expiredBans = expiredBansResult.affectedRows || 0;
            const expiredMutes = expiredMutesResult.affectedRows || 0;
            if (expiredBans > 0 || expiredMutes > 0) {
                logger_1.Logger.info(`${expiredBans} bans expirados e ${expiredMutes} mutes expirados desativados`);
                // Registrar log do sistema
                await this.logService.logSystemAction('EXPIRED_ACTIONS_CLEANED', `${expiredBans} bans e ${expiredMutes} mutes expirados foram desativados`);
            }
            return {
                expired_bans: expiredBans,
                expired_mutes: expiredMutes
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar ações expiradas:', error);
            return {
                expired_bans: 0,
                expired_mutes: 0
            };
        }
    }
}
exports.ModerationService = ModerationService;
//# sourceMappingURL=ModerationService.js.map