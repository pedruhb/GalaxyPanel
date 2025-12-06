"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminApiKeyController = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const LogService_1 = require("../services/LogService");
logger_1.Logger.info('🔑 AdminApiKeyController loaded');
class AdminApiKeyController {
    constructor() {
        this.logService = new LogService_1.LogService();
    }
    /**
     * Lista todas as chaves API do admin
     */
    async index(req, res) {
        try {
            logger_1.Logger.info('📋 Buscando chaves API do admin');
            const sql = `
        SELECT id, name, api_key, permissions, is_active, last_used_at, created_at, updated_at
        FROM admin_api_keys
        ORDER BY created_at DESC
      `;
            logger_1.Logger.info('🔍 Executando query:', sql);
            const [rows] = await database_1.default.getInstance().getPool().execute(sql);
            logger_1.Logger.info(`📊 Encontrados ${rows.length} registros`);
            const apiKeys = rows.map(row => ({
                id: row.id,
                name: row.name,
                api_key: row.api_key,
                permissions: row.permissions ? JSON.parse(row.permissions) : [],
                is_active: row.is_active === 1,
                last_used_at: row.last_used_at,
                created_at: row.created_at,
                updated_at: row.updated_at
            }));
            res.json({
                success: true,
                data: { apiKeys }
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar chaves API do admin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Cria uma nova chave API para admin
     */
    async store(req, res) {
        try {
            const { name, permissions } = req.body;
            if (!name) {
                res.status(400).json({
                    success: false,
                    message: 'Nome é obrigatório'
                });
                return;
            }
            // Gerar chave API única
            const apiKey = this.generateApiKey();
            const sql = `
        INSERT INTO admin_api_keys (name, api_key, permissions, is_active, created_at, updated_at)
        VALUES (?, ?, ?, TRUE, NOW(), NOW())
      `;
            logger_1.Logger.info('💾 Inserindo nova chave API:', { name, permissions });
            const [result] = await database_1.default.getInstance().getPool().execute(sql, [
                name,
                apiKey,
                JSON.stringify(permissions || [])
            ]);
            // Buscar a chave criada
            const rows = await database_1.default.getInstance().query('SELECT * FROM admin_api_keys WHERE id = ?', [result.insertId]);
            if (rows.length === 0) {
                throw new Error('Erro ao criar chave API');
            }
            const createdApiKey = {
                id: rows[0].id,
                name: rows[0].name,
                api_key: rows[0].api_key,
                permissions: rows[0].permissions ? JSON.parse(rows[0].permissions) : [],
                is_active: rows[0].is_active === 1,
                last_used_at: rows[0].last_used_at,
                created_at: rows[0].created_at,
                updated_at: rows[0].updated_at
            };
            // Registrar log de auditoria
            await this.logService.logAdminAction(req.user?.id || 1, 'API_KEY_CREATED', `Chave API "${name}" criada com permissões: ${permissions?.join(', ') || 'nenhuma'}`, createdApiKey.id);
            res.status(201).json({
                success: true,
                data: { apiKey: createdApiKey }
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar chave API do admin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Regenera a chave API principal do admin
     */
    async regenerate(req, res) {
        try {
            // Buscar chave principal ativa
            const [rows] = await database_1.default.getInstance().getPool().execute('SELECT id FROM admin_api_keys WHERE name = ? AND is_active = TRUE', ['Principal']);
            if (rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Chave API principal não encontrada'
                });
            }
            const apiKeyId = rows[0].id;
            const newApiKey = this.generateApiKey();
            // Atualizar chave
            await database_1.default.getInstance().getPool().execute('UPDATE admin_api_keys SET api_key = ?, updated_at = NOW() WHERE id = ?', [newApiKey, apiKeyId]);
            // Buscar chave atualizada
            const [updatedRows] = await database_1.default.getInstance().getPool().execute('SELECT * FROM admin_api_keys WHERE id = ?', [apiKeyId]);
            const updatedApiKey = {
                id: updatedRows[0].id,
                name: updatedRows[0].name,
                api_key: updatedRows[0].api_key,
                permissions: updatedRows[0].permissions ? JSON.parse(updatedRows[0].permissions) : [],
                is_active: updatedRows[0].is_active === 1,
                last_used_at: updatedRows[0].last_used_at,
                created_at: updatedRows[0].created_at,
                updated_at: updatedRows[0].updated_at
            };
            // Registrar log de auditoria
            await this.logService.logAdminAction(req.user?.id || 1, 'API_KEY_REGENERATED', `Chave API principal foi regenerada`, parseInt(apiKeyId));
            res.json({
                success: true,
                data: { apiKey: updatedApiKey }
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao regenerar chave API do admin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Gera uma chave API única
     */
    generateApiKey() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = 'galaxy_api_key_';
        for (let i = 0; i < 32; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
}
exports.AdminApiKeyController = AdminApiKeyController;
//# sourceMappingURL=AdminApiKeyController.js.map