"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CMSController = void 0;
const CMSService_1 = require("../services/CMSService");
const LogService_1 = require("../services/LogService");
const logger_1 = require("../utils/logger");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const promises_1 = __importDefault(require("fs/promises"));
class CMSController {
    constructor() {
        // Configuração do multer para upload de arquivos CMS
        this.upload = (0, multer_1.default)({
            storage: multer_1.default.diskStorage({
                destination: async (req, file, cb) => {
                    const uploadDir = path_1.default.join(process.cwd(), 'uploads', 'cms');
                    try {
                        await promises_1.default.mkdir(uploadDir, { recursive: true });
                        cb(null, uploadDir);
                    }
                    catch (error) {
                        cb(error, uploadDir);
                    }
                },
                filename: (req, file, cb) => {
                    const uniqueName = `${Date.now()}-${file.originalname}`;
                    cb(null, uniqueName);
                }
            }),
            fileFilter: (req, file, cb) => {
                // Aceitar apenas arquivos ZIP
                if (file.mimetype === 'application/zip' || file.mimetype === 'application/x-zip-compressed') {
                    cb(null, true);
                }
                else {
                    cb(new Error('Apenas arquivos ZIP são permitidos'), false);
                }
            },
            limits: {
                fileSize: 100 * 1024 * 1024 // 100MB
            }
        });
        this.cmsService = new CMSService_1.CMSService();
        this.logService = new LogService_1.LogService();
    }
    /**
     * Lista todas as CMS
     */
    async index(req, res) {
        try {
            const cms = await this.cmsService.findAll();
            res.json({
                success: true,
                data: cms
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar CMS:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Busca CMS por ID
     */
    async show(req, res) {
        try {
            const { id } = req.params;
            const cmsId = parseInt(id);
            if (isNaN(cmsId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID inválido'
                });
                return;
            }
            const cms = await this.cmsService.findById(cmsId);
            if (!cms) {
                res.status(404).json({
                    success: false,
                    message: 'CMS não encontrada'
                });
                return;
            }
            res.json({
                success: true,
                data: cms
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar CMS:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Cria uma nova CMS
     */
    async store(req, res) {
        try {
            const { type, nome, nome_arquivo, print1, print2, print3, plano_minimo, config_path, config_content, runComposerInstall } = req.body;
            logger_1.Logger.info('CMS create request', {
                nome,
                nome_arquivo,
                runComposerInstall,
                hasFile: !!req.file
            });
            // Validações básicas
            if (!nome || !nome_arquivo || !plano_minimo || !config_path || !config_content) {
                res.status(400).json({
                    success: false,
                    message: 'Campos obrigatórios não preenchidos'
                });
                return;
            }
            // Verificar se arquivo foi enviado
            if (!req.file) {
                res.status(400).json({
                    success: false,
                    message: 'Arquivo da CMS é obrigatório'
                });
            }
            const cmsData = {
                type: type,
                name: nome,
                filename: nome_arquivo,
                screenshot1: print1 || undefined,
                screenshot2: print2 || undefined,
                screenshot3: print3 || undefined,
                min_plan_id: parseInt(plano_minimo),
                file_path: req.file.filename,
                config_path,
                config_content,
                run_composer_install: runComposerInstall === 'true' || runComposerInstall === true
            };
            const cms = await this.cmsService.create(cmsData);
            logger_1.Logger.info(`CMS created successfully: ${cms.name} (ID: ${cms.id})`);
            // Registrar log de auditoria
            const adminId = req.user?.id || 1;
            await this.logService.logAdminAction(adminId, 'CMS_CREATED', `CMS "${cms.name}" criada com sucesso`, cms.id, undefined);
            res.status(201).json({
                success: true,
                message: 'CMS criada com sucesso',
                data: cms
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar CMS:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualiza uma CMS
     */
    async update(req, res) {
        try {
            const { id } = req.params;
            const cmsId = parseInt(id);
            logger_1.Logger.info(`CMS update request: ID ${cmsId}`, { body: req.body });
            if (isNaN(cmsId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID inválido'
                });
                return;
            }
            const updateData = {};
            // Mapear campos do frontend (português) para backend (inglês)
            const fieldMapping = {
                'nome': 'name',
                'nome_arquivo': 'filename',
                'versao': 'version',
                'tamanho': 'size',
                'status': 'is_active',
                'print1': 'screenshot1',
                'print2': 'screenshot2',
                'print3': 'screenshot3',
                'plano_minimo': 'min_plan_id',
                'config_path': 'config_path',
                'config_content': 'config_content',
                'is_active': 'is_active',
                'runComposerInstall': 'run_composer_install',
                'allowed_plans': 'allowed_plans'
            };
            const allowedFields = Object.keys(fieldMapping);
            allowedFields.forEach(field => {
                if (req.body[field] !== undefined) {
                    const backendField = fieldMapping[field];
                    let value = req.body[field];
                    // Processar campos especiais
                    if (field === 'allowed_plans' && typeof value === 'string') {
                        try {
                            value = JSON.parse(value);
                        }
                        catch (e) {
                            console.error('Erro ao parsear allowed_plans:', e);
                            value = [];
                        }
                    }
                    updateData[backendField] = value;
                }
            });
            // Se um novo arquivo foi enviado, atualizar o file_path
            if (req.file) {
                updateData.file_path = req.file.filename;
                // Remover arquivo antigo se existir
                const oldCms = await this.cmsService.findById(cmsId);
                if (oldCms && oldCms.file_path) {
                    try {
                        const oldFilePath = path_1.default.join(process.cwd(), 'uploads', 'cms', oldCms.file_path);
                        await promises_1.default.unlink(oldFilePath);
                    }
                    catch (error) {
                        logger_1.Logger.warn('Erro ao remover arquivo antigo:', error);
                    }
                }
            }
            const cms = await this.cmsService.update(cmsId, updateData);
            logger_1.Logger.info(`CMS updated in service: ${cmsId}`, { updateData, cms: cms ? 'found' : 'not found' });
            if (!cms) {
                res.status(404).json({
                    success: false,
                    message: 'CMS não encontrada'
                });
                return;
            }
            logger_1.Logger.info(`CMS update successful: ${cmsId}`);
            // TODO: Reativar log de auditoria após corrigir erro de argumentos
            // const adminId = (req as any).user?.id || 1
            // await this.logService.logAdminAction(
            //   adminId,
            //   'CMS_UPDATED',
            //   `CMS "${cms.name}" foi atualizada`,
            //   cms.id.toString()
            // )
            res.json({
                success: true,
                message: 'CMS atualizada com sucesso',
                data: cms
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar CMS:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Remove uma CMS
     */
    async destroy(req, res) {
        try {
            const { id } = req.params;
            const cmsId = parseInt(id);
            if (isNaN(cmsId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID inválido'
                });
                return;
            }
            // Buscar CMS antes de deletar para remover arquivo
            const cms = await this.cmsService.findById(cmsId);
            if (cms && cms.file_path) {
                try {
                    const filePath = path_1.default.join(process.cwd(), 'uploads', 'cms', cms.file_path);
                    await promises_1.default.unlink(filePath);
                }
                catch (error) {
                    logger_1.Logger.warn('Erro ao remover arquivo da CMS:', error);
                }
            }
            const deleted = await this.cmsService.delete(cmsId);
            if (!deleted) {
                res.status(404).json({
                    success: false,
                    message: 'CMS não encontrada'
                });
                return;
            }
            // Registrar log de auditoria (usar dados da CMS que foi buscada antes)
            const adminId = req.user?.id || 1;
            await this.logService.logAdminAction(adminId, 'CMS_DELETED', `CMS "${cms?.name || 'Desconhecida'}" foi removida`, cmsId, undefined);
            res.json({
                success: true,
                message: 'CMS removida com sucesso'
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover CMS:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Define uma CMS como padrão
     */
    async setDefault(req, res) {
        try {
            const { id } = req.params;
            const cmsId = parseInt(id);
            if (isNaN(cmsId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID inválido'
                });
                return;
            }
            // Verificar se a CMS existe
            const cms = await this.cmsService.findById(cmsId);
            if (!cms) {
                res.status(404).json({
                    success: false,
                    message: 'CMS não encontrada'
                });
                return;
            }
            // Definir como padrão
            await this.cmsService.setAsDefault(cmsId);
            // Registrar log de auditoria
            const adminId = req.user?.id || 1;
            await this.logService.logAdminAction(adminId, 'CMS_SET_DEFAULT', `CMS "${cms.name}" definida como padrão`, cms.id, undefined);
            res.json({
                success: true,
                message: `CMS "${cms.name}" definida como padrão com sucesso`
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao definir CMS como padrão:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Download de arquivo CMS
     */
    async download(req, res) {
        try {
            const { id } = req.params;
            const cmsId = parseInt(id);
            if (isNaN(cmsId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da CMS inválido'
                });
                return;
            }
            // Buscar CMS no banco
            const cms = await this.cmsService.findById(cmsId);
            if (!cms) {
                res.status(404).json({
                    success: false,
                    message: 'CMS não encontrada'
                });
                return;
            }
            // Verificar se o arquivo existe
            const filePath = path_1.default.join(process.cwd(), 'uploads', 'cms', cms.filename);
            try {
                await promises_1.default.access(filePath);
            }
            catch (error) {
                res.status(404).json({
                    success: false,
                    message: 'Arquivo da CMS não encontrado'
                });
                return;
            }
            // Registrar log de auditoria
            await this.logService.logAdminAction(req.user?.id || 1, 'CMS_DOWNLOADED', `CMS "${cms.name}" foi baixada`, cmsId, 'low');
            // Enviar arquivo para download
            res.download(filePath, cms.filename, (err) => {
                if (err) {
                    logger_1.Logger.error('Erro ao fazer download do arquivo CMS:', err);
                    // Não enviar resposta aqui pois headers já foram enviados
                }
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao fazer download da CMS:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Upload de arquivo CMS (middleware)
     */
    uploadFile() {
        return this.upload.single('arquivo');
    }
    /**
     * Busca CMS por tipo e plano
     */
    async findByTypeAndPlan(req, res) {
        try {
            const { tipo, planoMinimo } = req.query;
            if (!tipo || !planoMinimo) {
                res.status(400).json({
                    success: false,
                    message: 'Tipo e plano mínimo são obrigatórios'
                });
            }
            const cms = await this.cmsService.findByTypeAndPlan(tipo, parseInt(planoMinimo));
            res.json({
                success: true,
                data: cms
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar CMS por tipo e plano:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
}
exports.CMSController = CMSController;
//# sourceMappingURL=CMSController.js.map