"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CMSService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = __importDefault(require("../utils/logger"));
const path_1 = __importDefault(require("path"));
const promises_1 = __importDefault(require("fs/promises"));
var CMSErrorType;
(function (CMSErrorType) {
    CMSErrorType["DATABASE"] = "database";
    CMSErrorType["FILESYSTEM"] = "filesystem";
    CMSErrorType["VALIDATION"] = "validation";
    CMSErrorType["PROCESSING"] = "processing";
})(CMSErrorType || (CMSErrorType = {}));
class CMSError extends Error {
    constructor(message, type, code, originalError) {
        super(message);
        this.type = type;
        this.code = code;
        this.originalError = originalError;
        this.name = 'CMSError';
    }
}
class CMSService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.cache = new Map();
        this.cacheEnabled = process.env.CMS_CACHE_ENABLED !== 'false';
        this.cacheTTL = parseInt(process.env.CMS_CACHE_TTL || '300000'); // 5 minutes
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
            failureThreshold: parseInt(process.env.CMS_CIRCUIT_FAILURE_THRESHOLD || '5'),
            recoveryTimeout: parseInt(process.env.CMS_CIRCUIT_RECOVERY_TIMEOUT || '60000'),
            successThreshold: parseInt(process.env.CMS_CIRCUIT_SUCCESS_THRESHOLD || '3')
        };
        // Limpeza periódica do cache
        setInterval(() => this.cleanExpiredCache(), 60000);
        // Health check inicial - DISABLED TEMPORARILY
        // this.performHealthCheck().catch(() => {
        //   Logger.warn('Initial CMS health check failed')
        // })
    }
    /**
     * Validate CMS input data
     */
    async validateAllowedPlans(planIds) {
        if (!planIds || planIds.length === 0) {
            return;
        }
        const placeholders = planIds.map(() => '?').join(',');
        const sql = `SELECT id FROM plans WHERE id IN (${placeholders})`;
        const existingPlans = await this.db.query(sql, planIds);
        if (existingPlans.length !== planIds.length) {
            const existingIds = existingPlans.map(p => p.id);
            const invalidIds = planIds.filter(id => !existingIds.includes(id));
            throw new CMSError(`Invalid plan IDs: ${invalidIds.join(', ')}`, CMSErrorType.VALIDATION);
        }
    }
    validateCMSInput(data) {
        if (data.name && !/^[a-zA-Z0-9\s\-_.]{1,100}$/.test(data.name)) {
            throw new CMSError('Invalid CMS name format', CMSErrorType.VALIDATION);
        }
        if (data.version && !/^\d+\.\d+(\.\d+)?$/.test(data.version)) {
            throw new CMSError('Invalid version format (expected: x.y.z)', CMSErrorType.VALIDATION);
        }
        // Tipo removido - CMS não tem mais campo tipo
        if (data.size && typeof data.size === 'number' && data.size <= 0) {
            throw new CMSError('Invalid size format (expected: 123 MB)', CMSErrorType.VALIDATION);
        }
        if (data.file_path) {
            const allowedExtensions = ['.zip', '.tar.gz', '.tar.bz2'];
            const hasValidExtension = allowedExtensions.some(ext => data.file_path.toLowerCase().endsWith(ext));
            if (!hasValidExtension) {
                throw new CMSError('Invalid file extension (must be: .zip, .tar.gz, .tar.bz2)', CMSErrorType.VALIDATION);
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
                    logger_1.default.info('CMS circuit breaker transitioned to half-open state');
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
                        logger_1.default.info('CMS circuit breaker transitioned to closed state');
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
                logger_1.default.warn(`CMS circuit breaker opened after ${this.circuitBreaker.failures} failures`);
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
            const cmsDir = path_1.default.join(process.cwd(), 'uploads', 'cms');
            await promises_1.default.access(cmsDir).catch(async () => {
                // Try to create directory if it doesn't exist
                await promises_1.default.mkdir(cmsDir, { recursive: true });
            });
            this.metrics.isHealthy = true;
            this.metrics.lastHealthCheck = new Date();
            logger_1.default.debug('CMS health check passed');
        }
        catch (error) {
            this.metrics.isHealthy = false;
            this.metrics.lastHealthCheck = new Date();
            logger_1.default.warn('CMS health check failed:', error);
        }
    }
    /**
     * Define uma CMS como padrão (remove padrão das outras)
     */
    async setAsDefault(id) {
        try {
            // Primeiro, remove o padrão de todas as CMS
            await this.db.query('UPDATE cms SET is_default = FALSE');
            // Define a CMS selecionada como padrão
            const sql = 'UPDATE cms SET is_default = TRUE, updated_at = NOW() WHERE id = ?';
            await this.db.query(sql, [id]);
            // Clear cache after changing default CMS
            this.cache.clear();
            logger_1.default.info(`CMS ${id} definida como padrão`, { service: 'CMSService', method: 'setAsDefault', cmsId: id });
            return true;
        }
        catch (error) {
            logger_1.default.error(`Erro ao definir CMS ${id} como padrão:`, error);
            throw error;
        }
    }
    /**
     * Busca CMS padrão
     */
    async getDefault() {
        try {
            const sql = `
        SELECT
          id,
          type,
          name,
          filename,
          version,
          size,
          is_default,
          screenshot1,
          screenshot2,
          screenshot3,
          file_path,
          config_path,
          config_content,
          run_composer_install,
          is_active,
          created_at,
          updated_at
        FROM cms
        WHERE is_default = TRUE AND is_active = 1
        LIMIT 1
      `;
            const rows = await this.db.query(sql);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                name: row.name,
                filename: row.filename,
                type: row.type,
                version: row.version || '1.0',
                size: row.size || 0,
                is_active: Boolean(row.is_active),
                screenshot1: row.screenshot1,
                screenshot2: row.screenshot2,
                screenshot3: row.screenshot3,
                file_path: row.file_path,
                config_path: row.config_path,
                config_content: row.config_content,
                is_default: Boolean(row.is_default),
                run_composer_install: Boolean(row.run_composer_install),
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.default.error('Erro ao buscar CMS padrão:', error);
            throw error;
        }
    }
    /**
     * Busca todas as CMS ativas com cache e validação
     */
    async findAll() {
        const startTime = Date.now();
        const cacheKey = 'cms:all:active';
        let success = false;
        try {
            // Check circuit breaker
            if (!this.checkCircuitBreaker()) {
                throw new CMSError('Circuit breaker is open', CMSErrorType.PROCESSING);
            }
            // Check cache
            const cached = this.getCache(cacheKey);
            if (cached) {
                logger_1.default.debug('CMS cache hit for findAll');
                this.updateMetrics(startTime, true);
                return cached;
            }
            const sql = `
        SELECT
          id,
          type,
          name,
          filename,
          version,
          size,
          description,
          is_default,
          screenshot1,
          screenshot2,
          screenshot3,
          screenshot4,
          screenshot5,
          screenshot6,
          screenshot7,
          screenshot8,
          screenshot9,
          screenshot10,
          file_path,
          config_path,
          config_content,
          run_composer_install,
          allowed_plans,
          is_active,
          created_at,
          updated_at
        FROM cms
        WHERE is_active = 1
        ORDER BY name ASC
      `;
            const rows = await this.db.query(sql);
            const cmsList = await Promise.all(rows.map(async (row) => {
                const cms = {
                    id: row.id,
                    name: row.name,
                    filename: row.filename,
                    type: row.type,
                    version: row.version || '1.0',
                    size: row.size || 0,
                    description: row.description || '',
                    is_active: Boolean(row.is_active),
                    is_default: Boolean(row.is_default),
                    screenshot1: row.screenshot1,
                    screenshot2: row.screenshot2,
                    screenshot3: row.screenshot3,
                    file_path: row.file_path,
                    config_path: row.config_path,
                    config_content: row.config_content,
                    run_composer_install: Boolean(row.run_composer_install),
                    allowed_plans: row.allowed_plans ? JSON.parse(row.allowed_plans) : [],
                    created_at: new Date(row.created_at),
                    updated_at: new Date(row.updated_at)
                };
                // Verificar se o arquivo existe
                const fileExists = await this.checkCMSFile(cms);
                cms.file_exists = fileExists;
                return cms;
            }));
            // Cache result
            this.setCache(cacheKey, cmsList);
            success = true;
            logger_1.default.info(`CMS findAll completed: ${cmsList.length} items`, {
                service: 'CMSService',
                method: 'findAll',
                count: cmsList.length,
                cacheHit: false,
                duration: Date.now() - startTime
            });
            return cmsList;
        }
        catch (error) {
            logger_1.default.error('Erro ao buscar CMS:', error);
            throw new CMSError(`Failed to fetch CMS list: ${error.message}`, error.code === 'ER_NO_SUCH_TABLE' ? CMSErrorType.DATABASE : CMSErrorType.PROCESSING, error.code, error);
        }
        finally {
            this.updateMetrics(startTime, success);
        }
    }
    /**
     * Busca CMS por ID
     */
    async findById(id) {
        try {
            const sql = `
        SELECT
          id,
          type,
          name as nome,
          filename,
          version,
          size,
          description,
          data_upload,
          status,
          is_default,
          screenshot1,
          screenshot2,
          screenshot3,
          screenshot4,
          screenshot5,
          screenshot6,
          screenshot7,
          screenshot8,
          screenshot9,
          screenshot10,
          file_path,
          config_path,
          config_content,
          run_composer_install,
          allowed_plans,
          is_active,
          created_at,
          updated_at
        FROM cms
        WHERE id = ? AND is_active = 1
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                name: row.name,
                filename: row.filename,
                type: row.type,
                version: row.version || '1.0',
                size: row.size || 0,
                description: row.description || '',
                is_active: Boolean(row.is_active),
                is_default: Boolean(row.is_default),
                screenshot1: row.screenshot1,
                screenshot2: row.screenshot2,
                screenshot3: row.screenshot3,
                screenshot4: row.screenshot4,
                screenshot5: row.screenshot5,
                screenshot6: row.screenshot6,
                screenshot7: row.screenshot7,
                screenshot8: row.screenshot8,
                screenshot9: row.screenshot9,
                screenshot10: row.screenshot10,
                file_path: row.file_path,
                config_path: row.config_path,
                config_content: row.config_content,
                run_composer_install: Boolean(row.run_composer_install),
                allowed_plans: row.allowed_plans ? JSON.parse(row.allowed_plans) : [],
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.default.error('Erro ao buscar CMS por ID:', error);
            throw error;
        }
    }
    /**
     * Cria uma nova CMS com validação e rollback
     */
    async create(data) {
        const startTime = Date.now();
        let success = false;
        try {
            // Check circuit breaker
            if (!this.checkCircuitBreaker()) {
                throw new CMSError('Circuit breaker is open', CMSErrorType.PROCESSING);
            }
            // Validate input
            this.validateCMSInput(data);
            // Validate allowed_plans if provided
            if (data.allowed_plans && data.allowed_plans.length > 0) {
                await this.validateAllowedPlans(data.allowed_plans);
            }
            // Check if CMS with same name already exists
            const existing = await this.db.query('SELECT id FROM cms WHERE name = ? AND is_active = 1', [data.name]);
            if (existing.length > 0) {
                throw new CMSError('CMS with this name already exists', CMSErrorType.VALIDATION);
            }
            // Validate file exists if path provided
            if (data.file_path) {
                const cmsDir = path_1.default.join(process.cwd(), 'uploads', 'cms');
                const filePath = path_1.default.join(cmsDir, data.file_path);
                try {
                    await promises_1.default.access(filePath);
                }
                catch (error) {
                    throw new CMSError(`CMS file not found: ${filePath}`, CMSErrorType.FILESYSTEM);
                }
            }
            const sql = `
        INSERT INTO cms (type, name, filename, version, size, description, is_active, screenshot1, screenshot2, screenshot3,
                        screenshot4, screenshot5, screenshot6, screenshot7, screenshot8, screenshot9, screenshot10,
                        file_path, config_path, config_content, run_composer_install, allowed_plans, is_default, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                data.type,
                data.name,
                data.filename,
                data.version || '1.0',
                data.size || 0,
                data.description || '',
                data.is_active ? 1 : 0,
                data.screenshot1 || null,
                data.screenshot2 || null,
                data.screenshot3 || null,
                data.screenshot4 || null,
                data.screenshot5 || null,
                data.screenshot6 || null,
                data.screenshot7 || null,
                data.screenshot8 || null,
                data.screenshot9 || null,
                data.screenshot10 || null,
                data.file_path,
                data.config_path,
                data.config_content,
                data.run_composer_install || false,
                data.allowed_plans ? JSON.stringify(data.allowed_plans) : null,
                data.is_default || false
            ]);
            const cmsId = result.insertId;
            const cms = await this.findById(cmsId);
            // If this is set as default, remove default from others
            if (data.is_default) {
                await this.setAsDefault(cmsId);
            }
            // Clear cache
            this.cache.clear();
            success = true;
            logger_1.default.info(`CMS created successfully: ${cms.name} (ID: ${cmsId})`);
            return cms;
        }
        catch (error) {
            logger_1.default.error('Erro ao criar CMS:', error);
            if (error instanceof CMSError) {
                throw error;
            }
            throw new CMSError(`Failed to create CMS: ${error.message}`, error.code?.startsWith('ER_') ? CMSErrorType.DATABASE : CMSErrorType.PROCESSING, error.code, error);
        }
        finally {
            this.updateMetrics(startTime, success);
        }
    }
    /**
     * Atualiza uma CMS existente
     */
    async update(id, data) {
        try {
            // Validate allowed_plans if provided
            if (data.allowed_plans && data.allowed_plans.length > 0) {
                await this.validateAllowedPlans(data.allowed_plans);
            }
            const updateFields = [];
            const updateValues = [];
            // Campo tipo
            if (data.type !== undefined) {
                updateFields.push('type = ?');
                updateValues.push(data.type);
            }
            if (data.name !== undefined) {
                updateFields.push('name = ?');
                updateValues.push(data.name);
            }
            if (data.filename !== undefined) {
                updateFields.push('filename = ?');
                updateValues.push(data.filename);
            }
            if (data.version !== undefined) {
                updateFields.push('version = ?');
                updateValues.push(data.version);
            }
            if (data.size !== undefined) {
                updateFields.push('size = ?');
                updateValues.push(data.size);
            }
            if (data.description !== undefined) {
                updateFields.push('description = ?');
                updateValues.push(data.description);
            }
            if (data.screenshot1 !== undefined) {
                updateFields.push('screenshot1 = ?');
                updateValues.push(data.screenshot1);
            }
            if (data.screenshot2 !== undefined) {
                updateFields.push('screenshot2 = ?');
                updateValues.push(data.screenshot2);
            }
            if (data.screenshot3 !== undefined) {
                updateFields.push('screenshot3 = ?');
                updateValues.push(data.screenshot3);
            }
            if (data.min_plan_id !== undefined) {
                updateFields.push('min_plan_id = ?');
                updateValues.push(data.min_plan_id);
            }
            if (data.file_path !== undefined) {
                updateFields.push('file_path = ?');
                updateValues.push(data.file_path);
            }
            if (data.config_path !== undefined) {
                updateFields.push('config_path = ?');
                updateValues.push(data.config_path);
            }
            if (data.config_content !== undefined) {
                console.log('🎯 CMS SERVICE: Atualizando config_content:', {
                    value: data.config_content,
                    type: typeof data.config_content,
                    length: data.config_content?.length
                });
                updateFields.push('config_content = ?');
                updateValues.push(data.config_content);
            }
            if (data.run_composer_install !== undefined) {
                updateFields.push('run_composer_install = ?');
                updateValues.push(data.run_composer_install ? 1 : 0);
            }
            if (data.is_active !== undefined) {
                updateFields.push('is_active = ?');
                updateValues.push(data.is_active ? 1 : 0);
            }
            if (data.is_default !== undefined) {
                updateFields.push('is_default = ?');
                updateValues.push(data.is_default ? 1 : 0);
            }
            if (data.allowed_plans !== undefined) {
                updateFields.push('allowed_plans = ?');
                updateValues.push(data.allowed_plans ? JSON.stringify(data.allowed_plans) : null);
            }
            if (updateFields.length === 0) {
                return await this.findById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `
        UPDATE cms
        SET ${updateFields.join(', ')}
        WHERE id = ?
      `;
            await this.db.query(sql, updateValues);
            // Clear cache after update
            this.cache.clear();
            return await this.findById(id);
        }
        catch (error) {
            logger_1.default.error('Erro ao atualizar CMS:', error);
            throw error;
        }
    }
    /**
     * Remove uma CMS (soft delete)
     */
    async delete(id) {
        try {
            const sql = 'UPDATE cms SET is_active = FALSE, updated_at = NOW() WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            // Clear cache after delete
            this.cache.clear();
            return result.affectedRows > 0;
        }
        catch (error) {
            logger_1.default.error('Erro ao remover CMS:', error);
            throw error;
        }
    }
    /**
     * Processa o conteúdo da configuração com variáveis
     */
    processConfigContent(configContent, variables) {
        let processed = configContent;
        // Substituir todas as variáveis {{variable}}
        Object.entries(variables).forEach(([key, value]) => {
            const regex = new RegExp(`{{${key}}}`, 'g');
            processed = processed.replace(regex, value);
        });
        return processed;
    }
    /**
     * Verifica se o arquivo da CMS existe
     */
    async checkCMSFile(cms) {
        try {
            const cmsDir = path_1.default.join(process.cwd(), 'uploads', 'cms');
            const filePath = path_1.default.join(cmsDir, cms.file_path);
            await promises_1.default.access(filePath);
            return true;
        }
        catch (error) {
            return false;
        }
    }
    /**
     * Busca CMS por tipo e plano mínimo com cache
     */
    async findByTypeAndPlan(type, minPlanId) {
        const startTime = Date.now();
        const cacheKey = `cms:type:${type}:plan:${minPlanId}`;
        let success = false;
        try {
            // Check circuit breaker
            if (!this.checkCircuitBreaker()) {
                throw new CMSError('Circuit breaker is open', CMSErrorType.PROCESSING);
            }
            // Check cache
            const cached = this.getCache(cacheKey);
            if (cached) {
                logger_1.default.debug(`CMS cache hit for type:${type} plan:${minPlanId}`);
                this.updateMetrics(startTime, true);
                return cached;
            }
            const sql = `
        SELECT id, type, name, filename, version, size, screenshot1, screenshot2, screenshot3, min_plan_id,
               file_path, config_path, config_content, run_composer_install, is_active, created_at, updated_at
        FROM cms
        WHERE type = ? AND min_plan_id <= ? AND is_active = 1
        ORDER BY nome ASC
      `;
            const rows = await this.db.query(sql, [type, minPlanId]);
            const cmsList = rows.map(row => ({
                id: row.id,
                name: row.name,
                filename: row.filename,
                type: row.type,
                version: row.version || '1.0',
                size: row.size || 0,
                is_active: Boolean(row.is_active),
                screenshot1: row.screenshot1,
                screenshot2: row.screenshot2,
                screenshot3: row.screenshot3,
                file_path: row.file_path,
                config_path: row.config_path,
                config_content: row.config_content,
                run_composer_install: Boolean(row.run_composer_install),
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
            // Cache result
            this.setCache(cacheKey, cmsList);
            success = true;
            logger_1.default.info(`CMS findByTypeAndPlan completed: ${cmsList.length} items for ${type}/${minPlanId}`);
            return cmsList;
        }
        catch (error) {
            logger_1.default.error('Erro ao buscar CMS por tipo e plano:', error);
            throw new CMSError(`Failed to fetch CMS by type/plan: ${error.message}`, error.code === 'ER_NO_SUCH_TABLE' ? CMSErrorType.DATABASE : CMSErrorType.PROCESSING, error.code, error);
        }
        finally {
            this.updateMetrics(startTime, success);
        }
    }
    /**
     * Get CMS service metrics and health status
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
     * Get CMS service alerts
     */
    getAlerts() {
        const alerts = {
            critical: [],
            warnings: [],
            info: []
        };
        // Circuit breaker alerts
        if (this.circuitBreaker.state === 'open') {
            alerts.critical.push('CMS circuit breaker is OPEN - service unavailable');
        }
        else if (this.circuitBreaker.state === 'half-open') {
            alerts.warnings.push('CMS circuit breaker is HALF-OPEN - testing recovery');
        }
        // Error rate alerts
        const errorRate = this.metrics.totalRequests > 0 ?
            (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0;
        if (errorRate > 50) {
            alerts.critical.push(`High CMS error rate: ${errorRate.toFixed(1)}%`);
        }
        else if (errorRate > 20) {
            alerts.warnings.push(`Elevated CMS error rate: ${errorRate.toFixed(1)}%`);
        }
        // Response time alerts
        if (this.metrics.averageResponseTime > 5000) {
            alerts.critical.push(`Slow CMS response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`);
        }
        else if (this.metrics.averageResponseTime > 2000) {
            alerts.warnings.push(`Elevated CMS response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`);
        }
        // Health check alerts
        if (!this.metrics.isHealthy) {
            alerts.critical.push('CMS health check failed - service may be degraded');
        }
        // Cache alerts
        if (this.cache.size > 100) {
            alerts.warnings.push(`Large CMS cache size: ${this.cache.size} entries`);
        }
        return alerts;
    }
    /**
     * Clear CMS cache
     */
    clearCache() {
        this.cache.clear();
        logger_1.default.info('CMS cache cleared');
    }
    /**
     * Test CMS service connectivity and functionality
     */
    async testConnection() {
        try {
            // Test database connectivity
            await this.db.query('SELECT 1');
            // Test file system
            const cmsDir = path_1.default.join(process.cwd(), 'uploads', 'cms');
            await promises_1.default.access(cmsDir);
            // Test cache functionality
            if (this.cacheEnabled) {
                this.setCache('test', 'test_value', 1000);
                const cached = this.getCache('test');
                if (cached !== 'test_value') {
                    throw new Error('Cache functionality test failed');
                }
            }
            // Test circuit breaker
            const breakerState = this.checkCircuitBreaker();
            return {
                success: true,
                message: 'CMS service is healthy',
                details: {
                    database: 'connected',
                    filesystem: 'accessible',
                    cache: this.cacheEnabled ? 'enabled' : 'disabled',
                    circuitBreaker: this.circuitBreaker.state,
                    cacheSize: this.cache.size,
                    metrics: this.getMetrics()
                }
            };
        }
        catch (error) {
            return {
                success: false,
                message: `CMS service test failed: ${error.message}`,
                details: {
                    error: error.message,
                    circuitBreaker: this.circuitBreaker.state
                }
            };
        }
    }
}
exports.CMSService = CMSService;
//# sourceMappingURL=CMSService.js.map