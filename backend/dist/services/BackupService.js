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
exports.BackupService = void 0;
const database_1 = __importDefault(require("@/config/database"));
const logger_1 = require("@/utils/logger");
const FileService_1 = require("./FileService");
const HestiaCPService_1 = require("./HestiaCPService");
const ServerService_1 = require("./ServerService");
const LogService_1 = require("./LogService");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const util_1 = require("util");
const mkdir = (0, util_1.promisify)(fs.mkdir);
const stat = (0, util_1.promisify)(fs.stat);
var BackupErrorType;
(function (BackupErrorType) {
    BackupErrorType["DATABASE"] = "database";
    BackupErrorType["FILESYSTEM"] = "filesystem";
    BackupErrorType["VALIDATION"] = "validation";
    BackupErrorType["PROCESSING"] = "processing";
})(BackupErrorType || (BackupErrorType = {}));
class BackupError extends Error {
    constructor(message, type, code, originalError) {
        super(message);
        this.type = type;
        this.code = code;
        this.originalError = originalError;
        this.name = 'BackupError';
    }
}
class BackupService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.fileService = new FileService_1.FileService();
        this.hestiaService = new HestiaCPService_1.HestiaCPService();
        this.serverService = new ServerService_1.ServerService();
        this.logService = new LogService_1.LogService();
        this.backupDir = process.env.BACKUP_DIR || './backups';
        this.cache = new Map();
        this.cacheEnabled = process.env.BACKUP_CACHE_ENABLED !== 'false';
        this.cacheTTL = parseInt(process.env.BACKUP_CACHE_TTL || '600000'); // 10 minutes
        this.metrics = {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            averageResponseTime: 0,
            lastHealthCheck: null,
            isHealthy: false
        };
        this.circuitBreaker = {
            state: 'closed',
            failures: 0,
            lastFailureTime: 0,
            successCount: 0,
            failureThreshold: parseInt(process.env.BACKUP_CIRCUIT_FAILURE_THRESHOLD || '3'),
            recoveryTimeout: parseInt(process.env.BACKUP_CIRCUIT_RECOVERY_TIMEOUT || '30000'),
            successThreshold: parseInt(process.env.BACKUP_CIRCUIT_SUCCESS_THRESHOLD || '2')
        };
        setInterval(() => this.cleanExpiredCache(), 60000);
        // Health check inicial - DISABLED TEMPORARILY
        // this.performHealthCheck().catch(() => {
        //   Logger.warn('Initial backup service health check failed')
        // })
    }
    /**
     * Clean expired cache entries
     */
    cleanExpiredCache() {
        const now = Date.now();
        for (const [key, entry] of this.cache.entries()) {
            if (now > entry.timestamp + entry.ttl) {
                this.cache.delete(key);
            }
        }
    }
    /**
     * Get cached data if valid
     */
    getCache(key) {
        if (!this.cacheEnabled)
            return null;
        const entry = this.cache.get(key);
        if (!entry)
            return null;
        if (Date.now() > entry.timestamp + entry.ttl) {
            this.cache.delete(key);
            return null;
        }
        return entry.data;
    }
    /**
     * Set cache data
     */
    setCache(key, data, ttl) {
        if (!this.cacheEnabled)
            return;
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
            ttl: ttl || this.cacheTTL
        });
    }
    /**
     * Update circuit breaker state
     */
    updateCircuitBreaker(success) {
        if (success) {
            switch (this.circuitBreaker.state) {
                case 'half-open':
                    this.circuitBreaker.successCount++;
                    if (this.circuitBreaker.successCount >= this.circuitBreaker.successThreshold) {
                        this.circuitBreaker.state = 'closed';
                        this.circuitBreaker.failures = 0;
                        logger_1.Logger.info('Backup circuit breaker transitioned to closed state');
                    }
                    break;
                case 'closed':
                    this.circuitBreaker.failures = Math.max(0, this.circuitBreaker.failures - 1);
                    break;
            }
        }
        else {
            this.circuitBreaker.failures++;
            this.circuitBreaker.lastFailureTime = Date.now();
            if (this.circuitBreaker.failures >= this.circuitBreaker.failureThreshold) {
                this.circuitBreaker.state = 'open';
                logger_1.Logger.warn(`Backup circuit breaker opened after ${this.circuitBreaker.failures} failures`);
            }
        }
    }
    /**
     * Update metrics
     */
    updateMetrics(startTime, success) {
        const responseTime = Date.now() - startTime;
        this.metrics.totalRequests++;
        if (success) {
            this.metrics.successfulRequests++;
        }
        else {
            this.metrics.failedRequests++;
        }
        this.metrics.averageResponseTime =
            (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / this.metrics.totalRequests;
        this.updateCircuitBreaker(success);
    }
    /**
     * Perform comprehensive health check
     */
    async performHealthCheck() {
        try {
            // Test database connectivity
            await this.db.query('SELECT 1');
            // Test file system access
            await this.fileService.ensureDirectory(this.backupDir);
            // Test log service
            await this.logService.logAction(1, 'health_check', 'BackupService health check', 'system');
            this.metrics.isHealthy = true;
            this.metrics.lastHealthCheck = new Date();
            logger_1.Logger.debug('Backup service health check passed');
        }
        catch (error) {
            this.metrics.isHealthy = false;
            this.metrics.lastHealthCheck = new Date();
            logger_1.Logger.warn('Backup service health check failed:', error);
        }
    }
    /**
     * Inicializar diretório de backups
     */
    async initialize() {
        try {
            await mkdir(this.backupDir, { recursive: true });
            logger_1.Logger.info(`Diretório de backups inicializado: ${this.backupDir}`);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao inicializar diretório de backups:', error);
            throw error;
        }
    }
    /**
     * Criar backup
     */
    async createBackup(request) {
        try {
            // Verificar se o servidor existe
            const server = await this.serverService.findById(request.server_id);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            logger_1.Logger.info(`Iniciando backup via HestiaCP para servidor ${request.server_id} (usuário: ${server.usuario})`);
            // Criar backup usando API do HestiaCP
            const backupSuccess = await this.hestiaService.backupAccount(server.usuario);
            if (!backupSuccess) {
                throw new Error('Falha ao criar backup via HestiaCP');
            }
            // Aguardar um pouco para o backup ser processado
            await new Promise(resolve => setTimeout(resolve, 2000));
            // Obter lista atualizada de backups do HestiaCP
            const hestiaBackups = await this.hestiaService.listBackups(server.usuario);
            // Encontrar o backup mais recente (deve ser o que acabamos de criar)
            let latestBackupName = null;
            let latestBackupDate = null;
            for (const [backupName, backupData] of Object.entries(hestiaBackups)) {
                const backupDate = new Date(backupData.DATE || 0);
                if (!latestBackupDate || backupDate > latestBackupDate) {
                    latestBackupDate = backupDate;
                    latestBackupName = backupName;
                }
            }
            if (!latestBackupName) {
                throw new Error('Backup criado mas não encontrado na lista do HestiaCP');
            }
            // Registrar no banco local
            const sql = `
        INSERT INTO backups (server_id, type, filename, size, status, description, created_by, created_at, completed_at)
        VALUES (?, ?, ?, ?, 'completed', ?, ?, NOW(), NOW())
      `;
            const backupData = hestiaBackups[latestBackupName];
            const size = backupData.SIZE ? parseInt(backupData.SIZE) * 1024 * 1024 : 0;
            const result = await this.db.query(sql, [
                request.server_id,
                request.type,
                latestBackupName,
                size,
                request.description || `Backup criado via HestiaCP - ${new Date().toLocaleString('pt-BR')}`,
                request.admin_id || null
            ]);
            const backupId = result.insertId;
            logger_1.Logger.info(`Backup criado com sucesso via HestiaCP: ${latestBackupName} (ID: ${backupId})`);
            // Registrar log
            await this.logService.logAdminAction(request.admin_id || 0, 'BACKUP_CREATED', `Backup criado via HestiaCP: ${latestBackupName}`, request.server_id);
            // Retornar informações do backup
            return {
                id: backupId,
                server_id: request.server_id,
                type: request.type,
                filename: latestBackupName,
                size: size,
                status: 'completed',
                description: request.description,
                created_by: request.admin_id || 0,
                created_at: new Date(),
                completed_at: new Date()
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar backup:', error);
            throw error;
        }
    }
    // Métodos de backup manual removidos - agora usamos apenas API do HestiaCP
    /**
     * Restaurar backup usando API do HestiaCP
     */
    async restoreBackup(request) {
        try {
            // Buscar informações do backup
            const backup = await this.findById(request.backup_id);
            if (!backup) {
                throw new Error('Backup não encontrado');
            }
            // Buscar servidor
            const server = await this.serverService.findById(backup.server_id);
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            // Obter lista de backups disponíveis do HestiaCP
            const backups = await this.hestiaService.listBackups(server.usuario);
            // O backupName deve ser passado no request ou extraído do filename
            // Por enquanto, vamos usar o nome do arquivo sem extensão
            const backupName = backup.filename.replace(/\.(tar|tar\.gz)$/, '');
            // Verificar se o backup existe na lista do HestiaCP
            if (!backups[backupName]) {
                throw new Error(`Backup ${backupName} não encontrado no HestiaCP`);
            }
            // Registrar início da restauração
            await this.logService.logAdminAction(request.admin_id, 'RESTORE_STARTED', `Iniciando restauração do backup ${backup.id} via HestiaCP`, backup.server_id);
            // Restaurar backup via API do HestiaCP
            const result = await this.hestiaService.restoreAccount(server.usuario, backupName);
            if (!result.success) {
                throw new Error('Falha ao restaurar backup via HestiaCP');
            }
            // Registrar sucesso
            await this.logService.logAdminAction(request.admin_id, 'RESTORE_COMPLETED', `Restauração do backup ${backup.id} concluída via HestiaCP`, backup.server_id);
            logger_1.Logger.info(`Restauração do backup ${request.backup_id} concluída via HestiaCP`);
        }
        catch (error) {
            logger_1.Logger.error('Erro na restauração:', error);
            // Registrar falha
            await this.logService.logAdminAction(request.admin_id, 'RESTORE_FAILED', `Falha na restauração: ${error.message}`, undefined);
            throw error;
        }
    }
    /**
     * Listar backups - obtém da API do HestiaCP e sincroniza com banco local
     */
    async findAll(serverId, limit = 50, offset = 0) {
        try {
            // Se serverId foi fornecido, buscar backups do HestiaCP
            if (serverId) {
                const server = await this.serverService.findById(serverId);
                if (server) {
                    const hestiaBackups = await this.hestiaService.listBackups(server.usuario);
                    // Converter backups do HestiaCP para formato BackupInfo
                    const backups = [];
                    let index = 0;
                    for (const [backupName, backupData] of Object.entries(hestiaBackups)) {
                        if (index >= offset && backups.length < limit) {
                            backups.push({
                                id: index + 1, // ID temporário
                                server_id: serverId,
                                type: 'full', // HestiaCP faz backup completo
                                filename: backupName,
                                size: backupData.SIZE ? parseInt(backupData.SIZE) * 1024 * 1024 : 0, // Converter MB para bytes
                                status: 'completed',
                                description: `Backup do HestiaCP - ${backupData.DATE || ''}`,
                                created_by: 0,
                                created_at: new Date(backupData.DATE || new Date()),
                                completed_at: new Date(backupData.DATE || new Date())
                            });
                        }
                        index++;
                    }
                    return backups;
                }
            }
            // Caso contrário, buscar do banco local
            let sql = `
        SELECT id, server_id, type, filename, size, status, description, created_by, created_at, completed_at, error_message
        FROM backups
        WHERE 1=1
      `;
            const params = [];
            if (serverId) {
                sql += ' AND server_id = ?';
                params.push(serverId);
            }
            sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
            params.push(limit, offset);
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                server_id: row.server_id,
                type: row.type,
                filename: row.filename,
                size: row.size || 0,
                status: row.status,
                description: row.description,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                completed_at: row.completed_at ? new Date(row.completed_at) : undefined,
                error_message: row.error_message
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar backups:', error);
            return [];
        }
    }
    /**
     * Buscar backup por ID
     */
    async findById(id) {
        try {
            const sql = `
        SELECT id, server_id, type, filename, size, status, description, created_by, created_at, completed_at, error_message
        FROM backups
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                server_id: row.server_id,
                type: row.type,
                filename: row.filename,
                size: row.size || 0,
                status: row.status,
                description: row.description,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                completed_at: row.completed_at ? new Date(row.completed_at) : undefined,
                error_message: row.error_message
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar backup:', error);
            return null;
        }
    }
    /**
     * Atualizar status do backup
     */
    async updateBackupStatus(id, status, size, errorMessage) {
        try {
            const sql = `
        UPDATE backups
        SET status = ?, size = ?, completed_at = ?, error_message = ?
        WHERE id = ?
      `;
            await this.db.query(sql, [
                status,
                size || null,
                status === 'completed' || status === 'failed' ? new Date() : null,
                errorMessage || null,
                id
            ]);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar status do backup:', error);
        }
    }
    /**
     * Deletar backup
     */
    async deleteBackup(id) {
        try {
            // Buscar informações do backup
            const backup = await this.findById(id);
            if (!backup) {
                return false;
            }
            // Deletar arquivo físico
            const filePath = path.join(this.backupDir, backup.filename);
            try {
                await this.fileService.deleteFile(filePath);
            }
            catch (error) {
                logger_1.Logger.warn(`Não foi possível deletar arquivo físico do backup ${id}:`, error);
            }
            // Deletar registro do banco
            const sql = 'DELETE FROM backups WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            return result.affectedRows > 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar backup:', error);
            return false;
        }
    }
    /**
     * Limpar backups antigos
     */
    async cleanOldBackups(daysToKeep = 30) {
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
            // Buscar backups antigos
            const sql = 'SELECT id, filename FROM backups WHERE created_at < ? AND status = "completed"';
            const oldBackups = await this.db.query(sql, [cutoffDate]);
            let deletedCount = 0;
            for (const backup of oldBackups) {
                if (await this.deleteBackup(backup.id)) {
                    deletedCount++;
                }
            }
            logger_1.Logger.info(`${deletedCount} backups antigos removidos`);
            return deletedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar backups antigos:', error);
            throw error;
        }
    }
    /**
     * Obter estatísticas de backups
     */
    async getBackupStats() {
        try {
            const [totalResult] = await this.db.query('SELECT COUNT(*) as count FROM backups');
            const [sizeResult] = await this.db.query('SELECT SUM(size) as total_size FROM backups WHERE status = "completed"');
            const statusResult = await this.db.query('SELECT status, COUNT(*) as count FROM backups GROUP BY status');
            const typeResult = await this.db.query('SELECT type, COUNT(*) as count FROM backups GROUP BY type');
            const backupsByStatus = {};
            statusResult.forEach((row) => {
                backupsByStatus[row.status] = row.count;
            });
            const backupsByType = {};
            typeResult.forEach((row) => {
                backupsByType[row.type] = row.count;
            });
            const recentBackups = await this.findAll(undefined, 10, 0);
            return {
                total_backups: totalResult.count || 0,
                total_size: sizeResult.total_size || 0,
                backups_by_status: backupsByStatus,
                backups_by_type: backupsByType,
                recent_backups: recentBackups
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas de backups:', error);
            return {
                total_backups: 0,
                total_size: 0,
                backups_by_status: {},
                backups_by_type: {},
                recent_backups: []
            };
        }
    }
    /**
     * Download de backup - os backups estão no HestiaCP, não localmente
     * Retorna null pois o download deve ser feito diretamente do HestiaCP
     */
    async getBackupDownloadPath(id) {
        try {
            const backup = await this.findById(id);
            if (!backup || backup.status !== 'completed') {
                return null;
            }
            // Backups estão no HestiaCP, não localmente
            // O download deve ser feito via SSH/SCP do diretório /backup/ do HestiaCP
            // Retornar null indica que o arquivo não está disponível localmente
            return null;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter caminho de download do backup:', error);
            return null;
        }
    }
    /**
     * Get backup service metrics and health status
     */
    getMetrics() {
        return {
            totalRequests: this.metrics.totalRequests,
            successfulRequests: this.metrics.successfulRequests,
            failedRequests: this.metrics.failedRequests,
            successRate: this.metrics.totalRequests > 0 ?
                (this.metrics.successfulRequests / this.metrics.totalRequests) * 100 : 0,
            errorRate: this.metrics.totalRequests > 0 ?
                (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0,
            averageResponseTime: this.metrics.averageResponseTime,
            circuitBreaker: {
                state: this.circuitBreaker.state,
                failures: this.circuitBreaker.failures,
                failureThreshold: this.circuitBreaker.failureThreshold,
                recoveryTimeout: this.circuitBreaker.recoveryTimeout,
                timeSinceLastFailure: Date.now() - this.circuitBreaker.lastFailureTime
            },
            cache: {
                size: this.cache.size,
                enabled: this.cacheEnabled
            },
            health: {
                status: this.metrics.isHealthy,
                lastCheck: this.metrics.lastHealthCheck
            }
        };
    }
    /**
     * Get backup service alerts
     */
    getAlerts() {
        const alerts = {
            critical: [],
            warnings: [],
            info: []
        };
        if (this.circuitBreaker.state === 'open') {
            alerts.critical.push('Backup circuit breaker is OPEN - service unavailable');
        }
        else if (this.circuitBreaker.state === 'half-open') {
            alerts.warnings.push('Backup circuit breaker is HALF-OPEN - testing recovery');
        }
        const errorRate = this.metrics.totalRequests > 0 ?
            (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0;
        if (errorRate > 50) {
            alerts.critical.push(`High backup error rate: ${errorRate.toFixed(1)}%`);
        }
        else if (errorRate > 20) {
            alerts.warnings.push(`Elevated backup error rate: ${errorRate.toFixed(1)}%`);
        }
        if (this.metrics.averageResponseTime > 10000) {
            alerts.critical.push(`Slow backup response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`);
        }
        else if (this.metrics.averageResponseTime > 5000) {
            alerts.warnings.push(`Elevated backup response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`);
        }
        if (!this.metrics.isHealthy) {
            alerts.critical.push('Backup service health check failed');
        }
        return alerts;
    }
    /**
     * Clear backup cache
     */
    clearCache() {
        this.cache.clear();
        logger_1.Logger.info('Backup cache cleared');
    }
    /**
     * Test backup service connectivity
     */
    async testConnection() {
        try {
            await this.db.query('SELECT 1');
            await this.fileService.ensureDirectory(this.backupDir);
            await this.logService.logAction(1, 'test', 'BackupService connection test', 'system');
            return {
                success: true,
                message: 'Backup service is healthy',
                details: {
                    database: 'connected',
                    filesystem: 'accessible',
                    logging: 'functional',
                    circuitBreaker: this.circuitBreaker.state,
                    metrics: this.getMetrics()
                }
            };
        }
        catch (error) {
            return {
                success: false,
                message: `Backup service test failed: ${error.message}`,
                details: {
                    error: error.message,
                    circuitBreaker: this.circuitBreaker.state
                }
            };
        }
    }
}
exports.BackupService = BackupService;
//# sourceMappingURL=BackupService.js.map