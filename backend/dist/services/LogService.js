"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LogService = void 0;
const database_1 = __importDefault(require("@/config/database"));
const logger_1 = require("@/utils/logger");
class LogService {
    constructor() {
        this.db = database_1.default.getInstance();
    }
    /**
     * Criar um novo log
     */
    async create(logData) {
        try {
            const sql = `
        INSERT INTO logs (server_id, user_id, action, details, ip_address, user_agent, created_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW())
      `;
            const result = await this.db.query(sql, [
                logData.server_id || null,
                logData.user_id || null,
                logData.action,
                logData.details || null,
                logData.ip_address || null,
                logData.user_agent || null
            ]);
            return result.insertId;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar log:', error);
            throw error;
        }
    }
    /**
     * Criar um log de administrador
     */
    async createAdminLog(logData) {
        try {
            const sql = `
        INSERT INTO admin_logs (admin_id, server_id, action, details, ip_address, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
      `;
            const result = await this.db.query(sql, [
                logData.admin_id || logData.user_id || null,
                logData.server_id || null,
                logData.action,
                logData.details || null,
                logData.ip_address || null
            ]);
            return result.insertId;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar log de admin:', error);
            throw error;
        }
    }
    /**
     * Buscar logs com filtros
     */
    async findLogs(filters = {}) {
        try {
            let sql = `
        SELECT l.*, u.username as user_username, s.hotel_name as server_name
        FROM logs l
        LEFT JOIN users u ON l.user_id = u.id
        LEFT JOIN servers s ON l.server_id = s.id
        WHERE 1=1
      `;
            const params = [];
            if (filters.server_id) {
                sql += ' AND l.server_id = ?';
                params.push(filters.server_id);
            }
            if (filters.user_id) {
                sql += ' AND l.user_id = ?';
                params.push(filters.user_id);
            }
            if (filters.action) {
                sql += ' AND l.action LIKE ?';
                params.push(`%${filters.action}%`);
            }
            if (filters.ip_address) {
                sql += ' AND l.ip_address LIKE ?';
                params.push(`%${filters.ip_address}%`);
            }
            if (filters.date_from) {
                sql += ' AND l.created_at >= ?';
                params.push(filters.date_from);
            }
            if (filters.date_to) {
                sql += ' AND l.created_at <= ?';
                params.push(filters.date_to);
            }
            sql += ' ORDER BY l.created_at DESC';
            if (filters.limit) {
                sql += ' LIMIT ?';
                params.push(filters.limit);
            }
            if (filters.offset) {
                sql += ' OFFSET ?';
                params.push(filters.offset);
            }
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                servidor: row.server_id,
                ip: row.ip_address,
                log: `${row.action}${row.details ? `: ${row.details}` : ''}`,
                data: new Date(row.created_at),
                user_username: row.user_username,
                server_name: row.server_name
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs:', error);
            return [];
        }
    }
    /**
     * Buscar logs de admin com filtros
     */
    async findAdminLogs(filters = {}) {
        try {
            let sql = `
        SELECT al.*, a.username as admin_username, s.hotel_name as server_name
        FROM admin_logs al
        LEFT JOIN administrators a ON al.admin_id = a.id
        LEFT JOIN servers s ON al.server_id = s.id
        WHERE 1=1
      `;
            const params = [];
            if (filters.admin_id) {
                sql += ' AND al.admin_id = ?';
                params.push(filters.admin_id);
            }
            if (filters.server_id) {
                sql += ' AND al.server_id = ?';
                params.push(filters.server_id);
            }
            if (filters.action) {
                sql += ' AND al.action LIKE ?';
                params.push(`%${filters.action}%`);
            }
            if (filters.ip_address) {
                sql += ' AND al.ip_address LIKE ?';
                params.push(`%${filters.ip_address}%`);
            }
            if (filters.date_from) {
                sql += ' AND al.created_at >= ?';
                params.push(filters.date_from);
            }
            if (filters.date_to) {
                sql += ' AND al.created_at <= ?';
                params.push(filters.date_to);
            }
            sql += ' ORDER BY al.created_at DESC';
            if (filters.limit) {
                sql += ' LIMIT ?';
                params.push(filters.limit);
            }
            if (filters.offset) {
                sql += ' OFFSET ?';
                params.push(filters.offset);
            }
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                admin_id: row.admin_id,
                server_id: row.server_id,
                admin_username: row.admin_username,
                server_name: row.server_name,
                action: row.action,
                details: row.details,
                ip_address: row.ip_address,
                created_at: new Date(row.created_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs de admin:', error);
            return [];
        }
    }
    /**
     * Contar logs com filtros
     */
    async countLogs(filters = {}) {
        try {
            let sql = 'SELECT COUNT(*) as count FROM logs WHERE 1=1';
            const params = [];
            if (filters.server_id) {
                sql += ' AND server_id = ?';
                params.push(filters.server_id);
            }
            if (filters.user_id) {
                sql += ' AND user_id = ?';
                params.push(filters.user_id);
            }
            if (filters.action) {
                sql += ' AND action LIKE ?';
                params.push(`%${filters.action}%`);
            }
            if (filters.ip_address) {
                sql += ' AND ip_address LIKE ?';
                params.push(`%${filters.ip_address}%`);
            }
            if (filters.date_from) {
                sql += ' AND created_at >= ?';
                params.push(filters.date_from);
            }
            if (filters.date_to) {
                sql += ' AND created_at <= ?';
                params.push(filters.date_to);
            }
            const rows = await this.db.query(sql, params);
            return rows[0].count || 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao contar logs:', error);
            return 0;
        }
    }
    /**
     * Contar logs de admin com filtros
     */
    async countAdminLogs(filters = {}) {
        try {
            let sql = 'SELECT COUNT(*) as count FROM admin_logs WHERE 1=1';
            const params = [];
            if (filters.admin_id) {
                sql += ' AND admin_id = ?';
                params.push(filters.admin_id);
            }
            if (filters.server_id) {
                sql += ' AND server_id = ?';
                params.push(filters.server_id);
            }
            if (filters.action) {
                sql += ' AND action LIKE ?';
                params.push(`%${filters.action}%`);
            }
            if (filters.ip_address) {
                sql += ' AND ip_address LIKE ?';
                params.push(`%${filters.ip_address}%`);
            }
            if (filters.date_from) {
                sql += ' AND created_at >= ?';
                params.push(filters.date_from);
            }
            if (filters.date_to) {
                sql += ' AND created_at <= ?';
                params.push(filters.date_to);
            }
            const rows = await this.db.query(sql, params);
            return rows[0].count || 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao contar logs de admin:', error);
            return 0;
        }
    }
    /**
     * Limpar logs antigos
     */
    async cleanOldLogs(daysToKeep = 90) {
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
            // Limpar logs normais
            const sql1 = 'DELETE FROM logs WHERE created_at < ?';
            const result1 = await this.db.query(sql1, [cutoffDate]);
            // Limpar logs de admin
            const sql2 = 'DELETE FROM admin_logs WHERE created_at < ?';
            const result2 = await this.db.query(sql2, [cutoffDate]);
            const totalDeleted = (result1.affectedRows || 0) + (result2.affectedRows || 0);
            logger_1.Logger.info(`Logs antigos removidos: ${totalDeleted} registros`);
            return totalDeleted;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar logs antigos:', error);
            throw error;
        }
    }
    /**
     * Obter estatísticas de logs
     */
    async getLogStats() {
        try {
            // Contagens totais
            const [totalLogsResult] = await this.db.query('SELECT COUNT(*) as count FROM logs');
            const [totalAdminLogsResult] = await this.db.query('SELECT COUNT(*) as count FROM admin_logs');
            // Logs por ação (últimos 30 dias)
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            const logsByActionResult = await this.db.query(`
        SELECT action, COUNT(*) as count
        FROM logs
        WHERE created_at >= ?
        GROUP BY action
        ORDER BY count DESC
        LIMIT 10
      `, [thirtyDaysAgo]);
            const logsByAction = {};
            logsByActionResult.forEach(row => {
                logsByAction[row.action] = row.count;
            });
            // Logs por servidor
            const logsByServerResult = await this.db.query(`
        SELECT server_id, COUNT(*) as count
        FROM logs
        WHERE server_id IS NOT NULL
        GROUP BY server_id
        ORDER BY count DESC
        LIMIT 10
      `);
            const logsByServer = {};
            logsByServerResult.forEach(row => {
                logsByServer[row.server_id] = row.count;
            });
            // Atividade recente
            const recentActivity = await this.findLogs({ limit: 10 });
            return {
                total_logs: totalLogsResult.count || 0,
                total_admin_logs: totalAdminLogsResult.count || 0,
                logs_by_action: logsByAction,
                logs_by_server: logsByServer,
                recent_activity: recentActivity
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas de logs:', error);
            return {
                total_logs: 0,
                total_admin_logs: 0,
                logs_by_action: {},
                logs_by_server: {},
                recent_activity: []
            };
        }
    }
    /**
     * Exportar logs para CSV
     */
    async exportLogsToCSV(filters = {}) {
        try {
            const logs = await this.findLogs({ ...filters, limit: 10000 });
            const csvHeader = 'ID,Server,User,Action,Details,IP,Date\n';
            const csvRows = logs.map(log => `"${log.id}","${log.servidor || ''}","${log.user_username || ''}","${log.log}","${log.ip || ''}","${log.data.toISOString()}"`).join('\n');
            return csvHeader + csvRows;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao exportar logs para CSV:', error);
            throw error;
        }
    }
    /**
     * Registrar ação do usuário
     */
    async logUserAction(userId, action, details, serverId, ipAddress) {
        try {
            await this.create({
                user_id: userId,
                server_id: serverId,
                action,
                details,
                ip_address: ipAddress
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao registrar ação do usuário:', error);
        }
    }
    /**
     * Registrar ação do admin
     */
    async logAdminAction(adminId, action, details, serverId, ipAddress) {
        try {
            // Importação dinâmica para evitar dependência circular
            const { AuditService } = await Promise.resolve().then(() => __importStar(require('./AuditService')));
            const auditService = new AuditService();
            const description = details || action;
            const resourceId = serverId?.toString();
            await auditService.logAdminAction(adminId, action, description, resourceId, 'medium');
        }
        catch (error) {
            logger_1.Logger.error('Erro ao registrar ação do admin:', error);
        }
    }
    /**
     * Registrar ação do revendedor
     */
    async logResellerAction(resellerId, action, details, serverId, ipAddress) {
        try {
            // Importação dinâmica para evitar dependência circular
            const { AuditService } = await Promise.resolve().then(() => __importStar(require('./AuditService')));
            const auditService = new AuditService();
            await auditService.logAuditEntry({
                user_id: resellerId,
                user_type: 'reseller',
                action: `RESELLER_${action.toUpperCase()}`,
                resource_type: 'reseller',
                resource_id: serverId?.toString(),
                description: details || '',
                ip_address: ipAddress,
                severity: 'medium'
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao registrar ação do revendedor:', error);
        }
    }
    /**
     * Registrar ação do usuário
     */
    async logUserAction(userId, action, details, serverId, ipAddress) {
        try {
            // Importação dinâmica para evitar dependência circular
            const { AuditService } = await Promise.resolve().then(() => __importStar(require('./AuditService')));
            const auditService = new AuditService();
            await auditService.logAuditEntry({
                user_id: userId,
                user_type: 'user',
                action: `USER_${action.toUpperCase()}`,
                resource_type: 'user',
                resource_id: serverId?.toString(),
                description: details || '',
                ip_address: ipAddress,
                severity: 'low'
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao registrar ação do usuário:', error);
        }
    }
    /**
     * Registrar ação do sistema
     */
    async logSystemAction(action, details, serverId) {
        try {
            await this.create({
                server_id: serverId,
                action: `SYSTEM: ${action}`,
                details
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao registrar ação do sistema:', error);
        }
    }
}
exports.LogService = LogService;
//# sourceMappingURL=LogService.js.map