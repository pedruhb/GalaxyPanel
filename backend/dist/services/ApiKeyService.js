"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.apiKeyService = exports.ApiKeyService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const crypto_1 = require("crypto");
class ApiKeyService {
    constructor() {
        this.db = database_1.default.getInstance();
    }
    /**
     * Gerar uma nova API key
     */
    generateApiKey() {
        return (0, crypto_1.randomBytes)(32).toString('hex');
    }
    /**
     * Criar uma nova API key para usuário
     */
    async createApiKey(userId, request) {
        try {
            const apiKey = this.generateApiKey();
            const permissions = request.permissions || ['emulator.manage', 'badges.upload'];
            const sql = `
        INSERT INTO user_api_keys (user_id, name, api_key, permissions, expires_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                userId,
                request.name,
                apiKey,
                JSON.stringify(permissions),
                request.expires_at || null
            ]);
            const apiKeyId = result.insertId;
            logger_1.Logger.info(`API key criada para usuário ${userId}: ${request.name}`);
            return await this.findById(apiKeyId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar API key:', error);
            throw error;
        }
    }
    /**
     * Buscar API key por ID
     */
    async findById(id) {
        try {
            const sql = 'SELECT * FROM user_api_keys WHERE id = ?';
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                user_id: row.user_id,
                name: row.name,
                api_key: row.api_key,
                permissions: JSON.parse(row.permissions || '[]'),
                is_active: row.is_active === 1,
                last_used_at: row.last_used_at,
                expires_at: row.expires_at,
                created_at: row.created_at,
                updated_at: row.updated_at
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar API key:', error);
            return null;
        }
    }
    /**
     * Buscar API key por chave
     */
    async findByKey(apiKey) {
        try {
            const sql = 'SELECT * FROM user_api_keys WHERE api_key = ? AND is_active = TRUE';
            const rows = await this.db.query(sql, [apiKey]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            // Verificar expiração
            if (row.expires_at && new Date(row.expires_at) < new Date()) {
                return null;
            }
            return {
                id: row.id,
                user_id: row.user_id,
                name: row.name,
                api_key: row.api_key,
                permissions: JSON.parse(row.permissions || '[]'),
                is_active: true,
                last_used_at: row.last_used_at,
                expires_at: row.expires_at,
                created_at: row.created_at,
                updated_at: row.updated_at
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar API key por chave:', error);
            return null;
        }
    }
    /**
     * Listar API keys do usuário
     */
    async findByUserId(userId) {
        try {
            const sql = 'SELECT * FROM user_api_keys WHERE user_id = ? ORDER BY created_at DESC';
            const rows = await this.db.query(sql, [userId]);
            return rows.map(row => ({
                id: row.id,
                user_id: row.user_id,
                name: row.name,
                api_key: row.api_key,
                permissions: JSON.parse(row.permissions || '[]'),
                is_active: row.is_active === 1,
                last_used_at: row.last_used_at,
                expires_at: row.expires_at,
                created_at: row.created_at,
                updated_at: row.updated_at
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar API keys:', error);
            return [];
        }
    }
    /**
     * Atualizar API key
     */
    async updateApiKey(id, userId, request) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (request.name !== undefined) {
                updateFields.push('name = ?');
                updateValues.push(request.name);
            }
            if (request.permissions !== undefined) {
                updateFields.push('permissions = ?');
                updateValues.push(JSON.stringify(request.permissions));
            }
            if (request.is_active !== undefined) {
                updateFields.push('is_active = ?');
                updateValues.push(request.is_active ? 1 : 0);
            }
            if (request.expires_at !== undefined) {
                updateFields.push('expires_at = ?');
                updateValues.push(request.expires_at);
            }
            if (updateFields.length === 0) {
                return await this.findById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE user_api_keys SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`;
            await this.db.query(sql, [...updateValues.slice(0, -1), userId]);
            logger_1.Logger.info(`API key atualizada: ${id}`);
            return await this.findById(id);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar API key:', error);
            throw error;
        }
    }
    /**
     * Deletar API key
     */
    async deleteApiKey(id, userId) {
        try {
            const sql = 'DELETE FROM user_api_keys WHERE id = ? AND user_id = ?';
            const result = await this.db.query(sql, [id, userId]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`API key deletada: ${id}`);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar API key:', error);
            throw error;
        }
    }
    /**
     * Atualizar último uso da API key
     */
    async updateLastUsed(apiKeyId) {
        try {
            const sql = 'UPDATE user_api_keys SET last_used_at = NOW() WHERE id = ?';
            await this.db.query(sql, [apiKeyId]);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar último uso da API key:', error);
        }
    }
    /**
     * Verificar se API key tem permissão
     */
    hasPermission(apiKey, permission) {
        return apiKey.permissions.includes(permission) || apiKey.permissions.includes('*');
    }
    /**
     * Registrar log da API
     */
    async logApiRequest(logEntry) {
        try {
            const sql = `
        INSERT INTO api_logs (
          api_key_id, user_id, endpoint, method, ip_address, user_agent,
          request_data, response_status, response_data, execution_time_ms, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `;
            await this.db.query(sql, [
                logEntry.api_key_id || null,
                logEntry.user_id,
                logEntry.endpoint,
                logEntry.method,
                logEntry.ip_address || null,
                logEntry.user_agent || null,
                logEntry.request_data ? JSON.stringify(logEntry.request_data) : null,
                logEntry.response_status,
                logEntry.response_data ? JSON.stringify(logEntry.response_data) : null,
                logEntry.execution_time_ms
            ]);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao registrar log da API:', error);
        }
    }
    /**
     * Obter estatísticas de uso da API
     */
    async getApiStats(userId) {
        try {
            // Estatísticas das keys
            const [keyStats] = await this.db.query(`
        SELECT
          COUNT(*) as total_keys,
          SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_keys
        FROM user_api_keys
        WHERE user_id = ?
      `, [userId]);
            // Estatísticas de uso
            const [usageStats] = await this.db.query(`
        SELECT
          COUNT(*) as total_requests,
          SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as requests_today
        FROM api_logs
        WHERE user_id = ?
      `, [userId]);
            // Logs recentes
            const recentLogs = await this.db.query(`
        SELECT endpoint, method, response_status, execution_time_ms, created_at
        FROM api_logs
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 10
      `, [userId]);
            return {
                total_keys: keyStats.total_keys || 0,
                active_keys: keyStats.active_keys || 0,
                total_requests: usageStats.total_requests || 0,
                requests_today: usageStats.requests_today || 0,
                recent_logs: recentLogs
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas da API:', error);
            return {
                total_keys: 0,
                active_keys: 0,
                total_requests: 0,
                requests_today: 0,
                recent_logs: []
            };
        }
    }
}
exports.ApiKeyService = ApiKeyService;
// Instância singleton
exports.apiKeyService = new ApiKeyService();
//# sourceMappingURL=ApiKeyService.js.map