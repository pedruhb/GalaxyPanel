"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.badgeUpload = exports.UserApiController = void 0;
const ApiKeyService_1 = require("../services/ApiKeyService");
const EmulatorService_1 = require("../services/EmulatorService");
const BadgeService_1 = require("../services/BadgeService");
const ServerService_1 = require("../services/ServerService");
const logger_1 = require("../utils/logger");
const multer_1 = __importDefault(require("multer"));
class UserApiController {
    constructor() {
        this.apiKeyService = new ApiKeyService_1.ApiKeyService();
        this.emulatorService = new EmulatorService_1.EmulatorService();
        this.badgeService = new BadgeService_1.BadgeService();
        this.serverService = new ServerService_1.ServerService();
    }
    // ============ API KEYS MANAGEMENT ============
    /**
     * Listar API keys do usuário
     */
    async listApiKeys(req, res) {
        try {
            const userId = req.user.id;
            const apiKeys = await this.apiKeyService.findByUserId(userId);
            const response = {
                success: true,
                data: apiKeys.map(key => ({
                    ...key,
                    api_key: key.api_key.substring(0, 8) + '...' // Ocultar chave completa
                }))
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar API keys:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Criar nova API key
     */
    async createApiKey(req, res) {
        try {
            const userId = req.user.id;
            const request = req.body;
            if (!request.name?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Nome da API key é obrigatório'
                });
                return;
            }
            const apiKey = await this.apiKeyService.createApiKey(userId, request);
            const response = {
                success: true,
                message: 'API key criada com sucesso',
                data: {
                    ...apiKey,
                    // Mostrar chave completa apenas na criação
                    warning: 'Guarde esta chave em local seguro. Ela não será mostrada novamente!'
                }
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar API key:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualizar API key
     */
    async updateApiKey(req, res) {
        try {
            const userId = req.user.id;
            const { id } = req.params;
            const request = req.body;
            const apiKeyId = parseInt(id);
            if (isNaN(apiKeyId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da API key inválido'
                });
                return;
            }
            const apiKey = await this.apiKeyService.updateApiKey(apiKeyId, userId, request);
            if (!apiKey) {
                res.status(404).json({
                    success: false,
                    message: 'API key não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                message: 'API key atualizada com sucesso',
                data: apiKey
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar API key:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Deletar API key
     */
    async deleteApiKey(req, res) {
        try {
            const userId = req.user.id;
            const { id } = req.params;
            const apiKeyId = parseInt(id);
            if (isNaN(apiKeyId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da API key inválido'
                });
                return;
            }
            const success = await this.apiKeyService.deleteApiKey(apiKeyId, userId);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'API key não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                message: 'API key deletada com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar API key:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Obter estatísticas da API
     */
    async getApiStats(req, res) {
        try {
            const userId = req.user.id;
            const stats = await this.apiKeyService.getApiStats(userId);
            const response = {
                success: true,
                data: stats
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas da API:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    // ============ EMULATOR MANAGEMENT ============
    /**
     * Obter status do emulador
     */
    async getEmulatorStatus(req, res) {
        try {
            const userId = req.user.id;
            // Buscar servidor do usuário
            const server = await this.serverService.findByClientEmailFromUser(userId);
            if (!server) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            const status = await this.emulatorService.getStatus(server.id);
            const response = {
                success: true,
                data: {
                    server_id: server.id,
                    server_name: server.hotel_name,
                    status: status.running ? 'online' : 'offline',
                    pid: status.pid || null,
                    uptime: status.uptime || null,
                    memory_usage: status.memory_usage || null,
                    cpu_usage: status.cpu_usage || null
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter status do emulador:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Iniciar emulador
     */
    async startEmulator(req, res) {
        try {
            const userId = req.user.id;
            // Buscar servidor do usuário
            const server = await this.serverService.findByClientEmailFromUser(userId);
            if (!server) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            await this.emulatorService.start(server.id);
            const response = {
                success: true,
                message: 'Emulador iniciado com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao iniciar emulador:', error);
            const statusCode = error.message?.includes('já está rodando') ? 409 : 500;
            res.status(statusCode).json({
                success: false,
                message: error.message || 'Erro ao iniciar emulador'
            });
        }
    }
    /**
     * Parar emulador
     */
    async stopEmulator(req, res) {
        try {
            const userId = req.user.id;
            // Buscar servidor do usuário
            const server = await this.serverService.findByClientEmailFromUser(userId);
            if (!server) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            await this.emulatorService.stop(server.id);
            const response = {
                success: true,
                message: 'Emulador parado com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao parar emulador:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro ao parar emulador'
            });
        }
    }
    /**
     * Reiniciar emulador
     */
    async restartEmulator(req, res) {
        try {
            const userId = req.user.id;
            // Buscar servidor do usuário
            const server = await this.serverService.findByClientEmailFromUser(userId);
            if (!server) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            await this.emulatorService.restart(server.id);
            const response = {
                success: true,
                message: 'Emulador reiniciado com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao reiniciar emulador:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro ao reiniciar emulador'
            });
        }
    }
    // ============ BADGES MANAGEMENT ============
    /**
     * Listar badges do usuário
     */
    async listBadges(req, res) {
        try {
            const userId = req.user.id;
            const badges = await this.badgeService.findByUserId(userId);
            const response = {
                success: true,
                data: badges
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar badges:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Upload de badge
     */
    async uploadBadge(req, res) {
        try {
            const userId = req.user.id;
            if (!req.file) {
                res.status(400).json({
                    success: false,
                    message: 'Arquivo de badge é obrigatório'
                });
                return;
            }
            const { code, name, description } = req.body;
            if (!code?.trim() || !name?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Código e nome do badge são obrigatórios'
                });
                return;
            }
            // Buscar servidor do usuário
            const server = await this.serverService.findByClientEmailFromUser(userId);
            if (!server) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            // Upload do badge
            const badge = await this.badgeService.uploadBadge(server.id, {
                code: code.trim(),
                name: name.trim(),
                description: description?.trim() || '',
                file: req.file
            });
            const response = {
                success: true,
                message: 'Badge enviado com sucesso',
                data: badge
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao fazer upload de badge:', error);
            const statusCode = error.message?.includes('já existe') ? 409 : 500;
            res.status(statusCode).json({
                success: false,
                message: error.message || 'Erro ao fazer upload do badge'
            });
        }
    }
    /**
     * Deletar badge
     */
    async deleteBadge(req, res) {
        try {
            const userId = req.user.id;
            const { code } = req.params;
            // Buscar servidor do usuário
            const server = await this.serverService.findByClientEmailFromUser(userId);
            if (!server) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            const success = await this.badgeService.deleteBadge(server.id, code);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Badge não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Badge deletado com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar badge:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    // ============ UTILITIES ============
    /**
     * Middleware para autenticação via API key
     */
    static async authenticateApiKey(req, res, next) {
        try {
            const apiKey = req.headers['x-api-key'];
            if (!apiKey) {
                res.status(401).json({
                    success: false,
                    message: 'API key é obrigatória no header X-API-Key'
                });
                return;
            }
            const apiKeyService = new ApiKeyService_1.ApiKeyService();
            const keyData = await apiKeyService.findByKey(apiKey);
            if (!keyData) {
                res.status(401).json({
                    success: false,
                    message: 'API key inválida ou expirada'
                });
                return;
            }
            // Verificar permissão
            const endpoint = req.path;
            const method = req.method;
            let requiredPermission = '';
            if (endpoint.includes('/emulator')) {
                requiredPermission = 'emulator.manage';
            }
            else if (endpoint.includes('/badges')) {
                requiredPermission = method === 'GET' ? 'badges.view' : 'badges.upload';
            }
            if (requiredPermission && !apiKeyService.hasPermission(keyData, requiredPermission)) {
                res.status(403).json({
                    success: false,
                    message: 'Permissão insuficiente para esta operação'
                });
                return;
            }
            // Atualizar último uso
            await apiKeyService.updateLastUsed(keyData.id);
            req.apiKey = keyData;
            req.user = { id: keyData.user_id };
            next();
        }
        catch (error) {
            logger_1.Logger.error('Erro na autenticação da API key:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Middleware para logging da API
     */
    static async logApiRequest(req, res, next) {
        const startTime = Date.now();
        const originalSend = res.send;
        res.send = function (data) {
            const executionTime = Date.now() - startTime;
            const apiKey = req.apiKey;
            const user = req.user;
            if (apiKey && user) {
                const apiKeyService = new ApiKeyService_1.ApiKeyService();
                let responseData;
                try {
                    responseData = JSON.parse(data);
                }
                catch (e) {
                    responseData = { raw: data.toString().substring(0, 500) };
                }
                apiKeyService.logApiRequest({
                    api_key_id: apiKey.id,
                    user_id: user.id,
                    endpoint: req.path,
                    method: req.method,
                    ip_address: req.ip,
                    user_agent: req.get('User-Agent'),
                    request_data: req.body,
                    response_status: res.statusCode,
                    response_data: responseData,
                    execution_time_ms: executionTime
                }).catch(err => logger_1.Logger.error('Erro ao logar request:', err));
            }
            return originalSend.call(this, data);
        };
        next();
    }
}
exports.UserApiController = UserApiController;
// Configuração do multer para upload de badges
exports.badgeUpload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fileSize: 1024 * 1024, // 1MB
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/png', 'image/gif'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        }
        else {
            cb(new Error('Apenas arquivos PNG e GIF são permitidos'));
        }
    }
});
//# sourceMappingURL=UserApiController.js.map