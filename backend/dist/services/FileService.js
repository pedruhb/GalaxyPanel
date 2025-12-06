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
exports.FileService = void 0;
const logger_1 = require("../utils/logger");
const fs_1 = require("fs");
const promises_1 = require("fs/promises");
const path_1 = __importDefault(require("path"));
const axios_1 = __importDefault(require("axios"));
class FileService {
    /**
     * Faz upload de arquivo para o servidor
     */
    async upload(file, destination) {
        try {
            // Garante que o diretório existe
            await (0, promises_1.mkdir)(path_1.default.dirname(destination), { recursive: true });
            // Move o arquivo
            const readStream = (0, fs_1.createReadStream)(file.path);
            const writeStream = (0, fs_1.createWriteStream)(destination);
            return new Promise((resolve, reject) => {
                readStream.pipe(writeStream)
                    .on('finish', () => {
                    // Remove arquivo temporário
                    (0, promises_1.unlink)(file.path).catch(err => logger_1.Logger.warn('Erro ao remover arquivo temporário:', err));
                    resolve(destination);
                })
                    .on('error', reject);
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro no upload de arquivo:', error);
            throw error;
        }
    }
    /**
     * Baixa arquivo de uma URL
     */
    async download(url, filename) {
        try {
            const response = await axios_1.default.get(url, {
                responseType: 'stream',
                timeout: 30000
            });
            // Garante que o diretório existe
            await (0, promises_1.mkdir)(path_1.default.dirname(filename), { recursive: true });
            const writer = (0, fs_1.createWriteStream)(filename);
            return new Promise((resolve, reject) => {
                response.data.pipe(writer);
                writer.on('finish', () => resolve(true));
                writer.on('error', reject);
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao baixar arquivo:', error);
            return false;
        }
    }
    /**
     * Remove um arquivo
     */
    async delete(filePath) {
        try {
            await (0, promises_1.unlink)(filePath);
            logger_1.Logger.info(`Arquivo removido: ${filePath}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao remover arquivo ${filePath}:`, error);
            return false;
        }
    }
    /**
     * Copia um arquivo
     */
    async copyFile(source, destination) {
        return this.copy(source, destination);
    }
    async ensureDirectory(dirPath) {
        try {
            await (0, promises_1.mkdir)(dirPath, { recursive: true });
        }
        catch (error) {
            if (error.code !== 'EEXIST') {
                throw error;
            }
        }
    }
    async deleteFile(filePath) {
        return this.delete(filePath);
    }
    async fileExists(filePath) {
        try {
            const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
            await fs.access(filePath);
            return true;
        }
        catch {
            return false;
        }
    }
    async readFile(filePath) {
        const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
        return fs.readFile(filePath, 'utf8');
    }
    async copy(source, destination) {
        try {
            // Garante que o diretório de destino existe
            await (0, promises_1.mkdir)(path_1.default.dirname(destination), { recursive: true });
            const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
            await fs.copyFile(source, destination);
            logger_1.Logger.info(`Arquivo copiado de ${source} para ${destination}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao copiar arquivo de ${source} para ${destination}:`, error);
            return false;
        }
    }
    /**
     * Verifica se um arquivo existe
     */
    async exists(filePath) {
        try {
            const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
            await fs.access(filePath);
            return true;
        }
        catch {
            return false;
        }
    }
    /**
     * Obtém informações do arquivo
     */
    async getFileInfo(filePath) {
        try {
            const stats = await Promise.resolve().then(() => __importStar(require('fs/promises'))).then(fs => fs.stat(filePath));
            return {
                size: stats.size,
                created: stats.birthtime,
                modified: stats.mtime,
                isDirectory: stats.isDirectory(),
                isFile: stats.isFile()
            };
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao obter informações do arquivo ${filePath}:`, error);
            return null;
        }
    }
    /**
     * Lista arquivos em um diretório
     */
    async listDirectory(dirPath) {
        try {
            const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
            const files = await fs.readdir(dirPath);
            return files;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao listar diretório ${dirPath}:`, error);
            return [];
        }
    }
    /**
     * Cria diretório recursivamente
     */
    async createDirectory(dirPath) {
        try {
            await (0, promises_1.mkdir)(dirPath, { recursive: true });
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao criar diretório ${dirPath}:`, error);
            return false;
        }
    }
    /**
     * Remove diretório recursivamente
     */
    async removeDirectory(dirPath) {
        try {
            const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
            await fs.rm(dirPath, { recursive: true, force: true });
            logger_1.Logger.info(`Diretório removido: ${dirPath}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao remover diretório ${dirPath}:`, error);
            return false;
        }
    }
    /**
     * Comprime arquivos em ZIP
     */
    async createZip(files, zipPath) {
        try {
            const archiver = require('archiver');
            const output = (0, fs_1.createWriteStream)(zipPath);
            const archive = archiver('zip', { zlib: { level: 9 } });
            return new Promise((resolve, reject) => {
                output.on('close', () => {
                    logger_1.Logger.info(`ZIP criado com ${archive.pointer()} bytes`);
                    resolve(true);
                });
                output.on('error', (err) => {
                    logger_1.Logger.error('Erro ao criar ZIP:', err);
                    reject(err);
                });
                archive.on('error', (err) => {
                    logger_1.Logger.error('Erro no archiver:', err);
                    reject(err);
                });
                archive.pipe(output);
                files.forEach(file => {
                    archive.file(file, { name: path_1.default.basename(file) });
                });
                archive.finalize();
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar ZIP:', error);
            return false;
        }
    }
    /**
     * Extrai arquivo ZIP
     */
    async extractZip(zipPath, destination) {
        try {
            const AdmZip = require('adm-zip');
            const zip = new AdmZip(zipPath);
            zip.extractAllTo(destination, true);
            logger_1.Logger.info(`ZIP extraído para: ${destination}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao extrair ZIP:', error);
            return false;
        }
    }
    /**
     * Calcula hash MD5 do arquivo
     */
    async getFileHash(filePath) {
        try {
            const crypto = require('crypto');
            const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
            const fileBuffer = await fs.readFile(filePath);
            const hash = crypto.createHash('md5').update(fileBuffer).digest('hex');
            return hash;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao calcular hash do arquivo ${filePath}:`, error);
            return null;
        }
    }
    /**
     * Valida tipo de arquivo
     */
    validateFileType(filename, allowedTypes) {
        const ext = path_1.default.extname(filename).toLowerCase().substring(1);
        return allowedTypes.includes(ext);
    }
    /**
     * Sanitiza nome de arquivo
     */
    sanitizeFilename(filename) {
        return filename.replace(/[^a-zA-Z0-9.-]/g, '_');
    }
}
exports.FileService = FileService;
//# sourceMappingURL=FileService.js.map