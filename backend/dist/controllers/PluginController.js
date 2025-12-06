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
exports.PluginController = void 0;
const PluginService_1 = require("../services/PluginService");
const PluginSecurityService_1 = require("../services/PluginSecurityService");
const logger_1 = require("../utils/logger");
const multer_1 = __importDefault(require("multer"));
const path = __importStar(require("path"));
class PluginController {
    constructor() {
        this.pluginService = new PluginService_1.PluginService();
        this.securityService = new PluginSecurityService_1.PluginSecurityService();
        // Configurar multer para upload de plugins
        const storage = multer_1.default.diskStorage({
            destination: (req, file, cb) => {
                cb(null, process.env.PLUGINS_DIR || './plugins');
            },
            filename: (req, file, cb) => {
                // Manter extensão .jar apenas
                const ext = path.extname(file.originalname).toLowerCase();
                if (ext !== '.jar') {
                    cb(new Error('Apenas arquivos JAR são permitidos para plugins'), '');
                    return;
                }
                const uniqueName = `${Date.now()}-${path.basename(file.originalname, ext)}.jar`;
                cb(null, uniqueName);
            }
        });
        const fileFilter = (req, file, cb) => {
            // ACEITAR APENAS ARQUIVOS JAR
            const allowedExtensions = ['.jar'];
            const ext = path.extname(file.originalname).toLowerCase();
            if (!allowedExtensions.includes(ext)) {
                cb(new Error(`Tipo de arquivo não permitido. Apenas arquivos JAR são aceitos para plugins.`));
                return;
            }
            // Verificar MIME type básico
            const allowedMimeTypes = ['application/java-archive', 'application/x-java-archive', 'application/octet-stream'];
            if (!allowedMimeTypes.includes(file.mimetype)) {
                logger_1.Logger.warn(`MIME type suspeito para arquivo JAR: ${file.mimetype}`);
            }
            cb(null, true);
        };
        this.uploadMiddleware = (0, multer_1.default)({
            storage,
            fileFilter,
            limits: {
                fileSize: this.securityService.getConfig().maxFileSize
            }
        });
    }
    /**
     * Listar plugins
     */
    async index(req, res) {
        try {
            const serverId = req.query.server_id ? parseInt(req.query.server_id) : undefined;
            const plugins = await this.pluginService.findAll(serverId);
            const response = {
                success: true,
                data: plugins
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar plugins:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar plugin por ID
     */
    async show(req, res) {
        try {
            const { id } = req.params;
            const pluginId = parseInt(id);
            if (isNaN(pluginId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plugin inválido'
                });
                return;
            }
            const plugin = await this.pluginService.findById(pluginId);
            if (!plugin) {
                res.status(404).json({
                    success: false,
                    message: 'Plugin não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                data: plugin
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar plugin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Criar plugin
     */
    async create(req, res) {
        try {
            const { name, description, version, author, server_id, file_path, config_path } = req.body;
            // Validações
            if (!name?.trim() || !server_id || !file_path?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Nome, servidor e caminho do arquivo são obrigatórios',
                    errors: {
                        name: !name?.trim() ? 'Nome é obrigatório' : undefined,
                        server_id: !server_id ? 'Servidor é obrigatório' : undefined,
                        file_path: !file_path?.trim() ? 'Caminho do arquivo é obrigatório' : undefined
                    }
                });
                return;
            }
            const serverIdNum = parseInt(server_id);
            if (isNaN(serverIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido',
                    errors: { server_id: 'ID deve ser um número' }
                });
                return;
            }
            const pluginRequest = {
                name: name.trim(),
                description: description?.trim(),
                version: version?.trim(),
                author: author?.trim(),
                server_id: serverIdNum,
                file_path: file_path.trim(),
                config_path: config_path?.trim()
            };
            const plugin = await this.pluginService.create(pluginRequest);
            const response = {
                success: true,
                message: 'Plugin criado com sucesso',
                data: plugin
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar plugin:', error);
            if (error.message === 'Plugin já existe para este servidor') {
                res.status(409).json({
                    success: false,
                    message: error.message,
                    errors: { name: 'Já existe um plugin com este nome neste servidor' }
                });
                return;
            }
            if (error.message === 'Arquivo do plugin não encontrado') {
                res.status(400).json({
                    success: false,
                    message: error.message,
                    errors: { file_path: 'Arquivo especificado não existe' }
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualizar plugin
     */
    async update(req, res) {
        try {
            const { id } = req.params;
            const pluginId = parseInt(id);
            if (isNaN(pluginId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plugin inválido'
                });
                return;
            }
            const { name, description, version, author, enabled, config_path } = req.body;
            const updateRequest = {};
            if (name !== undefined)
                updateRequest.name = name?.trim();
            if (description !== undefined)
                updateRequest.description = description?.trim();
            if (version !== undefined)
                updateRequest.version = version?.trim();
            if (author !== undefined)
                updateRequest.author = author?.trim();
            if (enabled !== undefined)
                updateRequest.enabled = Boolean(enabled);
            if (config_path !== undefined)
                updateRequest.config_path = config_path?.trim();
            const plugin = await this.pluginService.update(pluginId, updateRequest);
            if (!plugin) {
                res.status(404).json({
                    success: false,
                    message: 'Plugin não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Plugin atualizado com sucesso',
                data: plugin
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar plugin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Deletar plugin
     */
    async destroy(req, res) {
        try {
            const { id } = req.params;
            const pluginId = parseInt(id);
            if (isNaN(pluginId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plugin inválido'
                });
                return;
            }
            const success = await this.pluginService.delete(pluginId);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Plugin não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Plugin removido com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar plugin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Habilitar plugin
     */
    async enable(req, res) {
        try {
            const { id } = req.params;
            const pluginId = parseInt(id);
            if (isNaN(pluginId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plugin inválido'
                });
                return;
            }
            const success = await this.pluginService.enablePlugin(pluginId);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Plugin não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Plugin habilitado com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao habilitar plugin:', error);
            if (error.message === 'Arquivo do plugin não encontrado') {
                res.status(400).json({
                    success: false,
                    message: error.message
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Desabilitar plugin
     */
    async disable(req, res) {
        try {
            const { id } = req.params;
            const pluginId = parseInt(id);
            if (isNaN(pluginId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plugin inválido'
                });
                return;
            }
            const success = await this.pluginService.disablePlugin(pluginId);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Plugin não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Plugin desabilitado com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao desabilitar plugin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Upload seguro de plugin com validações completas
     */
    async upload(req, res) {
        try {
            const uploadSingle = this.uploadMiddleware.single('plugin');
            uploadSingle(req, res, async (error) => {
                if (error) {
                    if (error instanceof multer_1.default.MulterError) {
                        if (error.code === 'LIMIT_FILE_SIZE') {
                            const maxSize = this.securityService.getConfig().maxFileSize;
                            res.status(400).json({
                                success: false,
                                message: `Arquivo muito grande. Tamanho máximo: ${this.formatBytes(maxSize)}`
                            });
                            return;
                        }
                    }
                    logger_1.Logger.warn('Erro no upload do plugin:', error.message);
                    res.status(400).json({
                        success: false,
                        message: error.message || 'Erro no upload do arquivo'
                    });
                    return;
                }
                if (!req.file) {
                    res.status(400).json({
                        success: false,
                        message: 'Nenhum arquivo enviado'
                    });
                    return;
                }
                try {
                    const { server_id } = req.body;
                    if (!server_id) {
                        res.status(400).json({
                            success: false,
                            message: 'ID do servidor é obrigatório'
                        });
                        return;
                    }
                    const serverIdNum = parseInt(server_id);
                    if (isNaN(serverIdNum) || serverIdNum <= 0) {
                        res.status(400).json({
                            success: false,
                            message: 'ID do servidor inválido'
                        });
                        return;
                    }
                    logger_1.Logger.info(`Iniciando upload de plugin: ${req.file.originalname} (${this.formatBytes(req.file.size)})`);
                    // VALIDAÇÃO DE SEGURANÇA COMPLETA
                    const validation = await this.pluginService.validatePluginForUpload(req.file.path);
                    if (!validation.isValid) {
                        // Remover arquivo inválido
                        try {
                            await this.pluginService.delete(parseInt(req.file.filename)); // Isso pode não funcionar, usar fs diretamente
                            const fs = require('fs').promises;
                            await fs.unlink(req.file.path);
                        }
                        catch (cleanupError) {
                            logger_1.Logger.warn('Erro ao remover arquivo inválido:', cleanupError);
                        }
                        res.status(400).json({
                            success: false,
                            message: 'Plugin rejeitado por motivos de segurança',
                            errors: validation.errors,
                            warnings: validation.warnings,
                            hasVirus: validation.hasVirus
                        });
                        return;
                    }
                    // Log de validação bem-sucedida
                    if (validation.warnings.length > 0) {
                        logger_1.Logger.warn(`Plugin aprovado com avisos: ${req.file.originalname}`, {
                            warnings: validation.warnings
                        });
                    }
                    else {
                        logger_1.Logger.info(`Plugin validado com sucesso: ${req.file.originalname}`);
                    }
                    // Instalar plugin
                    const plugin = await this.pluginService.installPluginFromFile(req.file.path, serverIdNum);
                    const response = {
                        success: true,
                        message: 'Plugin instalado e validado com sucesso',
                        data: {
                            plugin,
                            validation: {
                                warnings: validation.warnings,
                                metadata: validation.metadata
                            }
                        }
                    };
                    logger_1.Logger.info(`Plugin instalado com sucesso: ${plugin.name} (ID: ${plugin.id})`);
                    res.status(201).json(response);
                }
                catch (installError) {
                    logger_1.Logger.error('Erro ao instalar plugin após validação:', installError);
                    // Tentar remover arquivo em caso de erro
                    if (req.file?.path) {
                        try {
                            const fs = require('fs').promises;
                            await fs.unlink(req.file.path);
                        }
                        catch (cleanupError) {
                            logger_1.Logger.warn('Erro ao limpar arquivo após falha:', cleanupError);
                        }
                    }
                    res.status(installError.status || 500).json({
                        success: false,
                        message: installError.message || 'Erro ao instalar plugin',
                        error: installError.code || 'INSTALL_ERROR'
                    });
                }
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro crítico no upload do plugin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor durante upload'
            });
        }
    }
    /**
     * Utilitário para formatar bytes
     */
    formatBytes(bytes) {
        if (bytes === 0)
            return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    /**
     * Obter configuração do plugin
     */
    async getConfig(req, res) {
        try {
            const { id } = req.params;
            const pluginId = parseInt(id);
            if (isNaN(pluginId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plugin inválido'
                });
                return;
            }
            const config = await this.pluginService.getPluginConfig(pluginId);
            const response = {
                success: true,
                data: config || {}
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter configuração do plugin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualizar configuração do plugin
     */
    async updateConfig(req, res) {
        try {
            const { id } = req.params;
            const pluginId = parseInt(id);
            const config = req.body;
            if (isNaN(pluginId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plugin inválido'
                });
                return;
            }
            const success = await this.pluginService.updatePluginConfig(pluginId, config);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Plugin não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Configuração do plugin atualizada com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar configuração do plugin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Listar plugins disponíveis
     */
    async listAvailable(req, res) {
        try {
            const plugins = await this.pluginService.listAvailablePlugins();
            const response = {
                success: true,
                data: plugins
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar plugins disponíveis:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Estatísticas dos plugins
     */
    async stats(req, res) {
        try {
            const stats = await this.pluginService.getPluginStats();
            const response = {
                success: true,
                data: stats
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos plugins:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Sincronizar plugins com servidor
     */
    async sync(req, res) {
        try {
            const { serverId } = req.params;
            const serverIdNum = parseInt(serverId);
            if (isNaN(serverIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            await this.pluginService.syncPluginsWithServer(serverIdNum);
            const response = {
                success: true,
                message: `Plugins sincronizados com sucesso para o servidor ${serverIdNum}`
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao sincronizar plugins:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
}
exports.PluginController = PluginController;
//# sourceMappingURL=PluginController.js.map