"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = __importDefault(require("../utils/logger"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../config");
var UserErrorType;
(function (UserErrorType) {
    UserErrorType["DATABASE"] = "database";
    UserErrorType["AUTHENTICATION"] = "authentication";
    UserErrorType["VALIDATION"] = "validation";
    UserErrorType["PROCESSING"] = "processing";
})(UserErrorType || (UserErrorType = {}));
class UserError extends Error {
    constructor(message, type, code, originalError) {
        super(message);
        this.type = type;
        this.code = code;
        this.originalError = originalError;
        this.name = 'UserError';
    }
}
class UserService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.cache = new Map();
        this.cacheEnabled = process.env.USER_CACHE_ENABLED !== 'false';
        this.cacheTTL = parseInt(process.env.USER_CACHE_TTL || '600000'); // 10 minutes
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
            failureThreshold: parseInt(process.env.USER_CIRCUIT_FAILURE_THRESHOLD || '5'),
            recoveryTimeout: parseInt(process.env.USER_CIRCUIT_RECOVERY_TIMEOUT || '30000'),
            successThreshold: parseInt(process.env.USER_CIRCUIT_SUCCESS_THRESHOLD || '3')
        };
        // Limpeza periódica do cache
        setInterval(() => this.cleanExpiredCache(), 60000);
        // Health check inicial - DISABLED TEMPORARILY
        // this.performHealthCheck().catch(() => {
        //   Logger.warn('Initial user service health check failed')
        // })
    }
    /**
     * Validate user input data
     */
    validateUserInput(data) {
        if (data.username && !/^[a-zA-Z0-9_-]{3,32}$/.test(data.username)) {
            throw new UserError('Invalid username format (3-32 chars, alphanumeric, underscore, dash)', UserErrorType.VALIDATION);
        }
        if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            throw new UserError('Invalid email format', UserErrorType.VALIDATION);
        }
        if (data.password && data.password.length < 8) {
            throw new UserError('Password must be at least 8 characters', UserErrorType.VALIDATION);
        }
        if (data.role && !['admin', 'moderator'].includes(data.role)) {
            throw new UserError('Invalid role (must be: admin, moderator)', UserErrorType.VALIDATION);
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
                    logger_1.default.info('User circuit breaker transitioned to half-open state');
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
                        logger_1.default.info('User circuit breaker transitioned to closed state');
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
                logger_1.default.warn(`User circuit breaker opened after ${this.circuitBreaker.failures} failures`);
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
            await this.db.query('SELECT 1 FROM administrators LIMIT 1').catch(() => {
                // Table might not exist yet, that's ok
            });
            // Test bcrypt functionality
            const testHash = await bcrypt_1.default.hash('test_password', 10);
            const testCompare = await bcrypt_1.default.compare('test_password', testHash);
            if (!testCompare) {
                throw new Error('Bcrypt functionality test failed');
            }
            this.metrics.isHealthy = true;
            this.metrics.lastHealthCheck = new Date();
            logger_1.default.debug('User service health check passed');
        }
        catch (error) {
            this.metrics.isHealthy = false;
            this.metrics.lastHealthCheck = new Date();
            logger_1.default.warn('User service health check failed:', error);
        }
    }
    /**
     * Busca todos os usuários
     */
    async findAll() {
        const startTime = Date.now();
        const cacheKey = 'users:all';
        let success = false;
        try {
            // Check circuit breaker
            if (!this.checkCircuitBreaker()) {
                throw new UserError('Circuit breaker is open', UserErrorType.PROCESSING);
            }
            // Check cache
            const cached = this.getCache(cacheKey);
            if (cached) {
                logger_1.default.debug('User cache hit for findAll');
                this.updateMetrics(startTime, true);
                return cached;
            }
            const sql = `
        SELECT id, username, email, role, is_active, last_login, created_at, updated_at
        FROM administrators
        ORDER BY created_at DESC
      `;
            const rows = await this.db.query(sql);
            // Buscar usuários online (com sessão ativa nos últimos 30 minutos)
            const onlineUserIds = new Set();
            try {
                const onlineRows = await this.db.query(`
          SELECT DISTINCT user_id
          FROM user_sessions
          WHERE last_activity > DATE_SUB(NOW(), INTERVAL 30 MINUTE)
        `);
                onlineRows.forEach(row => onlineUserIds.add(row.user_id));
            }
            catch (error) {
                // Ignorar erro se tabela não existir ainda
            }
            const users = rows.map(row => ({
                id: row.id,
                username: row.username,
                senha: row.password, // Mantém compatibilidade
                email: row.email,
                role: row.role,
                is_active: row.is_active,
                online: onlineUserIds.has(row.id),
                last_login: row.last_login ? new Date(row.last_login) : undefined,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
            // Cache result
            this.setCache(cacheKey, users);
            success = true;
            logger_1.default.info(`Users listed: ${users.length} users found`, {
                service: 'UserService',
                method: 'findAll',
                count: users.length,
                cacheHit: false,
                duration: Date.now() - startTime
            });
            return users;
        }
        catch (error) {
            logger_1.default.error('Erro ao buscar usuários:', error);
            throw new UserError(`Failed to fetch users: ${error.message}`, error.code?.startsWith('ER_') ? UserErrorType.DATABASE : UserErrorType.PROCESSING, error.code, error);
        }
        finally {
            this.updateMetrics(startTime, success);
        }
    }
    /**
     * Busca usuário por ID
     */
    async findById(id) {
        try {
            const sql = `
        SELECT id, username, email, role, is_active, last_login, created_at, updated_at
        FROM administrators
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                username: row.username,
                senha: row.password,
                email: row.email,
                role: row.role,
                is_active: row.is_active,
                online: false,
                last_login: row.last_login ? new Date(row.last_login) : undefined,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.default.error('Erro ao buscar usuário por ID:', error);
            throw error;
        }
    }
    /**
     * Busca usuário por username
     */
    async findByUsername(username) {
        try {
            const sql = `
        SELECT id, username, password, email, role, is_active, last_login, created_at, updated_at
        FROM administrators
        WHERE username = ?
      `;
            const rows = await this.db.query(sql, [username]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                username: row.username,
                senha: row.password,
                email: row.email,
                role: row.role,
                is_active: row.is_active,
                online: false,
                last_login: row.last_login ? new Date(row.last_login) : undefined,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.default.error('Erro ao buscar usuário por username:', error);
            throw error;
        }
    }
    async findByEmail(email) {
        try {
            const sql = `
        SELECT id, username, email, role, is_active, last_login, created_at, updated_at
        FROM administrators
        WHERE email = ?
      `;
            const rows = await this.db.query(sql, [email]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                username: row.username,
                senha: row.password,
                email: row.email,
                role: row.role || 'admin',
                is_active: row.is_active !== 0,
                online: false,
                last_login: row.last_login ? new Date(row.last_login) : undefined,
                created_at: new Date(row.created_at),
                updated_at: row.updated_at ? new Date(row.updated_at) : undefined
            };
        }
        catch (error) {
            logger_1.default.error('Erro ao buscar usuário por email:', error);
            throw error;
        }
    }
    /**
     * Cria um novo usuário
     */
    async create(data) {
        try {
            // Verificar se usuário já existe
            const existingUser = await this.findByUsername(data.username);
            if (existingUser) {
                throw new Error('Usuário já existe');
            }
            // Hash da senha
            const hashedPassword = await bcrypt_1.default.hash(data.password, config_1.config.bcryptRounds);
            const sql = `
        INSERT INTO administrators (username, password, email, role, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, TRUE, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                data.username,
                hashedPassword,
                data.email || null,
                data.role || 'admin'
            ]);
            const userId = result.insertId;
            logger_1.default.info(`Usuário criado: ${data.username} (ID: ${userId})`);
            return await this.findById(userId);
        }
        catch (error) {
            logger_1.default.error('Erro ao criar usuário:', error);
            throw error;
        }
    }
    /**
     * Atualiza usuário
     */
    async update(id, data) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (data.username !== undefined) {
                updateFields.push('username = ?');
                updateValues.push(data.username);
            }
            if (data.email !== undefined) {
                updateFields.push('email = ?');
                updateValues.push(data.email);
            }
            if (data.role !== undefined) {
                updateFields.push('role = ?');
                updateValues.push(data.role);
            }
            if (data.is_active !== undefined) {
                updateFields.push('is_active = ?');
                updateValues.push(data.is_active);
            }
            if (updateFields.length === 0) {
                return await this.findById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE administrators SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            return await this.findById(id);
        }
        catch (error) {
            logger_1.default.error('Erro ao atualizar usuário:', error);
            throw error;
        }
    }
    /**
     * Remove usuário
     */
    async delete(id) {
        try {
            // Não permitir deletar o último admin
            const allUsers = await this.findAll();
            const adminUsers = allUsers.filter(u => u.role === 'admin' && u.is_active);
            if (adminUsers.length === 1 && adminUsers[0].id === id) {
                throw new Error('Não é possível remover o último administrador ativo');
            }
            const sql = 'DELETE FROM administrators WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            if (result.affectedRows > 0) {
                logger_1.default.info(`Usuário removido: ID ${id}`);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.default.error('Erro ao remover usuário:', error);
            throw error;
        }
    }
    /**
     * Altera senha do usuário
     */
    async changePassword(id, newPassword) {
        try {
            const hashedPassword = await bcrypt_1.default.hash(newPassword, config_1.config.bcryptRounds);
            const sql = 'UPDATE administrators SET password = ?, updated_at = NOW() WHERE id = ?';
            const result = await this.db.query(sql, [hashedPassword, id]);
            if (result.affectedRows > 0) {
                logger_1.default.info(`Senha alterada para usuário ID: ${id}`);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.default.error('Erro ao alterar senha:', error);
            throw error;
        }
    }
    /**
     * Valida senha do usuário
     */
    async validatePassword(userId, password) {
        try {
            const user = await this.findById(userId);
            if (!user) {
                return false;
            }
            return await bcrypt_1.default.compare(password, user.senha);
        }
        catch (error) {
            logger_1.default.error('Erro ao validar senha:', error);
            return false;
        }
    }
    /**
     * Autentica usuário
     */
    async authenticate(credentials) {
        try {
            logger_1.default.info('🔍 USER AUTHENTICATE:');
            logger_1.default.info('   Username:', credentials.username);
            logger_1.default.info('   Password provided:', !!credentials.password);
            const user = await this.findByUsername(credentials.username);
            logger_1.default.info('   User found in DB:', !!user);
            if (user) {
                logger_1.default.info('   User ID:', user.id);
                logger_1.default.info('   User role:', user.role);
                logger_1.default.info('   User active:', user.is_active);
            }
            if (!user || !user.is_active) {
                return null;
            }
            // Verificar senha
            const isValidPassword = await bcrypt_1.default.compare(credentials.password, user.senha);
            if (!isValidPassword) {
                return null;
            }
            // Atualizar último login
            await this.updateLastLogin(user.id);
            return user;
        }
        catch (error) {
            logger_1.default.error('Erro na autenticação:', error);
            return null;
        }
    }
    /**
     * Gera tokens JWT
     */
    generateTokens(user, sessionType = 'client') {
        const payload = {
            id: user.id,
            username: user.username,
            role: user.role,
            sessionType,
            type: 'access'
        };
        const accessToken = jsonwebtoken_1.default.sign(payload, config_1.config.jwtSecret, {
            expiresIn: config_1.config.jwtExpiresIn || '24h'
        });
        const refreshPayload = {
            ...payload,
            type: 'refresh'
        };
        const refreshToken = jsonwebtoken_1.default.sign(refreshPayload, config_1.config.jwtSecret, {
            expiresIn: '30d' // 30 dias
        });
        return {
            access_token: accessToken,
            refresh_token: refreshToken,
            expires_in: this.getTokenExpirationTime()
        };
    }
    /**
     * Verifica token JWT
     */
    async verifyToken(token) {
        try {
            const decoded = jsonwebtoken_1.default.verify(token, config_1.config.jwtSecret);
            if (decoded.type !== 'access') {
                return null;
            }
            const user = await this.findById(decoded.id);
            if (!user || !user.is_active) {
                return null;
            }
            return user;
        }
        catch (error) {
            logger_1.default.error('Erro ao verificar token:', error);
            return null;
        }
    }
    /**
     * Atualiza último login
     */
    async updateLastLogin(id) {
        try {
            const sql = 'UPDATE administrators SET last_login = NOW() WHERE id = ?';
            await this.db.query(sql, [id]);
        }
        catch (error) {
            logger_1.default.error('Erro ao atualizar último login:', error);
        }
    }
    /**
     * Obtém tempo de expiração do token
     */
    getTokenExpirationTime() {
        const expiresIn = config_1.config.jwtExpiresIn;
        if (expiresIn.endsWith('h')) {
            return parseInt(expiresIn.replace('h', '')) * 3600;
        }
        else if (expiresIn.endsWith('d')) {
            return parseInt(expiresIn.replace('d', '')) * 86400;
        }
        else if (expiresIn.endsWith('m')) {
            return parseInt(expiresIn.replace('m', '')) * 60;
        }
        else {
            return parseInt(expiresIn) || 86400; // padrão 24h
        }
    }
    /**
     * Obtém permissões do usuário
     */
    async getUserPermissions(userId) {
        try {
            const sql = 'SELECT role FROM administrators WHERE id = ?';
            const rows = await this.db.query(sql, [userId]);
            if (rows.length === 0) {
                return this.getBasicPermissions(); // Usuário não encontrado, permissões básicas
            }
            const userRole = rows[0].role;
            // Se for admin, tem todas as permissões
            if (userRole === 'admin') {
                return this.getAllPermissions(true);
            }
            // Para outros roles, verificar se existe uma tabela de permissões específicas
            try {
                const permissionSql = 'SELECT permission, granted FROM administrator_permissions WHERE admin_id = ?';
                const permissionRows = await this.db.query(permissionSql, [userId]);
                if (permissionRows.length > 0) {
                    // Usuário tem permissões específicas definidas
                    const permissions = this.getBasicPermissions(); // Começar com permissões básicas
                    permissionRows.forEach(row => {
                        permissions[row.permission] = row.granted === 1 || row.granted === true;
                    });
                    return permissions;
                }
            }
            catch (error) {
                // Tabela de permissões específicas pode não existir ainda
            }
            // Fallback: permissões baseadas no role
            switch (userRole) {
                case 'moderator':
                    return {
                        ...this.getBasicPermissions(),
                        'users_edit': true,
                        'users_badges': true,
                        'users_rooms': true,
                        'bans_management': true,
                        'logs_conversations': true,
                        'logs_console': true
                    };
                case 'manager':
                    return {
                        ...this.getAllPermissions(true),
                        // Managers têm quase todas as permissões, exceto algumas críticas
                        'permissions_management': false,
                        'permissions_edit': false,
                        'panel_permissions_management': false,
                        'panel_permissions_edit': false
                    };
                default:
                    return this.getBasicPermissions();
            }
        }
        catch (error) {
            logger_1.default.error('Erro ao obter permissões do usuário:', error);
            return this.getBasicPermissions(); // Em caso de erro, retornar permissões básicas
        }
    }
    /**
     * Verifica se usuário tem permissão
     */
    async hasPermission(userId, permission) {
        const permissions = await this.getUserPermissions(userId);
        return permissions[permission] === true;
    }
    /**
     * Obtém todas as permissões disponíveis
     */
    getAllPermissions(value = false) {
        const permissions = [
            // Login
            'login',
            // Logs
            'logs_conversations', 'logs_console', 'logs_login', 'logs_room_purchases',
            'logs_pay', 'logs_staff', 'logs_trades', 'logs_rares', 'logs_panel',
            'logs_marketplace', 'logs_chooser_mobis', 'logs_name_changes', 'logs_events',
            // Gerenciamento
            'catalog_pages_management', 'catalog_items_management', 'catalog_pages_delete',
            'image_upload', 'catalog_pages_edit', 'catalog_items_edit', 'catalog_items_delete',
            'staff_alert_send', 'texts_management', 'texts_edit', 'mobis_add',
            'emulator_management', 'files_management', 'database_management',
            'permissions_management', 'permissions_edit', 'panel_permissions_management',
            'panel_permissions_edit', 'panel_config_management', 'emulator_config_management',
            'emulator_plugins_management', 'backups_management', 'plugins_management',
            'plugins_add', 'domains_management', 'dns_management', 'dns_add',
            'password_change', 'catalog_icon_upload',
            // Emblemas
            'badges_create', 'badges_view', 'badges_edit', 'badges_delete',
            // Filtros
            'filter_management', 'filter_add', 'filter_delete',
            // Bans
            'bans_management', 'bans_delete', 'ip_management', 'ip_accounts_management',
            // Usuários
            'users_search', 'users_badges', 'users_badges_delete', 'users_rooms',
            'users_edit', 'users_info', 'users_rank_edit', 'users_credits_edit',
            'users_online', 'users_staff', 'users_inventory', 'users_items',
            'users_groups', 'users_ltds', 'users_fakes', 'users_credits_give',
            // Raros
            'rares_add', 'rares_view', 'rares_delete', 'rares_edit', 'rares_delete_added',
            // Relatórios
            'online_reports', 'event_reports',
            // VIP
            'vip_add', 'vip_users', 'vip_users_edit', 'vip_logs', 'vip_users_remove',
            // Reinstalações
            'cms_reinstall', 'database_reinstall', 'player_reinstall', 'emulator_reinstall',
            'hk_reinstall', 'catalog_reinstall', 'cms_config', 'hk_config', 'cms_config_panel',
            // Domínios
            'domain_add'
        ];
        const result = {};
        permissions.forEach(permission => {
            result[permission] = value;
        });
        return result;
    }
    /**
     * Obtém permissões básicas
     */
    getBasicPermissions() {
        return {
            'login': true,
            'users_online': true,
            'users_search': true,
            'users_info': true,
            'online_reports': true
        };
    }
    /**
     * Conta usuários por role
     */
    async countByRole() {
        try {
            const sql = `
        SELECT role, COUNT(*) as count
        FROM administrators
        WHERE is_active = TRUE
        GROUP BY role
      `;
            const rows = await this.db.query(sql);
            const result = {
                admin: 0,
                moderator: 0
            };
            rows.forEach(row => {
                result[row.role] = row.count;
            });
            return result;
        }
        catch (error) {
            logger_1.default.error('Erro ao contar usuários por role:', error);
            return { admin: 0, moderator: 0 };
        }
    }
    /**
     * Lista usuários recentes (últimos logins)
     */
    async getRecentLogins(limit = 10) {
        try {
            const sql = `
        SELECT id, username, email, role, last_login, created_at
        FROM administrators
        WHERE is_active = TRUE AND last_login IS NOT NULL
        ORDER BY last_login DESC
        LIMIT ?
      `;
            const rows = await this.db.query(sql, [limit]);
            return rows.map(row => ({
                id: row.id,
                username: row.username,
                senha: row.password,
                email: row.email,
                role: row.role,
                is_active: true,
                last_login: row.last_login ? new Date(row.last_login) : undefined,
                created_at: new Date(row.created_at)
            }));
        }
        catch (error) {
            logger_1.default.error('Erro ao buscar logins recentes:', error);
            return [];
        }
    }
    /**
     * Get user service metrics and health status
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
     * Get user service alerts
     */
    getAlerts() {
        const alerts = {
            critical: [],
            warnings: [],
            info: []
        };
        // Circuit breaker alerts
        if (this.circuitBreaker.state === 'open') {
            alerts.critical.push('User circuit breaker is OPEN - service unavailable');
        }
        else if (this.circuitBreaker.state === 'half-open') {
            alerts.warnings.push('User circuit breaker is HALF-OPEN - testing recovery');
        }
        // Error rate alerts
        const errorRate = this.metrics.totalRequests > 0 ?
            (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0;
        if (errorRate > 50) {
            alerts.critical.push(`High user error rate: ${errorRate.toFixed(1)}%`);
        }
        else if (errorRate > 20) {
            alerts.warnings.push(`Elevated user error rate: ${errorRate.toFixed(1)}%`);
        }
        // Response time alerts
        if (this.metrics.averageResponseTime > 5000) {
            alerts.critical.push(`Slow user response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`);
        }
        else if (this.metrics.averageResponseTime > 2000) {
            alerts.warnings.push(`Elevated user response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`);
        }
        // Health check alerts
        if (!this.metrics.isHealthy) {
            alerts.critical.push('User service health check failed - service may be degraded');
        }
        return alerts;
    }
    /**
     * Clear user cache
     */
    clearCache() {
        this.cache.clear();
        logger_1.default.info('User cache cleared');
    }
    /**
     * Test user service connectivity and functionality
     */
    async testConnection() {
        try {
            // Test database connectivity
            await this.db.query('SELECT 1');
            // Test bcrypt functionality
            const testHash = await bcrypt_1.default.hash('test_password', 10);
            const testCompare = await bcrypt_1.default.compare('test_password', testHash);
            if (!testCompare) {
                throw new Error('Bcrypt functionality test failed');
            }
            // Test JWT functionality
            const testToken = jsonwebtoken_1.default.sign({ test: 'data' }, config_1.config.jwtSecret, { expiresIn: '1h' });
            const decoded = jsonwebtoken_1.default.verify(testToken, config_1.config.jwtSecret);
            if (!decoded) {
                throw new Error('JWT functionality test failed');
            }
            // Test cache functionality
            if (this.cacheEnabled) {
                this.setCache('test', 'test_value', 1000);
                const cached = this.getCache('test');
                if (cached !== 'test_value') {
                    throw new Error('Cache functionality test failed');
                }
            }
            // Get user statistics
            const totalUsers = await this.db.query('SELECT COUNT(*) as count FROM administrators');
            return {
                success: true,
                message: 'User service is healthy',
                details: {
                    database: 'connected',
                    bcrypt: 'functional',
                    jwt: 'functional',
                    cache: this.cacheEnabled ? 'enabled' : 'disabled',
                    circuitBreaker: this.circuitBreaker.state,
                    totalUsers: totalUsers[0]?.count || 0,
                    metrics: this.getMetrics()
                }
            };
        }
        catch (error) {
            return {
                success: false,
                message: `User service test failed: ${error.message}`,
                details: {
                    error: error.message,
                    circuitBreaker: this.circuitBreaker.state
                }
            };
        }
    }
}
exports.UserService = UserService;
//# sourceMappingURL=UserService.js.map