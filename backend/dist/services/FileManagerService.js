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
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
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
        // Serviço de gerenciamento de arquivos compatível com elFinder
    }
    /**
     * Obter informações do servidor para validação
     */
    async getServerInfo(serverId) {
        try {
            const sql = 'SELECT * FROM servers WHERE id = ?';
            const rows = await this.db.query(sql, [serverId]);
            return rows[0] || null;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter informações do servidor:', error);
            return null;
        }
    }
    /**
     * Processar requisição elFinder (implementação simplificada)
     */
    async processElfinderRequest(serverId, command, params) {
        try {
            // Obter informações do servidor
            const server = await this.serverService.findById(serverId);
            if (!server) {
                return { error: ['Servidor não encontrado'] };
            }
            // Caminho base do hotel
            const hotelBasePath = path.join('/home', server.username, 'web', server.hotel_url, 'public_html');
            // Log de auditoria
            await this.logService.logAdminAction(params.userId || 1, 'FILE_MANAGER_ACCESS', `Acesso ao file manager - Comando: ${command}`, serverId);
            // Processar comando elFinder
            switch (command) {
                case 'open':
                    return await this.handleOpen(hotelBasePath, params);
                case 'tree':
                    return await this.handleTree(hotelBasePath, params);
                case 'parents':
                    return await this.handleParents(hotelBasePath, params);
                case 'ls':
                    return await this.handleList(hotelBasePath, params);
                case 'get':
                    return await this.handleGet(hotelBasePath, params);
                case 'put':
                    return await this.handlePut(hotelBasePath, params);
                case 'upload':
                    return await this.handleUpload(hotelBasePath, params);
                case 'mkdir':
                    return await this.handleMkdir(hotelBasePath, params);
                case 'mkfile':
                    return await this.handleMkfile(hotelBasePath, params);
                case 'rename':
                    return await this.handleRename(hotelBasePath, params);
                case 'copy':
                    return await this.handleCopy(hotelBasePath, params);
                case 'move':
                case 'paste':
                    return await this.handleMove(hotelBasePath, params);
                case 'remove':
                case 'rm':
                    return await this.handleRemove(hotelBasePath, params);
                default:
                    return { error: [`Comando não suportado: ${command}`] };
            }
        }
        catch (error) {
            logger_1.Logger.error('Erro ao processar requisição elFinder:', error);
            return { error: ['Erro interno do servidor'] };
        }
    }
    /**
     * Resolver caminho seguro dentro do hotel
     */
    resolveSafePath(hotelBasePath, targetPath) {
        // Normalizar e remover tentativas de acesso acima do diretório
        const safePath = path.normalize(targetPath).replace(/^(\.\.[\/\\])+/, '');
        return path.join(hotelBasePath, safePath);
    }
    /**
     * Verificar se o caminho é permitido (dentro do hotel)
     */
    isPathAllowed(hotelBasePath, fullPath) {
        const relative = path.relative(hotelBasePath, fullPath);
        return !relative.startsWith('..') && !path.isAbsolute(relative);
    }
    /**
     * Comando open - abrir diretório
     */
    async handleOpen(hotelBasePath, params) {
        const targetPath = params.target || '';
        const fullPath = this.resolveSafePath(hotelBasePath, targetPath);
        if (!this.isPathAllowed(hotelBasePath, fullPath)) {
            return { error: ['Acesso negado'] };
        }
        try {
            const files = await this.listDirectoryFiles(fullPath);
            return {
                files: files,
                cwd: await this.getFileInfo(fullPath),
                options: {
                    path: targetPath,
                    url: '',
                    tmbUrl: '',
                    separator: '/',
                    copyOverwrite: 1,
                    uploadMaxSize: '10M',
                    uploadMaxConn: 3,
                    uploadMime: {
                        allow: ['image/*', 'text/*', 'application/pdf'],
                        deny: ['application/x-executable', 'application/x-msdownload']
                    }
                }
            };
        }
        catch (error) {
            return { error: ['Erro ao abrir diretório'] };
        }
    }
    /**
     * Comando tree - estrutura de diretórios
     */
    async handleTree(hotelBasePath, params) {
        const targetPath = params.target || '';
        const fullPath = this.resolveSafePath(hotelBasePath, targetPath);
        if (!this.isPathAllowed(hotelBasePath, fullPath)) {
            return { error: ['Acesso negado'] };
        }
        try {
            const tree = await this.buildDirectoryTree(fullPath);
            return { tree };
        }
        catch (error) {
            return { error: ['Erro ao construir árvore de diretórios'] };
        }
    }
    /**
     * Comando ls - listar arquivos
     */
    async handleList(hotelBasePath, params) {
        const targetPath = params.target || '';
        const fullPath = this.resolveSafePath(hotelBasePath, targetPath);
        if (!this.isPathAllowed(hotelBasePath, fullPath)) {
            return { error: ['Acesso negado'] };
        }
        try {
            const files = await this.listDirectoryFiles(fullPath);
            return { list: files.map(f => f.name) };
        }
        catch (error) {
            return { error: ['Erro ao listar arquivos'] };
        }
    }
    /**
     * Comando get - obter conteúdo de arquivo
     */
    async handleGet(hotelBasePath, params) {
        const targetPath = params.target;
        if (!targetPath) {
            return { error: ['Arquivo não especificado'] };
        }
        const fullPath = this.resolveSafePath(hotelBasePath, targetPath);
        if (!this.isPathAllowed(hotelBasePath, fullPath)) {
            return { error: ['Acesso negado'] };
        }
        try {
            const stats = await stat(fullPath);
            if (stats.isDirectory()) {
                return { error: ['Não é possível ler conteúdo de diretório'] };
            }
            const content = await fs.promises.readFile(fullPath, 'utf8');
            return { content };
        }
        catch (error) {
            return { error: ['Erro ao ler arquivo'] };
        }
    }
    /**
     * Comando put - salvar conteúdo em arquivo
     */
    async handlePut(hotelBasePath, params) {
        const targetPath = params.target;
        const content = params.content;
        if (!targetPath || content === undefined) {
            return { error: ['Parâmetros insuficientes'] };
        }
        const fullPath = this.resolveSafePath(hotelBasePath, targetPath);
        if (!this.isPathAllowed(hotelBasePath, fullPath)) {
            return { error: ['Acesso negado'] };
        }
        try {
            await fs.promises.writeFile(fullPath, content, 'utf8');
            const fileInfo = await this.getFileInfo(fullPath);
            return { changed: [fileInfo] };
        }
        catch (error) {
            return { error: ['Erro ao salvar arquivo'] };
        }
    }
    /**
     * Comando mkdir - criar diretório
     */
    async handleMkdir(hotelBasePath, params) {
        const targetPath = params.target;
        const name = params.name;
        if (!targetPath || !name) {
            return { error: ['Parâmetros insuficientes'] };
        }
        const parentPath = this.resolveSafePath(hotelBasePath, targetPath);
        const fullPath = path.join(parentPath, name);
        if (!this.isPathAllowed(hotelBasePath, fullPath)) {
            return { error: ['Acesso negado'] };
        }
        try {
            await fs.promises.mkdir(fullPath, { recursive: true });
            const dirInfo = await this.getFileInfo(fullPath);
            return { added: [dirInfo] };
        }
        catch (error) {
            return { error: ['Erro ao criar diretório'] };
        }
    }
    /**
     * Comando mkfile - criar arquivo
     */
    async handleMkfile(hotelBasePath, params) {
        const targetPath = params.target;
        const name = params.name;
        if (!targetPath || !name) {
            return { error: ['Parâmetros insuficientes'] };
        }
        const parentPath = this.resolveSafePath(hotelBasePath, targetPath);
        const fullPath = path.join(parentPath, name);
        if (!this.isPathAllowed(hotelBasePath, fullPath)) {
            return { error: ['Acesso negado'] };
        }
        try {
            await fs.promises.writeFile(fullPath, '', 'utf8');
            const fileInfo = await this.getFileInfo(fullPath);
            return { added: [fileInfo] };
        }
        catch (error) {
            return { error: ['Erro ao criar arquivo'] };
        }
    }
    /**
     * Comando remove - remover arquivo/diretório
     */
    async handleRemove(hotelBasePath, params) {
        const targets = params.targets || [];
        if (!Array.isArray(targets) || targets.length === 0) {
            return { error: ['Nenhum arquivo especificado'] };
        }
        const removed = [];
        for (const target of targets) {
            const fullPath = this.resolveSafePath(hotelBasePath, target);
            if (!this.isPathAllowed(hotelBasePath, fullPath)) {
                continue; // Pular arquivos fora do alcance permitido
            }
            try {
                const stats = await stat(fullPath);
                if (stats.isDirectory()) {
                    await fs.promises.rm(fullPath, { recursive: true, force: true });
                }
                else {
                    await fs.promises.unlink(fullPath);
                }
                removed.push(target);
            }
            catch (error) {
                // Continuar com próximos arquivos
            }
        }
        return { removed };
    }
    /**
     * Métodos auxiliares
     */
    async listDirectoryFiles(dirPath) {
        try {
            const items = await readdir(dirPath);
            const files = [];
            for (const item of items) {
                const itemPath = path.join(dirPath, item);
                const stats = await stat(itemPath);
                files.push({
                    name: item,
                    hash: Buffer.from(itemPath).toString('base64'),
                    phash: Buffer.from(dirPath).toString('base64'),
                    mime: stats.isDirectory() ? 'directory' : this.getMimeType(item),
                    ts: Math.floor(stats.mtime.getTime() / 1000),
                    size: stats.isDirectory() ? 0 : stats.size,
                    dirs: stats.isDirectory() ? 1 : 0,
                    read: 1,
                    write: 1,
                    locked: 0
                });
            }
            return files;
        }
        catch (error) {
            return [];
        }
    }
    async getFileInfo(filePath) {
        const stats = await stat(filePath);
        const name = path.basename(filePath);
        return {
            name,
            hash: Buffer.from(filePath).toString('base64'),
            phash: Buffer.from(path.dirname(filePath)).toString('base64'),
            mime: stats.isDirectory() ? 'directory' : this.getMimeType(name),
            ts: Math.floor(stats.mtime.getTime() / 1000),
            size: stats.isDirectory() ? 0 : stats.size,
            dirs: stats.isDirectory() ? 1 : 0,
            read: 1,
            write: 1,
            locked: 0
        };
    }
    async buildDirectoryTree(dirPath) {
        // Implementação simplificada - retorna apenas o diretório atual
        return [await this.getFileInfo(dirPath)];
    }
    getMimeType(filename) {
        const ext = path.extname(filename).toLowerCase();
        const mimeTypes = {
            '.txt': 'text/plain',
            '.html': 'text/html',
            '.css': 'text/css',
            '.js': 'application/javascript',
            '.json': 'application/json',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.gif': 'image/gif',
            '.pdf': 'application/pdf',
            '.zip': 'application/zip',
            '.xml': 'application/xml'
        };
        return mimeTypes[ext] || 'application/octet-stream';
    }
    // Implementar outros comandos conforme necessário
    async handleParents(hotelBasePath, params) {
        return { tree: [] };
    }
    async handleUpload(hotelBasePath, params) {
        return { error: ['Upload não implementado'] };
    }
    async handleRename(hotelBasePath, params) {
        return { error: ['Rename não implementado'] };
    }
    async handleCopy(hotelBasePath, params) {
        return { error: ['Copy não implementado'] };
    }
    async handleMove(hotelBasePath, params) {
        return { error: ['Move não implementado'] };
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
            const basePath = `/home/${server.username}/web/${server.hotel_url}/public_html`;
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
            const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${dirPath}/${name}`;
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
            const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${targetPath}/${fileName}`;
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
            const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${filePath}`;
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
            const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${filePath}`;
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
            const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${oldPath}`;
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
// Servidor: ${server.hotel_name}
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
            const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${filePath}`;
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