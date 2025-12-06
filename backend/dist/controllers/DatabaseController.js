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
exports.DatabaseController = void 0;
const DatabaseService_1 = require("../services/DatabaseService");
const logger_1 = require("../utils/logger");
const config_1 = require("../config");
const multer_1 = __importDefault(require("multer"));
const path = __importStar(require("path"));
class DatabaseController {
    constructor() {
        this.databaseService = new DatabaseService_1.DatabaseService();
        // Configurar multer para upload de arquivos SQL
        const storage = multer_1.default.diskStorage({
            destination: (req, file, cb) => {
                cb(null, config_1.config.database?.uploadPath || './uploads/database-releases');
            },
            filename: (req, file, cb) => {
                const uniqueName = `temp_${Date.now()}_${file.originalname}`;
                cb(null, uniqueName);
            }
        });
        const fileFilter = (req, file, cb) => {
            if (path.extname(file.originalname).toLowerCase() === '.sql') {
                cb(null, true);
            }
            else {
                cb(new Error('Apenas arquivos SQL são aceitos'));
            }
        };
        this.upload = (0, multer_1.default)({
            storage,
            fileFilter,
            limits: {
                fileSize: config_1.config.database?.maxFileSize || 50 * 1024 * 1024 // 50MB default
            }
        });
    }
    /**
     * Listar releases de banco de dados
     */
    async index(req, res) {
        try {
            logger_1.Logger.info('DatabaseController.index: Iniciando busca de releases');
            const releases = await this.databaseService.findAll();
            logger_1.Logger.info(`DatabaseController.index: Encontrados ${releases.length} releases`);
            const response = {
                success: true,
                data: releases
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('DatabaseController.index: Erro detalhado:', error);
            logger_1.Logger.error('DatabaseController.index: Stack:', error.stack);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                error: error.message
            });
        }
    }
    /**
     * Buscar release por ID
     */
    async show(req, res) {
        try {
            const { id } = req.params;
            const releaseId = parseInt(id);
            if (isNaN(releaseId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do release inválido'
                });
                return;
            }
            const release = await this.databaseService.findById(releaseId);
            if (!release) {
                res.status(404).json({
                    success: false,
                    message: 'Release não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                data: release
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar release:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Obter último release ativo
     */
    async getLatestActive(req, res) {
        try {
            const release = await this.databaseService.getLatestActive();
            const response = {
                success: true,
                data: release
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar último release ativo:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Criar release de banco
     */
    async create(req, res) {
        try {
            const { name, version, description } = req.body;
            const currentUser = req.user;
            // Validações
            if (!name?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Nome é obrigatório',
                    errors: { name: 'Nome é obrigatório' }
                });
                return;
            }
            if (!version?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Versão é obrigatória',
                    errors: { version: 'Versão é obrigatória' }
                });
                return;
            }
            if (!description?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Descrição é obrigatória',
                    errors: { description: 'Descrição é obrigatória' }
                });
                return;
            }
            if (!req.file) {
                res.status(400).json({
                    success: false,
                    message: 'Arquivo SQL é obrigatório',
                    errors: { arquivo: 'Arquivo SQL é obrigatório' }
                });
                return;
            }
            const request = {
                name: name.trim(),
                version: version.trim(),
                description: description.trim(),
                file: req.file
            };
            const release = await this.databaseService.create(request, currentUser?.id || 0);
            const response = {
                success: true,
                message: 'Release de banco criado com sucesso',
                data: release
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar release de banco:', error);
            if (error.message.includes('já existe')) {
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
     * Atualizar release
     */
    async update(req, res) {
        try {
            const { id } = req.params;
            const releaseId = parseInt(id);
            if (isNaN(releaseId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do release inválido'
                });
                return;
            }
            const { name, version, description, status } = req.body;
            const updateRequest = {};
            if (name !== undefined)
                updateRequest.name = name?.trim();
            if (version !== undefined)
                updateRequest.version = version?.trim();
            if (description !== undefined)
                updateRequest.description = description?.trim();
            if (status !== undefined)
                updateRequest.status = status;
            const release = await this.databaseService.update(releaseId, updateRequest);
            if (!release) {
                res.status(404).json({
                    success: false,
                    message: 'Release não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Release atualizado com sucesso',
                data: release
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar release:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Deletar release
     */
    async destroy(req, res) {
        try {
            const { id } = req.params;
            const releaseId = parseInt(id);
            if (isNaN(releaseId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do release inválido'
                });
                return;
            }
            const success = await this.databaseService.delete(releaseId);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Release não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Release removido com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar release:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Download do arquivo SQL
     */
    async download(req, res) {
        try {
            const { id } = req.params;
            const releaseId = parseInt(id);
            if (isNaN(releaseId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do release inválido'
                });
                return;
            }
            const release = await this.databaseService.findById(releaseId);
            if (!release || !release.file_path) {
                res.status(404).json({
                    success: false,
                    message: 'Arquivo não encontrado'
                });
                return;
            }
            // Verificar se arquivo existe
            const fs = require('fs');
            if (!fs.existsSync(release.file_path)) {
                res.status(404).json({
                    success: false,
                    message: 'Arquivo não encontrado no sistema'
                });
                return;
            }
            // Enviar arquivo
            const fileName = `${release.name}_${release.version}.sql`;
            res.download(release.file_path, fileName, (error) => {
                if (error) {
                    logger_1.Logger.error('Erro ao fazer download do arquivo:', error);
                }
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro no download:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Executar SQL ativo em servidor (para criação/reinstalação de hotéis)
     */
    async executeActiveOnServer(req, res) {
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
            const success = await this.databaseService.executeActiveSqlOnServer(serverIdNum);
            const response = {
                success: true,
                message: 'SQL ativo executado com sucesso no servidor'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao executar SQL ativo:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Executar SQL em servidor
     */
    async executeOnServer(req, res) {
        try {
            const { id } = req.params;
            const { serverId } = req.body;
            const releaseId = parseInt(id);
            const serverIdNum = parseInt(serverId);
            if (isNaN(releaseId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do release inválido'
                });
                return;
            }
            if (isNaN(serverIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            const success = await this.databaseService.executeSqlOnServer(releaseId, serverIdNum);
            const response = {
                success: true,
                message: 'SQL executado com sucesso no servidor'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao executar SQL:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Estatísticas dos releases
     */
    async stats(req, res) {
        try {
            const stats = await this.databaseService.getStats();
            const response = {
                success: true,
                data: stats
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Middleware de upload
     */
    uploadFile() {
        return this.upload.single('arquivo');
    }
}
exports.DatabaseController = DatabaseController;
//# sourceMappingURL=DatabaseController.js.map