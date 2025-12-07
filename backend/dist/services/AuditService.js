"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditService = exports.AuditService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const LogService_1 = require("./LogService");
class AuditService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
    }
    /**
     * Registrar entrada de auditoria
     */
    async logAuditEntry(entry) {
        try {
            logger_1.Logger.info('🔍 AUDIT LOG: Iniciando logAuditEntry');
            logger_1.Logger.info('🔍 AUDIT LOG: Dados recebidos:', {
                user_id: entry.user_id,
                action: entry.action,
                resource_type: entry.resource_type,
                resource_id: entry.resource_id,
                resource_name: entry.resource_name,
                description: entry.description,
                ip_address: entry.ip_address,
                user_agent: entry.user_agent,
                severity: entry.severity,
                status: entry.status
            });
            // Verificar quais colunas existem na tabela
            const columns = await this.db.query(`
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME = 'audit_logs'
        AND TABLE_SCHEMA = DATABASE()
      `);
            const availableColumns = columns.map(col => col.COLUMN_NAME);
            logger_1.Logger.info('🔍 AUDIT LOG: Colunas disponíveis na tabela audit_logs:', availableColumns);
            // Construir query dinamicamente baseada nas colunas disponíveis
            const insertColumns = ['user_id', 'action', 'resource_type', 'description', 'created_at', 'updated_at'];
            const values = [entry.user_id || null, entry.action, entry.resource_type, entry.description];
            // Adicionar colunas opcionais se existirem
            if (availableColumns.includes('user_type')) {
                insertColumns.push('user_type');
                values.push(entry.user_type);
            }
            if (availableColumns.includes('user_name')) {
                insertColumns.push('user_name');
                values.push(entry.user_name || null);
            }
            if (availableColumns.includes('resource_id')) {
                insertColumns.push('resource_id');
                values.push(entry.resource_id || null);
            }
            if (availableColumns.includes('resource_name')) {
                insertColumns.push('resource_name');
                values.push(entry.resource_name || null);
            }
            if (availableColumns.includes('old_values')) {
                insertColumns.push('old_values');
                values.push(entry.old_values ? JSON.stringify(entry.old_values) : null);
            }
            if (availableColumns.includes('new_values')) {
                insertColumns.push('new_values');
                values.push(entry.new_values ? JSON.stringify(entry.new_values) : null);
            }
            if (availableColumns.includes('ip_address')) {
                insertColumns.push('ip_address');
                values.push(entry.ip_address || null);
            }
            if (availableColumns.includes('user_agent')) {
                insertColumns.push('user_agent');
                values.push(entry.user_agent || null);
            }
            if (availableColumns.includes('session_id')) {
                insertColumns.push('session_id');
                values.push(entry.session_id || null);
            }
            if (availableColumns.includes('reseller_id')) {
                insertColumns.push('reseller_id');
                values.push(entry.reseller_id || null);
            }
            if (availableColumns.includes('reseller_name')) {
                insertColumns.push('reseller_name');
                values.push(entry.reseller_name || null);
            }
            if (availableColumns.includes('severity')) {
                insertColumns.push('severity');
                values.push(entry.severity);
            }
            if (availableColumns.includes('status')) {
                insertColumns.push('status');
                values.push(entry.status);
            }
            if (availableColumns.includes('metadata')) {
                insertColumns.push('metadata');
                values.push(entry.metadata ? JSON.stringify(entry.metadata) : null);
            }
            // Adicionar colunas de timestamp se não estiverem na lista
            if (!insertColumns.includes('created_at')) {
                insertColumns.push('created_at');
                values.push(new Date().toISOString());
            }
            if (!insertColumns.includes('updated_at')) {
                insertColumns.push('updated_at');
                values.push(new Date().toISOString());
            }
            const sql = `
        INSERT INTO audit_logs (${insertColumns.join(', ')})
        VALUES (${insertColumns.map(() => '?').join(', ')})
      `;
            logger_1.Logger.info('🔍 AUDIT LOG: SQL a ser executada:', sql);
            logger_1.Logger.info('🔍 AUDIT LOG: Valores:', values);
            logger_1.Logger.info('🔍 AUDIT LOG: Colunas insert:', insertColumns);
            const result = await this.db.query(sql, values);
            const auditId = result.insertId;
            // Log estruturado para casos críticos
            if (entry.severity === 'critical' || entry.status === 'failed') {
                logger_1.Logger.warn(`Auditoria crítica: ${entry.action}`, {
                    auditId,
                    user: entry.user_name,
                    resource: entry.resource_name,
                    severity: entry.severity,
                    status: entry.status
                });
            }
            return auditId;
        }
        catch (error) {
            logger_1.Logger.error('❌ AUDIT LOG ERROR: Erro ao registrar entrada de auditoria');
            logger_1.Logger.error('❌ AUDIT LOG ERROR: Dados que causaram erro:', {
                user_id: entry.user_id,
                action: entry.action,
                resource_type: entry.resource_type,
                resource_id: entry.resource_id,
                description: entry.description,
                severity: entry.severity,
                status: entry.status
            });
            logger_1.Logger.error('❌ AUDIT LOG ERROR: Detalhes do erro:', {
                message: error.message,
                code: error.code,
                errno: error.errno,
                sql: error.sql,
                sqlState: error.sqlState,
                sqlMessage: error.sqlMessage
            });
            logger_1.Logger.error('❌ AUDIT LOG ERROR: Stack trace:', error.stack);
            throw error;
        }
    }
    /**
     * Buscar entradas de auditoria com filtros avançados
     */
    async getAuditEntries(query = {}) {
        try {
            // Verificar se a tabela tem a coluna user_type
            let hasUserTypeColumn = false;
            try {
                const checkColumn = await this.db.query(`
          SELECT COLUMN_NAME
          FROM INFORMATION_SCHEMA.COLUMNS
          WHERE TABLE_NAME = 'audit_logs'
          AND COLUMN_NAME = 'user_type'
          AND TABLE_SCHEMA = DATABASE()
        `);
                hasUserTypeColumn = checkColumn.length > 0;
            }
            catch (error) {
                console.log('Erro ao verificar coluna user_type:', error);
            }
            let sql = `
        SELECT
          al.*
      `;
            if (hasUserTypeColumn) {
                sql += `,
          al.user_type,
          COALESCE(al.user_name, r.username, a.username, 'Sistema') as display_user_name
        FROM audit_logs al
        LEFT JOIN reseller_accounts r ON al.reseller_id = r.id AND al.user_type = 'reseller'
        LEFT JOIN administrators a ON al.user_id = a.id AND al.user_type = 'admin'`;
            }
            else {
                sql += `,
          'admin' as user_type,
          COALESCE(a.username, 'Sistema') as display_user_name
        FROM audit_logs al
        LEFT JOIN administrators a ON al.user_id = a.id`;
            }
            sql += `
        WHERE 1=1
      `;
            const params = [];
            const conditions = [];
            // Filtros
            if (query.user_id) {
                conditions.push('al.user_id = ?');
                params.push(query.user_id);
            }
            if (query.user_type && hasUserTypeColumn) {
                conditions.push('al.user_type = ?');
                params.push(query.user_type);
            }
            if (query.reseller_id) {
                conditions.push('al.reseller_id = ?');
                params.push(query.reseller_id);
            }
            if (query.action) {
                conditions.push('al.action = ?');
                params.push(query.action);
            }
            if (query.resource_type) {
                conditions.push('al.resource_type = ?');
                params.push(query.resource_type);
            }
            if (query.resource_id) {
                conditions.push('al.resource_id = ?');
                params.push(query.resource_id);
            }
            if (query.severity) {
                conditions.push('al.severity = ?');
                params.push(query.severity);
            }
            if (query.status) {
                conditions.push('al.status = ?');
                params.push(query.status);
            }
            if (query.date_from) {
                conditions.push('al.created_at >= ?');
                params.push(query.date_from);
            }
            if (query.date_to) {
                conditions.push('al.created_at <= ?');
                params.push(query.date_to);
            }
            if (query.ip_address) {
                conditions.push('al.ip_address LIKE ?');
                params.push(`%${query.ip_address}%`);
            }
            if (query.search) {
                conditions.push('(al.description LIKE ? OR al.user_name LIKE ? OR al.resource_name LIKE ?)');
                params.push(`%${query.search}%`, `%${query.search}%`, `%${query.search}%`);
            }
            // Aplicar condições
            if (conditions.length > 0) {
                sql += ' AND ' + conditions.join(' AND ');
            }
            // Ordenação
            const sortBy = query.sort_by || 'created_at';
            const sortOrder = query.sort_order || 'desc';
            sql += ` ORDER BY al.${sortBy} ${sortOrder.toUpperCase()}`;
            // Paginação
            const page = query.page || 1;
            const limit = query.limit || 50;
            const offset = (page - 1) * limit;
            sql += ' LIMIT ? OFFSET ?';
            params.push(limit, offset);
            // Executar query
            const rows = await this.db.query(sql, params);
            // Contar total
            let countSql = `
        SELECT COUNT(*) as total
        FROM audit_logs al
        ${hasUserTypeColumn ? `
        LEFT JOIN reseller_accounts r ON al.reseller_id = r.id AND al.user_type = 'reseller'
        LEFT JOIN administrators a ON al.user_id = a.id AND al.user_type = 'admin'` : `
        LEFT JOIN administrators a ON al.user_id = a.id`}
        WHERE 1=1
      `;
            if (conditions.length > 0) {
                countSql += ' AND ' + conditions.join(' AND ');
            }
            const countResult = await this.db.query(countSql, params.slice(0, -2));
            const total = countResult[0]?.total || 0;
            const pages = Math.ceil(total / limit);
            // Converter para objetos AuditEntry
            const entries = rows.map(row => ({
                id: row.id,
                user_id: row.user_id,
                user_type: row.user_type,
                user_name: row.display_user_name || row.user_name,
                action: row.action,
                resource_type: row.resource_type,
                resource_id: row.resource_id,
                resource_name: row.resource_name,
                description: row.description,
                old_values: row.old_values ? JSON.parse(row.old_values) : undefined,
                new_values: row.new_values ? JSON.parse(row.new_values) : undefined,
                ip_address: row.ip_address,
                user_agent: row.user_agent,
                session_id: row.session_id,
                reseller_id: row.reseller_id,
                reseller_name: row.reseller_name,
                severity: row.severity,
                status: row.status,
                metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
                created_at: row.created_at,
                updated_at: row.updated_at
            }));
            // Estatísticas básicas
            const stats = await this.getAuditStats(query);
            return {
                entries,
                total,
                page,
                pages,
                stats
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar entradas de auditoria:', error);
            return {
                entries: [],
                total: 0,
                page: 1,
                pages: 0,
                stats: {}
            };
        }
    }
    /**
     * Obter estatísticas de auditoria
     */
    async getAuditStats(filters = {}) {
        try {
            const baseConditions = this.buildFilterConditions(filters);
            const params = baseConditions.params;
            // Estatísticas gerais
            const [generalStats] = await this.db.query(`
        SELECT
          COUNT(*) as total_entries,
          SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as entries_today,
          SUM(CASE WHEN YEARWEEK(created_at) = YEARWEEK(CURDATE()) THEN 1 ELSE 0 END) as entries_this_week,
          SUM(CASE WHEN YEAR(created_at) = YEAR(CURDATE()) AND MONTH(created_at) = MONTH(CURDATE()) THEN 1 ELSE 0 END) as entries_this_month
        FROM audit_logs al
        WHERE 1=1 ${baseConditions.conditions}
      `, params);
            // Por severidade
            const severityStats = await this.db.query(`
        SELECT severity, COUNT(*) as count
        FROM audit_logs al
        WHERE 1=1 ${baseConditions.conditions}
        GROUP BY severity
      `, params);
            // Por ação
            const actionStats = await this.db.query(`
        SELECT action, COUNT(*) as count
        FROM audit_logs al
        WHERE 1=1 ${baseConditions.conditions}
        GROUP BY action
        ORDER BY count DESC
        LIMIT 10
      `, params);
            // Por tipo de usuário
            const userTypeStats = await this.db.query(`
        SELECT user_type, COUNT(*) as count
        FROM audit_logs al
        WHERE 1=1 ${baseConditions.conditions}
        GROUP BY user_type
      `, params);
            // Por status
            const statusStats = await this.db.query(`
        SELECT status, COUNT(*) as count
        FROM audit_logs al
        WHERE 1=1 ${baseConditions.conditions}
        GROUP BY status
      `, params);
            // Atividade recente
            const recentActivity = await this.db.query(`
        SELECT * FROM audit_logs al
        WHERE 1=1 ${baseConditions.conditions}
        ORDER BY created_at DESC
        LIMIT 10
      `, params);
            // Atividade suspeita (alta severidade ou falhas)
            const suspiciousActivity = await this.db.query(`
        SELECT * FROM audit_logs al
        WHERE (severity IN ('high', 'critical') OR status = 'failed')
        AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
        ORDER BY created_at DESC
        LIMIT 20
      `);
            // Converter para objetos
            const convertToAuditEntry = (row) => ({
                id: row.id,
                user_id: row.user_id,
                user_type: row.user_type,
                user_name: row.user_name,
                action: row.action,
                resource_type: row.resource_type,
                resource_id: row.resource_id,
                resource_name: row.resource_name,
                description: row.description,
                old_values: row.old_values ? JSON.parse(row.old_values) : undefined,
                new_values: row.new_values ? JSON.parse(row.new_values) : undefined,
                ip_address: row.ip_address,
                user_agent: row.user_agent,
                session_id: row.session_id,
                reseller_id: row.reseller_id,
                reseller_name: row.reseller_name,
                severity: row.severity,
                status: row.status,
                metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
                created_at: row.created_at,
                updated_at: row.updated_at
            });
            return {
                total_entries: generalStats.total_entries || 0,
                entries_today: generalStats.entries_today || 0,
                entries_this_week: generalStats.entries_this_week || 0,
                entries_this_month: generalStats.entries_this_month || 0,
                by_severity: this.arrayToObject(severityStats, 'severity', 'count'),
                by_action: this.arrayToObject(actionStats, 'action', 'count'),
                by_user_type: this.arrayToObject(userTypeStats, 'user_type', 'count'),
                by_status: this.arrayToObject(statusStats, 'status', 'count'),
                recent_activity: recentActivity.map(convertToAuditEntry),
                suspicious_activity: suspiciousActivity.map(convertToAuditEntry)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas de auditoria:', error);
            return {
                total_entries: 0,
                entries_today: 0,
                entries_this_week: 0,
                entries_this_month: 0,
                by_severity: {},
                by_action: {},
                by_user_type: {},
                by_status: {},
                recent_activity: [],
                suspicious_activity: []
            };
        }
    }
    /**
     * Buscar logs de auditoria recentes (formato simplificado para dashboard)
     */
    async getRecentLogs(limit = 10) {
        try {
            const logs = await this.db.query(`
        SELECT
          al.id,
          COALESCE(al.user_name, a.username, r.username, 'Sistema') as usuario,
          al.description as log,
          al.created_at as data
        FROM audit_logs al
        LEFT JOIN administrators a ON al.user_id = a.id AND al.user_type = 'admin'
        LEFT JOIN reseller_accounts r ON al.user_id = r.id AND al.user_type = 'reseller'
        ORDER BY al.created_at DESC
        LIMIT ?
      `, [limit]);
            return logs.map(log => ({
                id: log.id,
                usuario: log.usuario || 'Sistema',
                log: log.log,
                data: Math.floor(new Date(log.data).getTime() / 1000) // timestamp em segundos
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs recentes:', error);
            return [];
        }
    }
    /**
     * Sistema de personificação (login como outro usuário)
     */
    async startImpersonation(impersonatorId, impersonatorType, targetUserId, targetUserType, ipAddress, userAgent) {
        try {
            // Verificar permissões
            if (impersonatorType === 'reseller' && targetUserType === 'reseller') {
                throw new Error('Revendedores não podem personificar outros revendedores');
            }
            // Se for revendedor personificando usuário, verificar se o usuário pertence a ele
            if (impersonatorType === 'reseller' && targetUserType === 'user') {
                const belongsToReseller = await this.checkUserBelongsToReseller(targetUserId, impersonatorId);
                if (!belongsToReseller) {
                    throw new Error('Você não tem permissão para personificar este usuário');
                }
            }
            // Gerar token único
            const sessionToken = this.generateImpersonationToken();
            const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 horas
            // Inserir sessão
            const sql = `
        INSERT INTO impersonation_sessions (
          impersonator_id, impersonator_type, target_user_id, target_user_type,
          session_token, started_at, expires_at, ip_address, user_agent, is_active
        ) VALUES (?, ?, ?, ?, ?, NOW(), ?, ?, ?, TRUE)
      `;
            const result = await this.db.query(sql, [
                impersonatorId, impersonatorType, targetUserId, targetUserType,
                sessionToken, expiresAt, ipAddress, userAgent
            ]);
            const sessionId = result.insertId;
            // Registrar auditoria
            await this.logAuditEntry({
                user_id: impersonatorId,
                user_type: impersonatorType,
                action: 'IMPERSONATION_STARTED',
                resource_type: 'user',
                resource_id: targetUserId.toString(),
                description: `Iniciou personificação de usuário ${targetUserType}`,
                ip_address: ipAddress,
                user_agent: userAgent,
                severity: 'high',
                status: 'success',
                metadata: {
                    session_id: sessionId,
                    target_type: targetUserType
                }
            });
            return {
                id: sessionId,
                impersonator_id: impersonatorId,
                impersonator_type: impersonatorType,
                target_user_id: targetUserId,
                target_user_type: targetUserType,
                session_token: sessionToken,
                started_at: new Date().toISOString(),
                expires_at: expiresAt.toISOString(),
                ip_address: ipAddress,
                user_agent: userAgent,
                is_active: true,
                actions_performed: 0
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao iniciar personificação:', error);
            throw error;
        }
    }
    /**
     * Finalizar personificação
     */
    async endImpersonation(sessionToken) {
        try {
            const sql = `
        UPDATE impersonation_sessions
        SET is_active = FALSE, ended_at = NOW()
        WHERE session_token = ? AND is_active = TRUE
      `;
            const result = await this.db.query(sql, [sessionToken]);
            if (result.affectedRows > 0) {
                // Registrar auditoria
                await this.logAuditEntry({
                    user_type: 'admin',
                    action: 'IMPERSONATION_ENDED',
                    resource_type: 'session',
                    resource_id: sessionToken,
                    description: 'Finalizou personificação de usuário',
                    severity: 'medium',
                    status: 'success',
                    metadata: {
                        session_token: sessionToken
                    }
                });
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao finalizar personificação:', error);
            return false;
        }
    }
    /**
     * Verificar se uma sessão de personificação é válida
     */
    async validateImpersonationSession(sessionToken) {
        try {
            const sql = `
        SELECT * FROM impersonation_sessions
        WHERE session_token = ? AND is_active = TRUE AND expires_at > NOW()
      `;
            const rows = await this.db.query(sql, [sessionToken]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                impersonator_id: row.impersonator_id,
                impersonator_type: row.impersonator_type,
                target_user_id: row.target_user_id,
                target_user_type: row.target_user_type,
                session_token: row.session_token,
                started_at: row.started_at,
                expires_at: row.expires_at,
                ip_address: row.ip_address,
                user_agent: row.user_agent,
                is_active: row.is_active === 1,
                actions_performed: row.actions_performed || 0
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao validar sessão de personificação:', error);
            return null;
        }
    }
    /**
     * Registrar ação durante personificação
     */
    async logImpersonationAction(sessionToken, action, description) {
        try {
            // Incrementar contador de ações
            await this.db.query('UPDATE impersonation_sessions SET actions_performed = actions_performed + 1 WHERE session_token = ?', [sessionToken]);
            // Registrar auditoria especial para ações personificadas
            const session = await this.validateImpersonationSession(sessionToken);
            if (session) {
                await this.logAuditEntry({
                    user_id: session.impersonator_id,
                    user_type: session.impersonator_type,
                    action: `IMPERSONATED_${action}`,
                    resource_type: 'user',
                    resource_id: session.target_user_id.toString(),
                    description: `[PERSONIFICAÇÃO] ${description}`,
                    severity: 'medium',
                    status: 'success',
                    metadata: {
                        impersonation_session: session.id,
                        target_user_id: session.target_user_id,
                        target_user_type: session.target_user_type
                    }
                });
            }
        }
        catch (error) {
            logger_1.Logger.error('Erro ao registrar ação de personificação:', error);
        }
    }
    /**
     * Limpar sessões de personificação expiradas
     */
    async cleanupExpiredImpersonationSessions() {
        try {
            const sql = `
        UPDATE impersonation_sessions
        SET is_active = FALSE, ended_at = NOW()
        WHERE is_active = TRUE AND expires_at < NOW()
      `;
            const result = await this.db.query(sql);
            const cleanedCount = result.affectedRows || 0;
            if (cleanedCount > 0) {
                logger_1.Logger.info(`Sessões de personificação expiradas limpas: ${cleanedCount}`);
            }
            return cleanedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar sessões expiradas:', error);
            return 0;
        }
    }
    /**
     * Métodos auxiliares
     */
    buildFilterConditions(filters) {
        const conditions = [];
        const params = [];
        if (filters.user_id) {
            conditions.push('al.user_id = ?');
            params.push(filters.user_id);
        }
        if (filters.user_type) {
            conditions.push('al.user_type = ?');
            params.push(filters.user_type);
        }
        if (filters.reseller_id) {
            conditions.push('al.reseller_id = ?');
            params.push(filters.reseller_id);
        }
        if (filters.action) {
            conditions.push('al.action = ?');
            params.push(filters.action);
        }
        if (filters.resource_type) {
            conditions.push('al.resource_type = ?');
            params.push(filters.resource_type);
        }
        if (filters.resource_id) {
            conditions.push('al.resource_id = ?');
            params.push(filters.resource_id);
        }
        if (filters.severity) {
            conditions.push('al.severity = ?');
            params.push(filters.severity);
        }
        if (filters.status) {
            conditions.push('al.status = ?');
            params.push(filters.status);
        }
        if (filters.date_from) {
            conditions.push('al.created_at >= ?');
            params.push(filters.date_from);
        }
        if (filters.date_to) {
            conditions.push('al.created_at <= ?');
            params.push(filters.date_to);
        }
        if (filters.ip_address) {
            conditions.push('al.ip_address LIKE ?');
            params.push(`%${filters.ip_address}%`);
        }
        if (filters.search) {
            conditions.push('(al.description LIKE ? OR al.user_name LIKE ? OR al.resource_name LIKE ?)');
            params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
        }
        return {
            conditions: conditions.length > 0 ? 'AND ' + conditions.join(' AND ') : '',
            params
        };
    }
    arrayToObject(array, keyField, valueField) {
        const result = {};
        array.forEach(item => {
            result[item[keyField]] = item[valueField];
        });
        return result;
    }
    generateImpersonationToken() {
        return `imp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    async checkUserBelongsToReseller(userId, resellerId) {
        try {
            // Verificar se o usuário é cliente do revendedor
            const sql = `
        SELECT COUNT(*) as count
        FROM servers s
        JOIN reseller_accounts r ON s.reseller_id = r.id
        WHERE s.client_email IN (
          SELECT email FROM users WHERE id = ?
        ) AND r.id = ?
      `;
            const result = await this.db.query(sql, [userId, resellerId]);
            return result[0]?.count > 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar propriedade do usuário:', error);
            return false;
        }
    }
    /**
     * Métodos de conveniência para logging comum
     */
    async logUserLogin(userId, userType, ipAddress, userAgent, success = true) {
        await this.logAuditEntry({
            user_id: userId,
            user_type: userType,
            action: 'USER_LOGIN',
            resource_type: 'auth',
            description: success ? 'Login realizado com sucesso' : 'Tentativa de login falhou',
            ip_address: ipAddress,
            user_agent: userAgent,
            severity: success ? 'low' : 'medium',
            status: success ? 'success' : 'failed'
        });
    }
    async logServerAction(userId, userType, serverId, action, description, severity = 'medium') {
        await this.logAuditEntry({
            user_id: userId,
            user_type: userType,
            action: `SERVER_${action.toUpperCase()}`,
            resource_type: 'server',
            resource_id: serverId.toString(),
            description,
            severity,
            status: 'success'
        });
    }
    async logPluginAction(userId, userType, pluginId, pluginName, action, description) {
        await this.logAuditEntry({
            user_id: userId,
            user_type: userType,
            action: `PLUGIN_${action.toUpperCase()}`,
            resource_type: 'plugin',
            resource_id: pluginId.toString(),
            resource_name: pluginName,
            description,
            severity: action === 'UPLOAD' ? 'high' : 'medium',
            status: 'success'
        });
    }
    async logAdminAction(adminId, action, description, resourceId, severity = 'medium') {
        await this.logAuditEntry({
            user_id: adminId,
            user_type: 'admin',
            action: `ADMIN_${action.toUpperCase()}`,
            resource_type: 'admin',
            resource_id: resourceId,
            description,
            severity,
            status: 'success'
        });
    }
}
exports.AuditService = AuditService;
// Instância singleton
exports.auditService = new AuditService();
//# sourceMappingURL=AuditService.js.map