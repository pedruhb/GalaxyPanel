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
Object.defineProperty(exports, "__esModule", { value: true });
exports.BadgeSecurityService = void 0;
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const logger_1 = require("../utils/logger");
const config_1 = require("../config");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class BadgeSecurityService {
    constructor() {
        this.securityConfig = {
            maxFileSize: config_1.config.badges?.maxFileSize || 1024 * 1024, // 1MB default
            allowedExtensions: config_1.config.badges?.allowedExtensions || ['gif'],
            enableVirusScan: config_1.config.badges?.enableVirusScan ?? true,
            enableImageValidation: config_1.config.badges?.enableImageValidation ?? true,
            enableDimensionCheck: config_1.config.badges?.enableDimensionCheck ?? false,
            maxWidth: config_1.config.badges?.maxWidth || 256,
            maxHeight: config_1.config.badges?.maxHeight || 256
        };
    }
    /**
     * Valida arquivo de emblema
     */
    async validateBadgeFile(filePath, originalName) {
        const result = {
            isValid: false,
            isImageFile: false,
            isSafe: false,
            hasVirus: false,
            fileSize: 0,
            errors: [],
            warnings: []
        };
        try {
            // Verificar se arquivo existe
            const stats = await fs.stat(filePath);
            result.fileSize = stats.size;
            // Verificar tamanho do arquivo
            if (result.fileSize > this.securityConfig.maxFileSize) {
                result.errors.push(`Arquivo muito grande. Tamanho máximo: ${this.formatBytes(this.securityConfig.maxFileSize)}`);
                return result;
            }
            // Verificar extensão
            const extension = path.extname(originalName).toLowerCase().slice(1);
            if (!this.securityConfig.allowedExtensions.includes(extension)) {
                result.errors.push(`Tipo de arquivo não permitido. Apenas ${this.securityConfig.allowedExtensions.join(', ')} são aceitos.`);
                return result;
            }
            result.isImageFile = true;
            // Verificar se é uma imagem válida (para tipos que não são SVG)
            if (extension !== 'svg' && this.securityConfig.enableImageValidation) {
                const imageValidation = await this.validateImageFile(filePath, extension);
                if (!imageValidation.isValid) {
                    result.errors.push(...imageValidation.errors);
                    return result;
                }
                result.imageDimensions = imageValidation.dimensions;
            }
            // Verificar dimensões se habilitado
            if (this.securityConfig.enableDimensionCheck && result.imageDimensions) {
                if (result.imageDimensions.width > this.securityConfig.maxWidth ||
                    result.imageDimensions.height > this.securityConfig.maxHeight) {
                    result.errors.push(`Imagem muito grande. Dimensões máximas: ${this.securityConfig.maxWidth}x${this.securityConfig.maxHeight}px`);
                    return result;
                }
            }
            // Verificar vírus se habilitado
            if (this.securityConfig.enableVirusScan) {
                const virusScan = await this.scanForViruses(filePath);
                result.hasVirus = virusScan.hasVirus;
                if (virusScan.hasVirus) {
                    result.errors.push(`Vírus detectado: ${virusScan.virusName || 'Desconhecido'}`);
                }
                result.warnings.push(...virusScan.warnings);
            }
            // Se chegou até aqui, arquivo é válido
            result.isValid = result.errors.length === 0;
            result.isSafe = !result.hasVirus;
            return result;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao validar arquivo de emblema:', error);
            result.errors.push('Erro interno ao validar arquivo');
            return result;
        }
    }
    /**
     * Valida se arquivo é uma imagem válida
     */
    async validateImageFile(filePath, extension) {
        try {
            // Para arquivos PNG, JPG, GIF, podemos tentar ler o cabeçalho
            const buffer = await fs.readFile(filePath);
            if (extension === 'png') {
                if (buffer.length < 24 || buffer.slice(0, 8).toString('hex') !== '89504e470d0a1a0a') {
                    return { isValid: false, errors: ['Arquivo PNG inválido'] };
                }
                // Ler dimensões PNG (bytes 16-23)
                const width = buffer.readUInt32BE(16);
                const height = buffer.readUInt32BE(20);
                return { isValid: true, dimensions: { width, height }, errors: [] };
            }
            if (extension === 'jpg' || extension === 'jpeg') {
                if (buffer.length < 2 || buffer.slice(0, 2).toString('hex') !== 'ffd8') {
                    return { isValid: false, errors: ['Arquivo JPEG inválido'] };
                }
                // Para JPEG, é mais complexo ler dimensões, vamos aceitar como válido por enquanto
                return { isValid: true, errors: [] };
            }
            if (extension === 'gif') {
                if (buffer.length < 6 || !buffer.slice(0, 6).equals(Buffer.from('GIF87a')) &&
                    !buffer.slice(0, 6).equals(Buffer.from('GIF89a'))) {
                    return { isValid: false, errors: ['Arquivo GIF inválido'] };
                }
                // Ler dimensões GIF (bytes 6-9)
                const width = buffer.readUInt16LE(6);
                const height = buffer.readUInt16LE(8);
                return { isValid: true, dimensions: { width, height }, errors: [] };
            }
            return { isValid: true, errors: [] };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao validar imagem:', error);
            return { isValid: false, errors: ['Erro ao validar imagem'] };
        }
    }
    /**
     * Escaneia arquivo em busca de vírus usando ClamAV
     */
    async scanForViruses(filePath) {
        const result = {
            hasVirus: false,
            virusName: undefined,
            warnings: []
        };
        try {
            // Tentar diferentes métodos de escaneamento ClamAV
            try {
                // Método 1: Socket ClamAV
                const socketResult = await this.scanWithClamAVSocket(filePath);
                if (socketResult.hasVirus !== null) {
                    result.hasVirus = socketResult.hasVirus;
                    result.virusName = socketResult.virusName;
                    return result;
                }
            }
            catch (error) {
                logger_1.Logger.warn('Falha no escaneamento via socket ClamAV:', error);
            }
            try {
                // Método 2: TCP ClamAV
                const tcpResult = await this.scanWithClamAVTcp(filePath);
                if (tcpResult.hasVirus !== null) {
                    result.hasVirus = tcpResult.hasVirus;
                    result.virusName = tcpResult.virusName;
                    return result;
                }
            }
            catch (error) {
                logger_1.Logger.warn('Falha no escaneamento via TCP ClamAV:', error);
            }
            // Fallback: verificar com clamscan se disponível
            try {
                const clamscanResult = await this.scanWithClamScan(filePath);
                result.hasVirus = clamscanResult.hasVirus;
                result.virusName = clamscanResult.virusName;
                return result;
            }
            catch (error) {
                logger_1.Logger.warn('Falha no escaneamento com clamscan:', error);
                result.warnings.push('Não foi possível escanear vírus - ClamAV não está disponível');
                return result;
            }
        }
        catch (error) {
            logger_1.Logger.error('Erro geral no escaneamento de vírus:', error);
            result.warnings.push('Erro ao escanear arquivo em busca de vírus');
            return result;
        }
    }
    /**
     * Escaneia usando socket ClamAV
     */
    async scanWithClamAVSocket(filePath) {
        // Implementação simplificada - em produção seria necessário conectar ao socket
        // Por enquanto, retorna null para indicar que não conseguiu escanear
        return { hasVirus: null };
    }
    /**
     * Escaneia usando TCP ClamAV
     */
    async scanWithClamAVTcp(filePath) {
        // Implementação simplificada - em produção seria necessário conectar via TCP
        // Por enquanto, retorna null para indicar que não conseguiu escanear
        return { hasVirus: null };
    }
    /**
     * Escaneia usando clamscan (linha de comando)
     */
    async scanWithClamScan(filePath) {
        try {
            const { stdout, stderr } = await execAsync(`clamscan --no-summary "${filePath}"`);
            // Verificar se encontrou vírus
            if (stdout.includes('FOUND')) {
                const virusMatch = stdout.match(/(.+)\s+FOUND/);
                return {
                    hasVirus: true,
                    virusName: virusMatch ? virusMatch[1].trim() : 'Desconhecido'
                };
            }
            return { hasVirus: false };
        }
        catch (error) {
            // Se o comando falhou, verificar stderr por vírus
            if (error.stdout && error.stdout.includes('FOUND')) {
                const virusMatch = error.stdout.match(/(.+)\s+FOUND/);
                return {
                    hasVirus: true,
                    virusName: virusMatch ? virusMatch[1].trim() : 'Desconhecido'
                };
            }
            throw new Error(`clamscan falhou: ${error.message}`);
        }
    }
    /**
     * Formatar bytes para leitura humana
     */
    formatBytes(bytes) {
        if (bytes === 0)
            return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}
exports.BadgeSecurityService = BadgeSecurityService;
//# sourceMappingURL=BadgeSecurityService.js.map