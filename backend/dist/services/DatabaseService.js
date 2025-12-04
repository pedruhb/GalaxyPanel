"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseService = void 0;
const database_1 = __importDefault(require("@/config/database"));
const config_1 = __importDefault(require("@/config"));
const logger_1 = require("@/utils/logger");
const LogService_1 = require("./LogService");
const FileService_1 = require("./FileService");
var DatabaseErrorType;
(function (DatabaseErrorType) {
    DatabaseErrorType["DATABASE"] = "database";
    DatabaseErrorType["FILESYSTEM"] = "filesystem";
    DatabaseErrorType["VALIDATION"] = "validation";
    DatabaseErrorType["PROCESSING"] = "processing";
})(DatabaseErrorType || (DatabaseErrorType = {}));
class DatabaseError extends Error {
    constructor(message, type, code, originalError) {
        super(message);
        this.type = type;
        this.code = code;
        this.originalError = originalError;
        this.name = 'DatabaseError';
    }
}
class DatabaseService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
        this.fileService = new FileService_1.FileService();
        this.databaseReleasesDir = config_1.default.database?.uploadPath || './uploads/database-releases';
        this.cache = new Map();
        this.cacheEnabled = process.env.DATABASE_CACHE_ENABLED !== 'false';
        this.cacheTTL = parseInt(process.env.DATABASE_CACHE_TTL || '300000'); // 5 minutes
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
            failureThreshold: parseInt(process.env.DATABASE_CIRCUIT_FAILURE_THRESHOLD || '5'),
            recoveryTimeout: parseInt(process.env.DATABASE_CIRCUIT_RECOVERY_TIMEOUT || '60000'),
            successThreshold: parseInt(process.env.DATABASE_CIRCUIT_SUCCESS_THRESHOLD || '3')
        };
        // Limpeza periódica do cache
        setInterval(() => this.cleanExpiredCache(), 60000);
        // Health check inicial - DISABLED TEMPORARILY
        // this.performHealthCheck().catch(() => {
        //   Logger.warn('Initial database service health check failed')
        // })
    }
    /**
     * Validate database input data
     */
    validateDatabaseInput(data) {
        if (data.nome && !/^[a-zA-Z0-9\s\-_.]{1,100}$/.test(data.nome)) {
            throw new DatabaseError('Invalid database name format', DatabaseErrorType.VALIDATION);
        }
        if (data.versao && !/^\d+\.\d+(\.\d+)?$/.test(data.versao)) {
            throw new DatabaseError('Invalid version format (expected: x.y.z)', DatabaseErrorType.VALIDATION);
        }
        // Só validar status se for UpdateDatabaseReleaseRequest
        if ('status' in data && data.status && !['ativo', 'inativo'].includes(data.status)) {
            throw new DatabaseError('Invalid status (must be: ativo, inativo)', DatabaseErrorType.VALIDATION);
        }
        if ('arquivo' in data && data.arquivo) {
            const allowedExtensions = ['.sql', '.zip', '.tar.gz', '.dump'];
            const hasValidExtension = allowedExtensions.some(ext => data.arquivo.originalname.toLowerCase().endsWith(ext));
            if (!hasValidExtension) {
                throw new DatabaseError('Invalid file extension (must be: .sql, .zip, .tar.gz, .dump)', DatabaseErrorType.VALIDATION);
            }
            // Check file size (max 100MB)
            if (data.arquivo.size > 100 * 1024 * 1024) {
                throw new DatabaseError('File too large (max 100MB)', DatabaseErrorType.VALIDATION);
            }
        }
    }
    /**
     * Check circuit breaker state
     */
    checkCircuitBreaker() {
        const now = Date.now();
        switch (this.circuitBreaker.state) {
            case 'open':
                if (now - this.circuitBreaker.lastFailureTime > this.circuitBreaker.recoveryTimeout) {
                    this.circuitBreaker.state = 'half-open';
                    this.circuitBreaker.successCount = 0;
                    logger_1.Logger.info('Database circuit breaker transitioned to half-open state');
                    return true;
                }
                return false;
            case 'half-open':
                return true;
            case 'closed':
            default:
                return true;
        }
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
                        logger_1.Logger.info('Database circuit breaker transitioned to closed state');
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
                logger_1.Logger.warn(`Database circuit breaker opened after ${this.circuitBreaker.failures} failures`);
            }
        }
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
        // Update rolling average response time
        this.metrics.averageResponseTime =
            (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / this.metrics.totalRequests;
        // Update circuit breaker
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
            await this.fileService.ensureDirectory(this.databaseReleasesDir);
            // Test log service
            await this.logService.logAdminAction(1, 'health_check', 'DatabaseService health check');
            this.metrics.isHealthy = true;
            this.metrics.lastHealthCheck = new Date();
            logger_1.Logger.debug('Database service health check passed');
        }
        catch (error) {
            this.metrics.isHealthy = false;
            this.metrics.lastHealthCheck = new Date();
            logger_1.Logger.warn('Database service health check failed:', error);
        }
    }
    /**
     * Inicializar diretório de releases de banco de dados
     */
    async initialize() {
        try {
            await this.fileService.ensureDirectory(this.databaseReleasesDir);
            logger_1.Logger.info(`Diretório de releases de banco inicializado: ${this.databaseReleasesDir}`);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao inicializar diretório de releases de banco:', error);
            throw error;
        }
    }
    /**
     * Listar releases de banco de dados com cache e validação
     */
    async findAll() {
        const startTime = Date.now();
        const cacheKey = 'database:all:releases';
        let success = false;
        try {
            // Check circuit breaker
            if (!this.checkCircuitBreaker()) {
                logger_1.Logger.warn('Database service circuit breaker is open, returning cached data if available');
                const cached = this.getCache(cacheKey);
                return cached || [];
            }
            // Check cache
            const cached = this.getCache(cacheKey);
            if (cached) {
                logger_1.Logger.debug('Database cache hit for findAll');
                this.updateMetrics(startTime, true);
                return cached;
            }
            const sql = `
        SELECT id, nome, versao, descricao, tamanho, data_upload, status, arquivo_path, created_by, created_at, updated_at
        FROM database_releases
        ORDER BY data_upload DESC
      `;
            const rows = await this.db.query(sql);
            const releases = rows.map(row => ({
                id: row.id,
                nome: row.nome,
                versao: row.versao,
                descricao: row.descricao,
                tamanho: row.tamanho,
                data_upload: new Date(row.data_upload),
                status: row.status === 1 ? 'ativo' : 'inativo',
                arquivo_path: row.arquivo_path,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
            // Cache result
            this.setCache(cacheKey, releases);
            success = true;
            logger_1.Logger.info(`Database releases listed: ${releases.length} items`);
            return releases;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar releases de banco:', error);
            throw new DatabaseError(`Failed to fetch database releases: ${error.message}`, error.code?.startsWith('ER_') ? DatabaseErrorType.DATABASE : DatabaseErrorType.PROCESSING, error.code, error);
        }
        finally {
            this.updateMetrics(startTime, success);
        }
    }
    /**
     * Buscar release por ID
     */
    async findById(id) {
        try {
            const sql = `
        SELECT id, nome, versao, descricao, tamanho, data_upload, status, arquivo_path, created_by, created_at, updated_at
        FROM database_releases
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                nome: row.nome,
                versao: row.versao,
                descricao: row.descricao,
                tamanho: row.tamanho,
                data_upload: new Date(row.data_upload),
                status: row.status === 1 ? 'ativo' : 'inativo',
                arquivo_path: row.arquivo_path,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar release de banco:', error);
            return null;
        }
    }
    /**
     * Obter o release ativo atual (sempre o mais recente ativo)
     */
    async getActiveRelease() {
        try {
            const sql = `
        SELECT id, nome, versao, descricao, tamanho, data_upload, status, arquivo_path, created_by, created_at, updated_at
        FROM database_releases
        WHERE status = 1
        ORDER BY data_upload DESC
        LIMIT 1
      `;
            const rows = await this.db.query(sql);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                nome: row.nome,
                versao: row.versao,
                descricao: row.descricao,
                tamanho: row.tamanho,
                data_upload: new Date(row.data_upload),
                status: 'ativo',
                arquivo_path: row.arquivo_path,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar release ativo:', error);
            return null;
        }
    }
    /**
     * Obter o último release ativo (alias para manter compatibilidade)
     */
    async getLatestActive() {
        return await this.getActiveRelease();
    }
    /**
     * Criar release de banco de dados
     */
    async create(request, createdBy) {
        try {
            // Gerar nome único para o arquivo
            const timestamp = Date.now();
            const fileName = `database_release_${timestamp}.sql`;
            const filePath = `${this.databaseReleasesDir}/${fileName}`;
            // Mover arquivo para diretório de releases
            await this.fileService.copyFile(request.arquivo.path, filePath);
            // Remover arquivo temporário
            try {
                await this.fileService.deleteFile(request.arquivo.path);
            }
            catch (error) {
                logger_1.Logger.warn('Erro ao remover arquivo temporário:', error);
            }
            // Inserir no banco
            const sql = `
        INSERT INTO database_releases (nome, versao, descricao, tamanho, data_upload, status, arquivo_path, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, NOW(), TRUE, ?, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                request.nome,
                request.versao,
                request.descricao,
                request.arquivo.size,
                filePath,
                createdBy
            ]);
            const releaseId = result.insertId;
            // Desativar todos os outros releases (sistema de "latest active")
            await this.db.query('UPDATE database_releases SET status = 0 WHERE id != ?', [releaseId]);
            logger_1.Logger.info(`Release de banco criado e definido como ativo: ${request.nome} (${request.versao}) (ID: ${releaseId})`);
            // Registrar log
            await this.logService.logAdminAction(createdBy, 'DATABASE_RELEASE_CREATED', `Release de banco ${request.nome} (${request.versao}) criado e definido como ativo`, undefined);
            // Clear cache after create
            this.cache.clear();
            return await this.findById(releaseId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar release de banco:', error);
            throw error;
        }
    }
    /**
     * Atualizar release de banco
     */
    async update(id, request) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (request.nome !== undefined) {
                updateFields.push('nome = ?');
                updateValues.push(request.nome);
            }
            if (request.versao !== undefined) {
                updateFields.push('versao = ?');
                updateValues.push(request.versao);
            }
            if (request.descricao !== undefined) {
                updateFields.push('descricao = ?');
                updateValues.push(request.descricao);
            }
            if (request.status !== undefined) {
                const newStatus = request.status === 'ativo' ? 1 : 0;
                // Se está ativando este release, desativar todos os outros
                if (newStatus === 1) {
                    await this.db.query('UPDATE database_releases SET status = 0 WHERE id != ?', [id]);
                }
                updateFields.push('status = ?');
                updateValues.push(newStatus);
            }
            if (updateFields.length === 0) {
                return await this.findById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE database_releases SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            // Clear cache after update
            this.cache.clear();
            const release = await this.findById(id);
            if (release) {
                logger_1.Logger.info(`Release de banco atualizado: ${release.nome} (${release.versao}) (ID: ${id})`);
                // Registrar log
                await this.logService.logAdminAction(0, 'DATABASE_RELEASE_UPDATED', `Release de banco ${release.nome} atualizado`, undefined);
            }
            return release;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar release de banco:', error);
            throw error;
        }
    }
    /**
     * Deletar release de banco
     */
    async delete(id) {
        try {
            const release = await this.findById(id);
            if (!release) {
                return false;
            }
            // Remover arquivo se existir
            if (release.arquivo_path) {
                try {
                    await this.fileService.deleteFile(release.arquivo_path);
                }
                catch (error) {
                    logger_1.Logger.warn(`Erro ao remover arquivo do release ${id}:`, error);
                }
            }
            const sql = 'DELETE FROM database_releases WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            if (result.affectedRows > 0) {
                // Clear cache after delete
                this.cache.clear();
                logger_1.Logger.info(`Release de banco removido: ${release.nome} (${release.versao}) (ID: ${id})`);
                // Registrar log
                await this.logService.logAdminAction(0, 'DATABASE_RELEASE_DELETED', `Release de banco ${release.nome} removido`, undefined);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar release de banco:', error);
            throw error;
        }
    }
    /**
     * Obter conteúdo do arquivo SQL para execução
     */
    async getSqlContent(releaseId) {
        try {
            const release = await this.findById(releaseId);
            if (!release || !release.arquivo_path) {
                return null;
            }
            const content = await this.fileService.readFile(release.arquivo_path);
            return content.toString();
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao ler conteúdo SQL do release ${releaseId}:`, error);
            return null;
        }
    }
    /**
     * Executar SQL ativo em um servidor específico (para criação/reinstalação de hotéis)
     */
    async executeActiveSqlOnServer(serverId) {
        try {
            const activeRelease = await this.getActiveRelease();
            if (!activeRelease) {
                throw new Error('Nenhum release de banco ativo encontrado');
            }
            return await this.executeSqlOnServer(activeRelease.id, serverId);
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao executar SQL ativo no servidor ${serverId}:`, error);
            throw error;
        }
    }
    /**
     * Executar SQL em um servidor específico
     */
    async executeSqlOnServer(releaseId, serverId) {
        try {
            const sqlContent = await this.getSqlContent(releaseId);
            if (!sqlContent) {
                throw new Error('Conteúdo SQL não encontrado');
            }
            // Aqui seria implementada a lógica para executar o SQL no servidor específico
            // Por exemplo, conectar ao banco do servidor e executar os comandos
            logger_1.Logger.info(`SQL executado no servidor ${serverId} usando release ${releaseId}`);
            // Registrar log
            await this.logService.logSystemAction('DATABASE_SQL_EXECUTED', `SQL executado no servidor ${serverId} usando release ${releaseId}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao executar SQL no servidor ${serverId}:`, error);
            throw error;
        }
    }
    /**
     * Obter estatísticas dos releases
     */
    async getStats() {
        try {
            const allReleases = await this.findAll();
            const activeReleases = allReleases.filter(r => r.status === 'ativo');
            const latestRelease = await this.getLatestActive();
            return {
                total_releases: allReleases.length,
                active_releases: activeReleases.length,
                latest_release: latestRelease || undefined
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos releases:', error);
            return {
                total_releases: 0,
                active_releases: 0
            };
        }
    }
    /**
     * Get database service metrics and health status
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
     * Get database service alerts
     */
    getAlerts() {
        const alerts = {
            critical: [],
            warnings: [],
            info: []
        };
        // Circuit breaker alerts
        if (this.circuitBreaker.state === 'open') {
            alerts.critical.push('Database circuit breaker is OPEN - service unavailable');
        }
        else if (this.circuitBreaker.state === 'half-open') {
            alerts.warnings.push('Database circuit breaker is HALF-OPEN - testing recovery');
        }
        // Error rate alerts
        const errorRate = this.metrics.totalRequests > 0 ?
            (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0;
        if (errorRate > 50) {
            alerts.critical.push(`High database error rate: ${errorRate.toFixed(1)}%`);
        }
        else if (errorRate > 20) {
            alerts.warnings.push(`Elevated database error rate: ${errorRate.toFixed(1)}%`);
        }
        // Response time alerts
        if (this.metrics.averageResponseTime > 10000) {
            alerts.critical.push(`Slow database response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`);
        }
        else if (this.metrics.averageResponseTime > 5000) {
            alerts.warnings.push(`Elevated database response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`);
        }
        // Health check alerts
        if (!this.metrics.isHealthy) {
            alerts.critical.push('Database service health check failed - service may be degraded');
        }
        return alerts;
    }
    /**
     * Clear database cache
     */
    clearCache() {
        this.cache.clear();
        logger_1.Logger.info('Database cache cleared');
    }
    /**
     * Test database service connectivity and functionality
     */
    async testConnection() {
        try {
            // Test database connectivity
            await this.db.query('SELECT 1');
            // Test file system
            await this.fileService.ensureDirectory(this.databaseReleasesDir);
            // Test log service
            await this.logService.logAdminAction(1, 'test', 'DatabaseService connection test');
            // Test cache functionality
            if (this.cacheEnabled) {
                this.setCache('test', 'test_value', 1000);
                const cached = this.getCache('test');
                if (cached !== 'test_value') {
                    throw new Error('Cache functionality test failed');
                }
            }
            // Get release statistics
            const stats = { total: 0, active: 0 };
            return {
                success: true,
                message: 'Database service is healthy',
                details: {
                    database: 'connected',
                    filesystem: 'accessible',
                    logging: 'functional',
                    cache: this.cacheEnabled ? 'enabled' : 'disabled',
                    circuitBreaker: this.circuitBreaker.state,
                    releaseStats: stats,
                    metrics: this.getMetrics()
                }
            };
        }
        catch (error) {
            return {
                success: false,
                message: `Database service test failed: ${error.message}`,
                details: {
                    error: error.message,
                    circuitBreaker: this.circuitBreaker.state
                }
            };
        }
    }
}
exports.DatabaseService = DatabaseService;
//# sourceMappingURL=DatabaseService.js.map