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
exports.FileManagerService = void 0;
const database_1 = __importDefault(require("@/config/database"));
const logger_1 = require("@/utils/logger");
const LogService_1 = require("./LogService");
const ServerService_1 = require("./ServerService");
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const util_1 = require("util");
const readdir = (0, util_1.promisify)(fs.readdir);
const stat = (0, util_1.promisify)(fs.stat);
class FileManagerService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
        this.serverService = new ServerService_1.ServerService();
    }
    /**
     * Criar sessão de gerenciamento de arquivos
     */
    async createSession(serverId, userId) {
        try {
            // Verificar se servidor existe e usuário tem acesso
            const server = await this.serverService.findById(serverId);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            const sessionId = this.generateSessionId();
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 2); // Sessão válida por 2 horas
            // Inserir sessão no banco
            await this.db.query('INSERT INTO file_manager_sessions (session_id, server_id, user_id, expires_at) VALUES (?, ?, ?, ?)', [sessionId, serverId, userId, expiresAt]);
            const session = {
                id: sessionId,
                server_id: serverId,
                user_id: userId,
                created_at: new Date(),
                expires_at: expiresAt
            };
            // Registrar log
            await this.logService.logAdminAction(userId, 'FILE_MANAGER_SESSION_CREATED', `Sessão de gerenciador de arquivos criada para servidor ${serverId}`, serverId);
            return session;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar sessão de gerenciador de arquivos:', error);
            throw error;
        }
    }
    /**
     * Validar sessão
     */
    async validateSession(sessionId) {
        try {
            const rows = await this.db.query('SELECT session_id, server_id, user_id, created_at, expires_at FROM file_manager_sessions WHERE session_id = ? AND expires_at > NOW()', [sessionId]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.session_id,
                server_id: row.server_id,
                user_id: row.user_id,
                created_at: new Date(row.created_at),
                expires_at: new Date(row.expires_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao validar sessão:', error);
            return null;
        }
    }
    /**
     * Listar arquivos/diretórios
     */
    async listFiles(sessionId, currentPath = '/') {
        try {
            const session = await this.validateSession(sessionId);
            if (!session) {
                throw new Error('Sessão inválida ou expirada');
            }
            const server = await this.serverService.findById(session.server_id);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            // Para simplificar, vamos trabalhar com o diretório do servidor
            // Em produção, isso seria feito via SFTP/SCP
            const basePath = `/home/${server.usuario}/web/${server.hotel_url}/public_html`;
            const fullPath = path.join(basePath, currentPath);
            // Por enquanto, simularemos a listagem de arquivos
            // Em produção, isso seria feito via SSH/SFTP
            const files = [
                {
                    name: 'index.php',
                    path: 'index.php',
                    type: 'file',
                    size: 1024,
                    modified: new Date(),
                    permissions: '644',
                    readable: true,
                    writable: true,
                    executable: false
                },
                {
                    name: 'assets',
                    path: 'assets',
                    type: 'directory',
                    modified: new Date(),
                    permissions: '755',
                    readable: true,
                    writable: true,
                    executable: true
                },
                {
                    name: 'system',
                    path: 'system',
                    type: 'directory',
                    modified: new Date(),
                    permissions: '755',
                    readable: true,
                    writable: true,
                    executable: true
                }
            ];
            return files;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar arquivos:', error);
            throw error;
        }
    }
    /**
     * Criar diretório
     */
    async createDirectory(sessionId, dirPath, name) {
        try {
            const session = await this.validateSession(sessionId);
            if (!session) {
                throw new Error('Sessão inválida ou expirada');
            }
            const server = await this.serverService.findById(session.server_id);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            // Em produção, isso seria feito via SSH
            const fullPath = `/home/${server.usuario}/web/${server.hotel_url}/public_html/${dirPath}/${name}`;
            logger_1.Logger.info(`Diretório criado: ${fullPath}`);
            // Registrar log
            await this.logService.logAdminAction(session.user_id, 'FILE_MANAGER_DIR_CREATED', `Diretório criado: ${name}`, session.server_id);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar diretório:', error);
            throw error;
        }
    }
    /**
     * Upload de arquivo
     */
    async uploadFile(sessionId, filePath, targetPath, fileName) {
        try {
            const session = await this.validateSession(sessionId);
            if (!session) {
                throw new Error('Sessão inválida ou expirada');
            }
            const server = await this.serverService.findById(session.server_id);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            // Em produção, isso seria feito via SFTP/SCP
            const fullPath = `/home/${server.usuario}/web/${server.hotel_url}/public_html/${targetPath}/${fileName}`;
            logger_1.Logger.info(`Arquivo enviado: ${fileName} para ${fullPath}`);
            // Registrar log
            await this.logService.logAdminAction(session.user_id, 'FILE_MANAGER_FILE_UPLOADED', `Arquivo enviado: ${fileName}`, session.server_id);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao fazer upload de arquivo:', error);
            throw error;
        }
    }
    /**
     * Download de arquivo
     */
    async downloadFile(sessionId, filePath) {
        try {
            const session = await this.validateSession(sessionId);
            if (!session) {
                throw new Error('Sessão inválida ou expirada');
            }
            const server = await this.serverService.findById(session.server_id);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            // Em produção, isso retornaria o caminho do arquivo ou stream
            const fullPath = `/home/${server.usuario}/web/${server.hotel_url}/public_html/${filePath}`;
            // Registrar log
            await this.logService.logAdminAction(session.user_id, 'FILE_MANAGER_FILE_DOWNLOADED', `Arquivo baixado: ${filePath}`, session.server_id);
            return fullPath;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao fazer download de arquivo:', error);
            throw error;
        }
    }
    /**
     * Deletar arquivo/diretório
     */
    async deleteFile(sessionId, filePath) {
        try {
            const session = await this.validateSession(sessionId);
            if (!session) {
                throw new Error('Sessão inválida ou expirada');
            }
            const server = await this.serverService.findById(session.server_id);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            // Em produção, isso seria feito via SSH
            const fullPath = `/home/${server.usuario}/web/${server.hotel_url}/public_html/${filePath}`;
            logger_1.Logger.info(`Arquivo/diretório deletado: ${fullPath}`);
            // Registrar log
            await this.logService.logAdminAction(session.user_id, 'FILE_MANAGER_FILE_DELETED', `Arquivo/diretório deletado: ${filePath}`, session.server_id);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar arquivo:', error);
            throw error;
        }
    }
    /**
     * Renomear arquivo/diretório
     */
    async renameFile(sessionId, oldPath, newName) {
        try {
            const session = await this.validateSession(sessionId);
            if (!session) {
                throw new Error('Sessão inválida ou expirada');
            }
            const server = await this.serverService.findById(session.server_id);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            // Em produção, isso seria feito via SSH
            const fullPath = `/home/${server.usuario}/web/${server.hotel_url}/public_html/${oldPath}`;
            logger_1.Logger.info(`Arquivo/diretório renomeado: ${oldPath} -> ${newName}`);
            // Registrar log
            await this.logService.logAdminAction(session.user_id, 'FILE_MANAGER_FILE_RENAMED', `Arquivo/diretório renomeado: ${oldPath} -> ${newName}`, session.server_id);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao renomear arquivo:', error);
            throw error;
        }
    }
    /**
     * Ler conteúdo de arquivo
     */
    async readFile(sessionId, filePath) {
        try {
            const session = await this.validateSession(sessionId);
            if (!session) {
                throw new Error('Sessão inválida ou expirada');
            }
            const server = await this.serverService.findById(session.server_id);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            // Em produção, isso seria feito via SFTP/SCP
            // Por enquanto, retornamos conteúdo simulado
            const content = `<?php
// Arquivo: ${filePath}
// Servidor: ${server.hotel_nome}
// Este é um arquivo de exemplo
echo "Hello World!";
?>`;
            return content;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao ler arquivo:', error);
            throw error;
        }
    }
    /**
     * Salvar conteúdo de arquivo
     */
    async saveFile(sessionId, filePath, content) {
        try {
            const session = await this.validateSession(sessionId);
            if (!session) {
                throw new Error('Sessão inválida ou expirada');
            }
            const server = await this.serverService.findById(session.server_id);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            // Em produção, isso seria feito via SFTP/SCP
            const fullPath = `/home/${server.usuario}/web/${server.hotel_url}/public_html/${filePath}`;
            logger_1.Logger.info(`Arquivo salvo: ${filePath}`);
            // Registrar log
            await this.logService.logAdminAction(session.user_id, 'FILE_MANAGER_FILE_SAVED', `Arquivo salvo: ${filePath}`, session.server_id);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao salvar arquivo:', error);
            throw error;
        }
    }
    /**
     * Limpar sessões expiradas
     */
    async cleanExpiredSessions() {
        try {
            const result = await this.db.query('DELETE FROM file_manager_sessions WHERE expires_at < NOW()');
            const deletedCount = result.affectedRows || 0;
            if (deletedCount > 0) {
                logger_1.Logger.info(`${deletedCount} sessões expiradas de gerenciador de arquivos removidas`);
            }
            return deletedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar sessões expiradas:', error);
            return 0;
        }
    }
    /**
     * Gerar ID único para sessão
     */
    generateSessionId() {
        return `fm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    /**
     * Obter estatísticas do gerenciador de arquivos
     */
    async getStats() {
        try {
            // Sessões ativas
            const [activeResult] = await this.db.query('SELECT COUNT(*) as count FROM file_manager_sessions WHERE expires_at > NOW()');
            // Sessões criadas hoje
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const [todayResult] = await this.db.query('SELECT COUNT(*) as count FROM file_manager_sessions WHERE created_at >= ?', [today]);
            // Atividade recente (simulada)
            const recentActivity = [
                { action: 'file_uploaded', user: 'admin', file: 'index.php', time: new Date() },
                { action: 'directory_created', user: 'admin', path: 'assets', time: new Date() }
            ];
            return {
                active_sessions: activeResult.count || 0,
                total_sessions_today: todayResult.count || 0,
                recent_activity: recentActivity
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas do gerenciador de arquivos:', error);
            return {
                active_sessions: 0,
                total_sessions_today: 0,
                recent_activity: []
            };
        }
    }
}
exports.FileManagerService = FileManagerService;
//# sourceMappingURL=FileManagerService.js.map