"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileManagerController = void 0;
const FileManagerService_1 = require("../services/FileManagerService");
const logger_1 = require("../utils/logger");
const multer_1 = __importDefault(require("multer"));
class FileManagerController {
    constructor() {
        this.fileManagerService = new FileManagerService_1.FileManagerService();
        // Configurar multer para upload de arquivos
        const storage = multer_1.default.diskStorage({
            destination: (req, file, cb) => {
                cb(null, process.env.FILE_MANAGER_TEMP_DIR || './temp');
            },
            filename: (req, file, cb) => {
                const uniqueName = `fm_${Date.now()}_${file.originalname}`;
                cb(null, uniqueName);
            }
        });
        this.upload = (0, multer_1.default)({
            storage,
            limits: {
                fileSize: parseInt(process.env.MAX_FILE_MANAGER_SIZE || '10485760') // 10MB default
            }
        });
    }
    /**
     * Processar comandos elFinder (compatível com elFinder client)
     */
    async processElfinder(req, res) {
        try {
            const { server_id, cmd, ...params } = req.body;
            const currentUser = req.user;
            if (!server_id) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor é obrigatório'
                });
                return;
            }
            // Verificar se usuário tem acesso ao servidor
            const server = await this.fileManagerService.getServerInfo(server_id);
            if (!server || server.client_email !== currentUser.email) {
                res.status(403).json({
                    success: false,
                    message: 'Acesso negado ao servidor'
                });
                return;
            }
            // Processar comando elFinder
            const result = await this.fileManagerService.processElfinderRequest(server_id, cmd, {
                ...params,
                userId: currentUser.id
            });
            res.json(result);
        }
        catch (error) {
            logger_1.Logger.error('Erro no elFinder:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Criar sessão de gerenciador de arquivos (legado)
     */
    async createSession(req, res) {
        try {
            const { server_id } = req.body;
            const currentUser = req.user;
            if (!server_id) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor é obrigatório',
                    errors: { server_id: 'ID do servidor é obrigatório' }
                });
                return;
            }
            const serverIdNum = parseInt(server_id);
            if (isNaN(serverIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor deve ser um número',
                    errors: { server_id: 'ID do servidor deve ser um número' }
                });
                return;
            }
            const session = await this.fileManagerService.createSession(serverIdNum, currentUser?.id || 0);
            const response = {
                success: true,
                message: 'Sessão de gerenciador de arquivos criada com sucesso',
                data: session
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar sessão:', error);
            if (error.message === 'Servidor não encontrado') {
                res.status(404).json({
                    success: false,
                    message: error.message,
                    errors: { server_id: 'Servidor não encontrado' }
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
     * Listar arquivos/diretórios
     */
    async listFiles(req, res) {
        try {
            const { sessionId } = req.params;
            const { path: currentPath = '/' } = req.query;
            if (!sessionId) {
                res.status(400).json({
                    success: false,
                    message: 'Session ID é obrigatório'
                });
                return;
            }
            const files = await this.fileManagerService.listFiles(sessionId, currentPath);
            const response = {
                success: true,
                data: {
                    session_id: sessionId,
                    current_path: currentPath,
                    files
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar arquivos:', error);
            if (error.message.includes('Sessão inválida')) {
                res.status(401).json({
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
     * Criar diretório
     */
    async createDirectory(req, res) {
        try {
            const { sessionId } = req.params;
            const { path: dirPath, name } = req.body;
            if (!sessionId || !name?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Session ID e nome são obrigatórios',
                    errors: {
                        sessionId: !sessionId ? 'Session ID é obrigatório' : undefined,
                        name: !name?.trim() ? 'Nome é obrigatório' : undefined
                    }
                });
                return;
            }
            const success = await this.fileManagerService.createDirectory(sessionId, dirPath || '/', name.trim());
            if (!success) {
                res.status(400).json({
                    success: false,
                    message: 'Erro ao criar diretório'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Diretório criado com sucesso'
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar diretório:', error);
            if (error.message.includes('Sessão inválida')) {
                res.status(401).json({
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
     * Upload de arquivo
     */
    async uploadFile(req, res) {
        try {
            const uploadSingle = this.upload.single('file');
            uploadSingle(req, res, async (error) => {
                if (error) {
                    if (error instanceof multer_1.default.MulterError) {
                        if (error.code === 'LIMIT_FILE_SIZE') {
                            res.status(400).json({
                                success: false,
                                message: 'Arquivo muito grande. Tamanho máximo: 10MB'
                            });
                            return;
                        }
                    }
                    res.status(400).json({
                        success: false,
                        message: error.message || 'Erro no upload'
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
                    const { sessionId } = req.params;
                    const { path: targetPath = '/' } = req.body;
                    if (!sessionId) {
                        res.status(400).json({
                            success: false,
                            message: 'Session ID é obrigatório'
                        });
                        return;
                    }
                    const success = await this.fileManagerService.uploadFile(sessionId, req.file.path, targetPath, req.file.originalname);
                    if (!success) {
                        res.status(400).json({
                            success: false,
                            message: 'Erro ao fazer upload do arquivo'
                        });
                        return;
                    }
                    const response = {
                        success: true,
                        message: 'Arquivo enviado com sucesso',
                        data: {
                            filename: req.file.originalname,
                            size: req.file.size
                        }
                    };
                    res.status(201).json(response);
                }
                catch (uploadError) {
                    logger_1.Logger.error('Erro ao fazer upload:', uploadError);
                    if (uploadError.message.includes('Sessão inválida')) {
                        res.status(401).json({
                            success: false,
                            message: uploadError.message
                        });
                        return;
                    }
                    res.status(500).json({
                        success: false,
                        message: uploadError.message || 'Erro ao fazer upload do arquivo'
                    });
                }
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro no upload:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Download de arquivo
     */
    async downloadFile(req, res) {
        try {
            const { sessionId, filePath } = req.params;
            if (!sessionId || !filePath) {
                res.status(400).json({
                    success: false,
                    message: 'Session ID e caminho do arquivo são obrigatórios'
                });
                return;
            }
            const filePathResult = await this.fileManagerService.downloadFile(sessionId, filePath);
            if (!filePathResult) {
                res.status(404).json({
                    success: false,
                    message: 'Arquivo não encontrado'
                });
                return;
            }
            // Em produção, isso serviria o arquivo diretamente
            const response = {
                success: true,
                message: 'Arquivo preparado para download',
                data: {
                    download_url: `/api/file-manager/download/${sessionId}/${encodeURIComponent(filePath)}`
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao fazer download:', error);
            if (error.message.includes('Sessão inválida')) {
                res.status(401).json({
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
     * Deletar arquivo/diretório
     */
    async deleteFile(req, res) {
        try {
            const { sessionId, filePath } = req.params;
            if (!sessionId || !filePath) {
                res.status(400).json({
                    success: false,
                    message: 'Session ID e caminho do arquivo são obrigatórios'
                });
                return;
            }
            const success = await this.fileManagerService.deleteFile(sessionId, filePath);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Arquivo não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Arquivo/diretório removido com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar arquivo:', error);
            if (error.message.includes('Sessão inválida')) {
                res.status(401).json({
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
     * Renomear arquivo/diretório
     */
    async renameFile(req, res) {
        try {
            const { sessionId, filePath } = req.params;
            const { newName } = req.body;
            if (!sessionId || !filePath || !newName?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Session ID, caminho do arquivo e novo nome são obrigatórios',
                    errors: {
                        sessionId: !sessionId ? 'Session ID é obrigatório' : undefined,
                        filePath: !filePath ? 'Caminho do arquivo é obrigatório' : undefined,
                        newName: !newName?.trim() ? 'Novo nome é obrigatório' : undefined
                    }
                });
                return;
            }
            const success = await this.fileManagerService.renameFile(sessionId, filePath, newName.trim());
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Arquivo não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Arquivo/diretório renomeado com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao renomear arquivo:', error);
            if (error.message.includes('Sessão inválida')) {
                res.status(401).json({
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
     * Ler conteúdo de arquivo
     */
    async readFile(req, res) {
        try {
            const { sessionId, filePath } = req.params;
            if (!sessionId || !filePath) {
                res.status(400).json({
                    success: false,
                    message: 'Session ID e caminho do arquivo são obrigatórios'
                });
                return;
            }
            const content = await this.fileManagerService.readFile(sessionId, filePath);
            const response = {
                success: true,
                data: {
                    path: filePath,
                    content
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao ler arquivo:', error);
            if (error.message.includes('Sessão inválida')) {
                res.status(401).json({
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
     * Salvar conteúdo de arquivo
     */
    async saveFile(req, res) {
        try {
            const { sessionId, filePath } = req.params;
            const { content } = req.body;
            if (!sessionId || !filePath) {
                res.status(400).json({
                    success: false,
                    message: 'Session ID e caminho do arquivo são obrigatórios'
                });
                return;
            }
            if (content === undefined) {
                res.status(400).json({
                    success: false,
                    message: 'Conteúdo é obrigatório',
                    errors: { content: 'Conteúdo é obrigatório' }
                });
                return;
            }
            const success = await this.fileManagerService.saveFile(sessionId, filePath, content);
            if (!success) {
                res.status(400).json({
                    success: false,
                    message: 'Erro ao salvar arquivo'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Arquivo salvo com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao salvar arquivo:', error);
            if (error.message.includes('Sessão inválida')) {
                res.status(401).json({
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
     * Limpar sessões expiradas
     */
    async cleanExpiredSessions(req, res) {
        try {
            const cleanedCount = await this.fileManagerService.cleanExpiredSessions();
            const response = {
                success: true,
                message: `${cleanedCount} sessões expiradas removidas`,
                data: { cleaned_count: cleanedCount }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar sessões expiradas:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Estatísticas do gerenciador de arquivos
     */
    async stats(req, res) {
        try {
            const stats = await this.fileManagerService.getStats();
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
}
exports.FileManagerController = FileManagerController;
//# sourceMappingURL=FileManagerController.js.map