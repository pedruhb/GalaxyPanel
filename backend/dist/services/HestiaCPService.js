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
exports.HestiaCPService = void 0;
const axios_1 = __importStar(require("axios"));
const logger_1 = require("../utils/logger");
const crypto = __importStar(require("crypto"));
const child_process_1 = require("child_process");
const path = __importStar(require("path"));
var HestiaCPErrorType;
(function (HestiaCPErrorType) {
    HestiaCPErrorType["NETWORK"] = "network";
    HestiaCPErrorType["AUTHENTICATION"] = "authentication";
    HestiaCPErrorType["VALIDATION"] = "validation";
    HestiaCPErrorType["SERVER"] = "server";
    HestiaCPErrorType["TIMEOUT"] = "timeout";
})(HestiaCPErrorType || (HestiaCPErrorType = {}));
class HestiaCPError extends Error {
    constructor(message, type, code, originalError) {
        super(message);
        this.type = type;
        this.code = code;
        this.originalError = originalError;
        this.name = 'HestiaCPError';
    }
}
class HestiaCPService {
    constructor() {
        this.config = {
            host: process.env.HESTIA_HOST || 'localhost',
            port: parseInt(process.env.HESTIA_PORT || '8083'),
            username: process.env.HESTIA_USERNAME || 'admin',
            password: process.env.HESTIA_PASSWORD || '',
            protocol: (process.env.HESTIA_PROTOCOL || 'https'),
            useDirectExecution: process.env.HESTIA_USE_DIRECT_EXECUTION === 'true',
            vBinPath: process.env.HESTIA_V_BIN_PATH || '/usr/local/hestia/bin',
            maxRetries: parseInt(process.env.HESTIA_MAX_RETRIES || '3'),
            retryDelay: parseInt(process.env.HESTIA_RETRY_DELAY || '1000'),
            cacheEnabled: process.env.HESTIA_CACHE_ENABLED !== 'false',
            cacheTTL: parseInt(process.env.HESTIA_CACHE_TTL || '300000'), // 5 minutes
            timeout: parseInt(process.env.HESTIA_TIMEOUT || '30000') // 30 seconds
        };
        this.retryConfig = {
            maxRetries: this.config.maxRetries,
            baseDelay: this.config.retryDelay,
            maxDelay: 30000, // 30 seconds max delay
            backoffFactor: 2
        };
        this.cache = new Map();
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
            failureThreshold: parseInt(process.env.HESTIA_CIRCUIT_FAILURE_THRESHOLD || '5'),
            recoveryTimeout: parseInt(process.env.HESTIA_CIRCUIT_RECOVERY_TIMEOUT || '60000'), // 1 minute
            successThreshold: parseInt(process.env.HESTIA_CIRCUIT_SUCCESS_THRESHOLD || '3')
        };
        this.rateLimiter = {
            tokens: parseInt(process.env.HESTIA_RATE_LIMIT_TOKENS || '10'),
            lastRefill: Date.now(),
            maxTokens: parseInt(process.env.HESTIA_RATE_LIMIT_TOKENS || '10'),
            refillRate: parseFloat(process.env.HESTIA_RATE_LIMIT_REFILL_RATE || '0.5') // 0.5 tokens per second = 30 per minute
        };
        this.client = axios_1.default.create({
            baseURL: `${this.config.protocol}://${this.config.host}:${this.config.port}/api/`,
            timeout: this.config.timeout,
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        // Health check inicial - DISABLED TEMPORARILY
        // this.performHealthCheck().catch(() => {
        //   Logger.warn('Initial HestiaCP health check failed')
        // })
        // Limpeza periódica do cache
        setInterval(() => this.cleanExpiredCache(), 60000); // 1 minute
    }
    /**
     * Generate authentication hash for HestiaCP API
     */
    generateAuthHash() {
        const timestamp = Math.floor(Date.now() / 1000);
        const hash = crypto.createHash('sha256')
            .update(`${timestamp}${this.config.password}`)
            .digest('hex');
        return `${this.config.username}:${hash}:${timestamp}`;
    }
    /**
     * Sleep utility for retry delays
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    /**
     * Calculate retry delay with exponential backoff
     */
    calculateRetryDelay(attempt) {
        const delay = Math.min(this.retryConfig.baseDelay * Math.pow(this.retryConfig.backoffFactor, attempt), this.retryConfig.maxDelay);
        return delay + Math.random() * 1000; // Add jitter
    }
    /**
     * Determine if error is retryable
     */
    isRetryableError(error) {
        if (error instanceof axios_1.AxiosError) {
            // Retry on network errors, timeouts, 5xx server errors
            if (!error.response)
                return true; // Network error
            const status = error.response.status;
            return status >= 500 || status === 429; // Server errors or rate limit
        }
        return false;
    }
    /**
     * Classify error type
     */
    classifyError(error) {
        if (error instanceof axios_1.AxiosError) {
            if (!error.response) {
                return error.code === 'ECONNABORTED' ? HestiaCPErrorType.TIMEOUT : HestiaCPErrorType.NETWORK;
            }
            const status = error.response.status;
            if (status === 401 || status === 403)
                return HestiaCPErrorType.AUTHENTICATION;
            if (status === 400 || status === 422)
                return HestiaCPErrorType.VALIDATION;
            if (status >= 500)
                return HestiaCPErrorType.SERVER;
        }
        return HestiaCPErrorType.SERVER;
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
        if (!this.config.cacheEnabled)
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
        if (!this.config.cacheEnabled)
            return;
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
            ttl: ttl || this.config.cacheTTL
        });
    }
    /**
     * Check rate limit
     */
    checkRateLimit() {
        const now = Date.now();
        const timePassed = (now - this.rateLimiter.lastRefill) / 1000; // seconds
        const tokensToAdd = Math.floor(timePassed * this.rateLimiter.refillRate);
        if (tokensToAdd > 0) {
            this.rateLimiter.tokens = Math.min(this.rateLimiter.maxTokens, this.rateLimiter.tokens + tokensToAdd);
            this.rateLimiter.lastRefill = now;
        }
        if (this.rateLimiter.tokens >= 1) {
            this.rateLimiter.tokens -= 1;
            return true;
        }
        return false;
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
                    logger_1.Logger.info('Circuit breaker transitioned to half-open state');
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
        const now = Date.now();
        if (success) {
            switch (this.circuitBreaker.state) {
                case 'half-open':
                    this.circuitBreaker.successCount++;
                    if (this.circuitBreaker.successCount >= this.circuitBreaker.successThreshold) {
                        this.circuitBreaker.state = 'closed';
                        this.circuitBreaker.failures = 0;
                        logger_1.Logger.info('Circuit breaker transitioned to closed state');
                    }
                    break;
                case 'closed':
                    this.circuitBreaker.failures = Math.max(0, this.circuitBreaker.failures - 1);
                    break;
            }
        }
        else {
            this.circuitBreaker.failures++;
            this.circuitBreaker.lastFailureTime = now;
            if (this.circuitBreaker.failures >= this.circuitBreaker.failureThreshold) {
                this.circuitBreaker.state = 'open';
                logger_1.Logger.warn(`Circuit breaker opened after ${this.circuitBreaker.failures} failures`);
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
        // Update rolling average response time
        this.metrics.averageResponseTime =
            (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / this.metrics.totalRequests;
        // Update circuit breaker
        this.updateCircuitBreaker(success);
    }
    /**
     * Validate input parameters
     */
    validateInput(type, value) {
        const validations = {
            username: /^[a-zA-Z0-9_-]{1,32}$/,
            domain: /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
            email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            password: /^.{8,}$/
        };
        if (!validations[type].test(value)) {
            throw new HestiaCPError(`Invalid ${type}: ${value}`, HestiaCPErrorType.VALIDATION);
        }
    }
    /**
     * Make API request to HestiaCP with retry logic and circuit breaker
     */
    async makeRequest(cmd, params = {}) {
        const startTime = Date.now();
        const cacheKey = `${cmd}:${JSON.stringify(params)}`;
        let success = false;
        try {
            // Check rate limit
            if (!this.checkRateLimit()) {
                throw new HestiaCPError('Rate limit exceeded - too many requests', HestiaCPErrorType.SERVER);
            }
            // Check circuit breaker
            if (!this.checkCircuitBreaker()) {
                throw new HestiaCPError('Circuit breaker is open - service temporarily unavailable', HestiaCPErrorType.SERVER);
            }
            // Check cache first
            const cached = this.getCache(cacheKey);
            if (cached) {
                logger_1.Logger.debug(`HestiaCP cache hit for: ${cmd}`);
                this.updateMetrics(startTime, true);
                return cached;
            }
            let lastError;
            for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
                try {
                    const formData = new URLSearchParams();
                    formData.append('hash', this.generateAuthHash());
                    formData.append('cmd', cmd);
                    // Add parameters
                    Object.entries(params).forEach(([key, value]) => {
                        formData.append(key, String(value));
                    });
                    const response = await this.client.post('', formData, {
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded'
                        }
                    });
                    if (response.data && response.data.error) {
                        const errorType = this.classifyError({ response });
                        throw new HestiaCPError(`HestiaCP API Error: ${response.data.error}`, errorType, response.data.error_code);
                    }
                    success = true;
                    const result = response.data;
                    // Cache successful responses (only for read operations)
                    if (cmd.startsWith('v-list') || cmd.startsWith('v-get')) {
                        this.setCache(cacheKey, result);
                    }
                    logger_1.Logger.info(`HestiaCP API call successful: ${cmd}`, {
                        params,
                        responseTime: Date.now() - startTime,
                        attempt: attempt + 1
                    });
                    return result;
                }
                catch (error) {
                    lastError = error;
                    if (attempt < this.retryConfig.maxRetries && this.isRetryableError(error)) {
                        const delay = this.calculateRetryDelay(attempt);
                        logger_1.Logger.warn(`HestiaCP API retry ${attempt + 1}/${this.retryConfig.maxRetries} for ${cmd}:`, {
                            error: error.message,
                            delay,
                            nextAttempt: attempt + 2
                        });
                        await this.sleep(delay);
                        continue;
                    }
                    // Final failure
                    const errorType = this.classifyError(error);
                    throw new HestiaCPError(`HestiaCP API Error: ${error.message}`, errorType, error.code, error);
                }
            }
            // If we get here, all retries failed
            throw lastError;
        }
        finally {
            this.updateMetrics(startTime, success);
        }
    }
    /**
     * Execute HestiaCP command using configured method (API or direct execution)
     */
    async executeCommand(cmd, params = {}) {
        if (this.config.useDirectExecution) {
            logger_1.Logger.debug(`Using direct execution for HestiaCP command: ${cmd}`);
            return this.executeCommandDirect(cmd, params);
        }
        else {
            logger_1.Logger.debug(`Using API for HestiaCP command: ${cmd}`);
            return this.makeRequest(cmd, params);
        }
    }
    /**
     * Execute HestiaCP command directly via CLI
     */
    async executeCommandDirect(cmd, params = {}) {
        const startTime = Date.now();
        let success = false;
        try {
            // Check rate limit
            if (!this.checkRateLimit()) {
                throw new HestiaCPError('Rate limit exceeded - too many requests', HestiaCPErrorType.SERVER);
            }
            // Check circuit breaker
            if (!this.checkCircuitBreaker()) {
                throw new HestiaCPError('Circuit breaker is open - service temporarily unavailable', HestiaCPErrorType.SERVER);
            }
            // Build command arguments
            const args = [cmd];
            // Commands that don't need authentication when executed locally
            const noAuthCommands = [
                // System information commands
                'v-list-sys-info',
                'v-list-sys-disk',
                'v-list-sys-services',
                'v-list-sys-health',
                'v-list-sys-config',
                // User listing (read-only)
                'v-list-users',
                'v-list-user',
                // Domain/Web listing (read-only)
                'v-list-web-domains',
                'v-list-domains',
                // Database listing (read-only)
                'v-list-databases',
                // Backup listing (read-only)
                'v-list-user-backups',
                // Mail domains (read-only)
                'v-list-mail-domains',
                // Package listing (read-only)
                'v-list-user-packages'
            ];
            // Add username and password for authentication (skip for read-only commands)
            if (!noAuthCommands.includes(cmd)) {
                args.push(this.config.username);
                args.push(this.config.password);
            }
            // Add other parameters
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    args.push(String(value));
                }
            });
            logger_1.Logger.debug(`HestiaCP direct execution: ${cmd} with args: ${args.join(' ')}`);
            // Execute command
            const result = await this.runHestiaCommand(args);
            if (result.code !== 0) {
                throw new HestiaCPError(`HestiaCP command failed: ${result.stderr}`, HestiaCPErrorType.SERVER, String(result.code));
            }
            // Parse JSON response if available
            try {
                const parsed = JSON.parse(result.stdout.trim());
                success = true;
                return parsed;
            }
            catch (parseError) {
                // If not JSON, return raw output
                success = true;
                return { output: result.stdout.trim(), code: result.code };
            }
        }
        finally {
            this.updateMetrics(startTime, success);
        }
    }
    /**
     * Run HestiaCP command using child_process
     */
    async runHestiaCommand(args) {
        return new Promise((resolve, reject) => {
            const command = args[0];
            const commandArgs = args.slice(1);
            // Find the correct binary path
            const binaryPath = this.findHestiaBinary(command);
            logger_1.Logger.debug(`Executing: ${binaryPath} ${commandArgs.join(' ')}`);
            const child = (0, child_process_1.spawn)(binaryPath, commandArgs, {
                stdio: ['pipe', 'pipe', 'pipe'],
                env: { ...process.env, PATH: `${this.config.vBinPath}:${process.env.PATH}` }
            });
            let stdout = '';
            let stderr = '';
            child.stdout?.on('data', (data) => {
                stdout += data.toString();
            });
            child.stderr?.on('data', (data) => {
                stderr += data.toString();
            });
            child.on('close', (code) => {
                resolve({ stdout, stderr, code: code || 0 });
            });
            child.on('error', (error) => {
                reject(new HestiaCPError(`Failed to execute HestiaCP command: ${error.message}`, HestiaCPErrorType.SERVER, undefined, error));
            });
            // Set timeout
            setTimeout(() => {
                child.kill('SIGTERM');
                reject(new HestiaCPError('HestiaCP command execution timeout', HestiaCPErrorType.TIMEOUT));
            }, this.config.timeout);
        });
    }
    /**
     * Find the correct HestiaCP binary path
     */
    findHestiaBinary(command) {
        // Remove 'v-' prefix if present to avoid duplication
        const cleanCommand = command.startsWith('v-') ? command.substring(2) : command;
        const possiblePaths = [
            path.join(this.config.vBinPath, `v-${cleanCommand}`),
            path.join(this.config.vBinPath, `v-${cleanCommand}.sh`),
            `v-${cleanCommand}`,
            `/usr/local/hestia/bin/v-${cleanCommand}`,
            `/usr/bin/v-${cleanCommand}`
        ];
        // Try to find an existing binary
        for (const binaryPath of possiblePaths) {
            try {
                // Simple check if file exists (would need fs.access in real implementation)
                if (binaryPath.startsWith('/usr')) {
                    // Assume system paths exist
                    return binaryPath;
                }
            }
            catch (error) {
                continue;
            }
        }
        // Default fallback
        return `v-${command}`;
    }
    /**
     * Validate configuration
     */
    validateConfig() {
        if (!this.config.host || this.config.host === 'localhost') {
            logger_1.Logger.warn('HestiaCP host not configured, using localhost');
        }
        if (!this.config.username || this.config.username === 'admin') {
            logger_1.Logger.warn('HestiaCP username not configured, using default admin');
        }
        if (!this.config.password) {
            logger_1.Logger.error('HestiaCP password not configured!');
            throw new HestiaCPError('HestiaCP password is required', HestiaCPErrorType.VALIDATION);
        }
        if (this.config.port < 1 || this.config.port > 65535) {
            throw new HestiaCPError('Invalid HestiaCP port', HestiaCPErrorType.VALIDATION);
        }
    }
    /**
     * Perform comprehensive health check
     */
    async performHealthCheck() {
        const startTime = Date.now();
        let systemInfo = null;
        let diskUsage = null;
        let userCount = 0;
        try {
            // Test basic connectivity
            systemInfo = await this.executeCommand('v-list-sys-info');
            // Test disk usage
            try {
                diskUsage = await this.executeCommand('v-list-sys-disk');
            }
            catch (error) {
                logger_1.Logger.warn('Disk usage check failed:', error);
            }
            // Test user listing (to check database connectivity)
            try {
                const users = await this.executeCommand('v-list-users', { format: 'json' });
                userCount = Object.keys(users || {}).length;
            }
            catch (error) {
                logger_1.Logger.warn('User listing check failed:', error);
            }
            const responseTime = Date.now() - startTime;
            this.metrics.isHealthy = true;
            this.metrics.lastHealthCheck = new Date();
            logger_1.Logger.debug('HestiaCP comprehensive health check passed', {
                responseTime,
                userCount,
                systemLoad: systemInfo?.LOAD_AVERAGE
            });
        }
        catch (error) {
            this.metrics.isHealthy = false;
            this.metrics.lastHealthCheck = new Date();
            logger_1.Logger.error('HestiaCP health check failed:', {
                error: error.message,
                type: this.classifyError(error),
                responseTime: Date.now() - startTime
            });
            // Trigger alert if this is a critical failure
            this.handleHealthAlert(error);
        }
    }
    /**
     * Handle health alerts
     */
    handleHealthAlert(error) {
        const errorType = this.classifyError(error);
        // Log critical alerts
        if (errorType === HestiaCPErrorType.AUTHENTICATION) {
            logger_1.Logger.error('CRITICAL: HestiaCP authentication failed - check API credentials');
        }
        else if (errorType === HestiaCPErrorType.NETWORK) {
            logger_1.Logger.error('CRITICAL: HestiaCP network connectivity lost');
        }
        else if (this.circuitBreaker.failures >= this.circuitBreaker.failureThreshold) {
            logger_1.Logger.error('CRITICAL: HestiaCP circuit breaker opened - service degraded');
        }
        // Could integrate with external monitoring systems here
        // e.g., send to DataDog, New Relic, or internal alerting system
    }
    /**
     * Get service metrics
     */
    getMetrics() {
        return {
            ...this.metrics,
            successRate: this.metrics.totalRequests > 0 ?
                (this.metrics.successfulRequests / this.metrics.totalRequests) * 100 : 0,
            errorRate: this.metrics.totalRequests > 0 ?
                (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0,
            cacheSize: this.cache.size,
            circuitBreaker: {
                state: this.circuitBreaker.state,
                failures: this.circuitBreaker.failures,
                failureThreshold: this.circuitBreaker.failureThreshold,
                recoveryTimeout: this.circuitBreaker.recoveryTimeout,
                successThreshold: this.circuitBreaker.successThreshold,
                timeSinceLastFailure: Date.now() - this.circuitBreaker.lastFailureTime
            },
            rateLimiter: {
                availableTokens: this.rateLimiter.tokens,
                maxTokens: this.rateLimiter.maxTokens,
                refillRate: this.rateLimiter.refillRate,
                timeToNextToken: Math.max(0, (1 / this.rateLimiter.refillRate) - ((Date.now() - this.rateLimiter.lastRefill) / 1000))
            },
            config: {
                host: this.config.host,
                port: this.config.port,
                protocol: this.config.protocol,
                cacheEnabled: this.config.cacheEnabled,
                maxRetries: this.config.maxRetries,
                timeout: this.config.timeout
            }
        };
    }
    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
        logger_1.Logger.info('HestiaCP cache cleared');
    }
    /**
     * Get system alerts and warnings
     */
    async getAlerts() {
        const alerts = {
            critical: [],
            warnings: [],
            info: []
        };
        // Circuit breaker alerts
        if (this.circuitBreaker.state === 'open') {
            alerts.critical.push('Circuit breaker is OPEN - service unavailable');
        }
        else if (this.circuitBreaker.state === 'half-open') {
            alerts.warnings.push('Circuit breaker is HALF-OPEN - testing recovery');
        }
        // Rate limiting alerts
        if (this.rateLimiter.tokens === 0) {
            alerts.warnings.push('Rate limit reached - requests throttled');
        }
        // Error rate alerts
        const errorRate = this.metrics.totalRequests > 0 ?
            (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0;
        if (errorRate > 50) {
            alerts.critical.push(`High error rate: ${errorRate.toFixed(1)}%`);
        }
        else if (errorRate > 20) {
            alerts.warnings.push(`Elevated error rate: ${errorRate.toFixed(1)}%`);
        }
        // Response time alerts
        if (this.metrics.averageResponseTime > 10000) { // 10 seconds
            alerts.critical.push(`Slow response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`);
        }
        else if (this.metrics.averageResponseTime > 5000) { // 5 seconds
            alerts.warnings.push(`Elevated response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`);
        }
        // Health check alerts
        if (!this.metrics.isHealthy) {
            alerts.critical.push('Health check failed - service may be down');
        }
        // Cache alerts
        if (this.cache.size > 1000) {
            alerts.warnings.push(`Large cache size: ${this.cache.size} entries`);
        }
        return alerts;
    }
    /**
     * Test connection to HestiaCP with detailed status
     */
    async testConnection() {
        try {
            this.validateConfig();
            const startTime = Date.now();
            const result = await this.executeCommand('v-list-sys-info');
            const responseTime = Date.now() - startTime;
            // Get additional system information
            let diskInfo = null;
            let userStats = null;
            try {
                diskInfo = await this.executeCommand('v-list-sys-disk');
                userStats = await this.executeCommand('v-list-users', { format: 'json' });
            }
            catch (error) {
                logger_1.Logger.warn('Additional system info check failed:', error);
            }
            return {
                success: true,
                message: 'Connection successful',
                details: {
                    responseTime,
                    systemInfo: result,
                    diskInfo,
                    userCount: userStats ? Object.keys(userStats).length : 'unknown',
                    circuitBreakerState: this.circuitBreaker.state,
                    cacheSize: this.cache.size,
                    rateLimiterTokens: this.rateLimiter.tokens
                }
            };
        }
        catch (error) {
            const errorType = this.classifyError(error);
            return {
                success: false,
                message: `Connection failed: ${error.message}`,
                details: {
                    errorType,
                    code: error.code,
                    circuitBreakerState: this.circuitBreaker.state,
                    recentFailures: this.circuitBreaker.failures
                }
            };
        }
    }
    /**
     * Create a hosting account in HestiaCP with validation and rollback
     */
    async createAccount(account) {
        logger_1.Logger.info(`Creating HestiaCP account: ${account.username}`);
        // Validate inputs
        this.validateInput('username', account.username);
        this.validateInput('domain', account.domain);
        this.validateInput('email', account.email);
        this.validateInput('password', account.password);
        let userCreated = false;
        let domainAdded = false;
        try {
            // Create user account
            await this.executeCommand('v-add-user', {
                user: account.username,
                password: account.password,
                email: account.email,
                package: account.package || 'default',
                fname: account.username,
                lname: 'User'
            });
            userCreated = true;
            // Add domain
            await this.executeCommand('v-add-domain', {
                user: account.username,
                domain: account.domain
            });
            domainAdded = true;
            // Configure PHP for the domain
            try {
                await this.executeCommand('v-add-web-domain-backend', {
                    user: account.username,
                    domain: account.domain,
                    backend: 'PHP-8_1'
                });
            }
            catch (error) {
                logger_1.Logger.warn(`PHP backend configuration failed for ${account.domain}, continuing...`, error);
            }
            logger_1.Logger.info(`HestiaCP account created successfully: ${account.username}`);
            return { success: true, username: account.username, domain: account.domain };
        }
        catch (error) {
            // Rollback on failure
            logger_1.Logger.error(`Failed to create account ${account.username}, performing rollback`, error);
            if (domainAdded) {
                try {
                    await this.executeCommand('v-delete-domain', {
                        user: account.username,
                        domain: account.domain
                    });
                }
                catch (rollbackError) {
                    logger_1.Logger.error(`Domain rollback failed for ${account.username}`, rollbackError);
                }
            }
            if (userCreated) {
                try {
                    await this.executeCommand('v-delete-user', {
                        user: account.username,
                        confirmed: 'yes'
                    });
                }
                catch (rollbackError) {
                    logger_1.Logger.error(`User rollback failed for ${account.username}`, rollbackError);
                }
            }
            throw error;
        }
    }
    /**
     * Suspend a hosting account
     */
    async suspendAccount(username) {
        logger_1.Logger.info(`Suspending HestiaCP account: ${username}`);
        await this.executeCommand('v-suspend-user', {
            user: username
        });
        logger_1.Logger.info(`HestiaCP account suspended: ${username}`);
        return { success: true };
    }
    /**
     * Unsuspend a hosting account
     */
    async unsuspendAccount(username) {
        logger_1.Logger.info(`Unsuspending HestiaCP account: ${username}`);
        await this.executeCommand('v-unsuspend-user', {
            user: username
        });
        logger_1.Logger.info(`HestiaCP account unsuspended: ${username}`);
        return { success: true };
    }
    /**
     * Terminate a hosting account
     */
    async terminateAccount(username) {
        logger_1.Logger.info(`Terminating HestiaCP account: ${username}`);
        await this.executeCommand('v-delete-user', {
            user: username,
            confirmed: 'yes'
        });
        logger_1.Logger.info(`HestiaCP account terminated: ${username}`);
        return { success: true };
    }
    /**
     * Change user password
     */
    async changeUserPassword(username, newPassword) {
        logger_1.Logger.info(`Changing HestiaCP password for user: ${username}`);
        await this.executeCommand('v-change-user-password', {
            user: username,
            password: newPassword
        });
        logger_1.Logger.info(`HestiaCP password changed for user: ${username}`);
        return { success: true };
    }
    /**
     * Create database for Habbo server
     */
    async createDatabase(database) {
        logger_1.Logger.info(`Creating HestiaCP database: ${database.name}`);
        // Create database
        await this.executeCommand('v-add-database', {
            user: database.user,
            db: database.name,
            dbuser: database.user,
            dbpass: database.password
        });
        logger_1.Logger.info(`HestiaCP database created: ${database.name}`);
        return { success: true, database: database.name, user: database.user };
    }
    /**
     * Delete database
     */
    async deleteDatabase(username, database) {
        logger_1.Logger.info(`Deleting HestiaCP database: ${database}`);
        await this.executeCommand('v-delete-database', {
            user: username,
            db: database
        });
        logger_1.Logger.info(`HestiaCP database deleted: ${database}`);
        return { success: true };
    }
    /**
     * Create FTP account for file access
     */
    async createFTPAccount(username, password, domain) {
        logger_1.Logger.info(`Creating HestiaCP FTP account for: ${username}`);
        await this.executeCommand('v-add-web-domain-ftp', {
            user: username,
            domain: domain,
            ftp_user: username,
            ftp_password: password,
            ftp_path: '/'
        });
        logger_1.Logger.info(`HestiaCP FTP account created: ${username}`);
        return { success: true, ftp_user: username, domain: domain };
    }
    /**
     * Get account information
     */
    async getAccountInfo(username) {
        const result = await this.executeCommand('v-list-user', {
            user: username,
            format: 'json'
        });
        return result;
    }
    /**
     * Get disk usage for account
     */
    async getDiskUsage(username) {
        const result = await this.executeCommand('v-list-user-stats', {
            user: username,
            format: 'json'
        });
        return result;
    }
    /**
     * Create SSL certificate for domain with validation
     */
    async createSSL(username, domain, options = {}) {
        logger_1.Logger.info(`Creating SSL certificate for: ${domain}`);
        try {
            // Validate inputs
            this.validateInput('username', username);
            this.validateInput('domain', domain);
            const params = {
                user: username,
                domain: domain
            };
            if (options.email) {
                this.validateInput('email', options.email);
                params.email = options.email;
            }
            if (options.staging)
                params.staging = 'yes';
            if (options.force)
                params.force = 'yes';
            // Add aliases if provided
            if (options.aliases && options.aliases.length > 0) {
                params.aliases = options.aliases.join(',');
            }
            await this.executeCommand('v-add-letsencrypt-domain', params);
            // Get certificate information
            let certInfo = null;
            try {
                const certs = await this.executeCommand('v-list-letsencrypt-domain', {
                    user: username,
                    domain: domain,
                    format: 'json'
                });
                certInfo = certs?.[domain];
            }
            catch (error) {
                logger_1.Logger.warn(`Could not retrieve certificate info for ${domain}`, error);
            }
            logger_1.Logger.info(`SSL certificate created for: ${domain}`);
            return {
                success: true,
                domain: domain,
                certificate: certInfo?.CRT || 'auto-generated',
                validUntil: certInfo?.VALID_TO ? new Date(certInfo.VALID_TO) : undefined
            };
        }
        catch (error) {
            logger_1.Logger.error(`SSL certificate creation failed for ${domain}:`, error);
            return {
                success: false,
                domain: domain,
                message: error.message
            };
        }
    }
    /**
     * Remove SSL certificate
     */
    async removeSSL(username, domain) {
        try {
            logger_1.Logger.info(`Removing SSL certificate for: ${domain}`);
            this.validateInput('username', username);
            this.validateInput('domain', domain);
            await this.executeCommand('v-delete-letsencrypt-domain', {
                user: username,
                domain: domain
            });
            logger_1.Logger.info(`SSL certificate removed for: ${domain}`);
            return {
                success: true,
                domain: domain
            };
        }
        catch (error) {
            logger_1.Logger.error(`SSL certificate removal failed for ${domain}:`, error);
            return {
                success: false,
                domain: domain,
                message: error.message
            };
        }
    }
    /**
     * Create domain redirect
     */
    async createRedirect(username, domain, from, to, type = 'permanent') {
        try {
            logger_1.Logger.info(`Creating redirect for ${domain}: ${from} -> ${to}`);
            this.validateInput('username', username);
            this.validateInput('domain', domain);
            await this.executeCommand('v-add-web-domain-redirect', {
                user: username,
                domain: domain,
                src: from,
                target: to,
                type: type
            });
            logger_1.Logger.info(`Redirect created for ${domain}`);
            return {
                success: true,
                domain,
                from,
                to
            };
        }
        catch (error) {
            logger_1.Logger.error(`Redirect creation failed for ${domain}:`, error);
            return {
                success: false,
                domain,
                from,
                to,
                message: error.message
            };
        }
    }
    /**
     * Remove domain redirect
     */
    async removeRedirect(username, domain, from) {
        try {
            logger_1.Logger.info(`Removing redirect for ${domain}: ${from}`);
            this.validateInput('username', username);
            this.validateInput('domain', domain);
            await this.executeCommand('v-delete-web-domain-redirect', {
                user: username,
                domain: domain,
                src: from
            });
            logger_1.Logger.info(`Redirect removed for ${domain}`);
            return {
                success: true,
                domain,
                from
            };
        }
        catch (error) {
            logger_1.Logger.error(`Redirect removal failed for ${domain}:`, error);
            return {
                success: false,
                domain,
                from,
                message: error.message
            };
        }
    }
    /**
     * Create email account for notifications
     */
    async createEmailAccount(username, email, password) {
        logger_1.Logger.info(`Creating email account: ${email}`);
        await this.executeCommand('v-add-mail-domain', {
            user: username,
            domain: email.split('@')[1]
        });
        await this.executeCommand('v-add-mail-account', {
            user: username,
            domain: email.split('@')[1],
            account: email.split('@')[0],
            password: password
        });
        logger_1.Logger.info(`Email account created: ${email}`);
        return { success: true, email: email };
    }
    /**
     * Backup user account with progress tracking
     */
    async backupAccount(username, options = {}) {
        logger_1.Logger.info(`Creating backup for account: ${username}`);
        try {
            // Validate inputs
            this.validateInput('username', username);
            const params = {
                user: username
            };
            // Add optional parameters
            if (options.type)
                params.type = options.type;
            if (options.compression)
                params.compression = options.compression;
            if (options.exclude && options.exclude.length > 0) {
                params.exclude = options.exclude.join(',');
            }
            const result = await this.executeCommand('v-backup-user', params);
            // Generate backup name (HestiaCP usually returns this in result)
            const backupName = result.backup || `${username}_${new Date().toISOString().split('T')[0]}`;
            logger_1.Logger.info(`Backup created for account: ${username}`, { backupName });
            return {
                success: true,
                backupName,
                estimatedTime: 300 // 5 minutes estimated for completion
            };
        }
        catch (error) {
            logger_1.Logger.error(`Backup failed for account ${username}:`, error);
            return {
                success: false,
                message: error.message
            };
        }
    }
    /**
     * List user backups with detailed information
     */
    async listBackups(username) {
        try {
            logger_1.Logger.info(`Listing backups for user: ${username}`);
            // Validate inputs
            this.validateInput('username', username);
            const result = await this.executeCommand('v-list-user-backups', {
                user: username,
                format: 'json'
            });
            if (!result || Object.keys(result).length === 0) {
                return {
                    success: true,
                    backups: {},
                    totalSize: 0,
                    count: 0
                };
            }
            // Process and enhance backup information
            const processedBackups = {};
            let totalSize = 0;
            for (const [backupName, backupData] of Object.entries(result)) {
                const data = backupData;
                const size = parseInt(data.SIZE) || 0;
                totalSize += size;
                processedBackups[backupName] = {
                    size,
                    date: data.DATE || data.CREATED || 'unknown',
                    type: data.TYPE || 'full',
                    status: data.STATUS || 'complete'
                };
            }
            logger_1.Logger.info(`Backups listed for user: ${username}`, {
                count: Object.keys(processedBackups).length,
                totalSize
            });
            return {
                success: true,
                backups: processedBackups,
                totalSize,
                count: Object.keys(processedBackups).length
            };
        }
        catch (error) {
            logger_1.Logger.error(`Error listing backups for user ${username}:`, error);
            return {
                success: false,
                message: error.message,
                backups: {},
                totalSize: 0,
                count: 0
            };
        }
    }
    /**
     * Restore user account from backup with validation
     */
    async restoreAccount(username, backup, options = {}) {
        logger_1.Logger.info(`Restoring account from backup: ${username}`, { backup });
        try {
            // Validate inputs
            this.validateInput('username', username);
            if (!backup || backup.trim() === '') {
                throw new HestiaCPError('Backup name is required', HestiaCPErrorType.VALIDATION);
            }
            // Validate backup exists if requested
            if (options.validate) {
                const backups = await this.listBackups(username);
                if (!backups.success || !backups.backups || !backups.backups[backup]) {
                    throw new HestiaCPError(`Backup ${backup} not found`, HestiaCPErrorType.VALIDATION);
                }
            }
            const params = {
                user: username,
                backup: backup
            };
            if (options.force)
                params.force = 'yes';
            await this.executeCommand('v-restore-user', params);
            logger_1.Logger.info(`Account restored from backup: ${username}`, { backup });
            return {
                success: true,
                estimatedTime: 600 // 10 minutes estimated for completion
            };
        }
        catch (error) {
            logger_1.Logger.error(`Restore failed for account ${username}:`, error);
            return {
                success: false,
                message: error.message
            };
        }
    }
    /**
     * Get backup status (for async operations)
     */
    async getBackupStatus(username, backupName) {
        try {
            // Check if backup exists and get its status
            const backups = await this.listBackups(username);
            if (!backups.success || !backups.backups) {
                return {
                    success: false,
                    message: 'Could not retrieve backup information'
                };
            }
            const backup = backups.backups[backupName];
            if (!backup) {
                return {
                    success: false,
                    status: 'failed',
                    message: 'Backup not found'
                };
            }
            // For now, we assume completed if it exists
            // In a real implementation, you might check system processes or logs
            return {
                success: true,
                status: 'completed',
                progress: 100
            };
        }
        catch (error) {
            logger_1.Logger.error(`Error checking backup status for ${username}:${backupName}:`, error);
            return {
                success: false,
                message: error.message
            };
        }
    }
    /**
     * List available packages
     */
    async listPackages() {
        const result = await this.executeCommand('v-list-user-packages', {
            format: 'json'
        });
        return result;
    }
    /**
     * Get system information
     */
    async getSystemInfo() {
        const result = await this.executeCommand('v-list-sys-info', {
            format: 'json'
        });
        return result;
    }
    /**
     * Add domain to hosting account with validation and advanced features
     */
    async addDomain(username, domain, options = {}) {
        try {
            logger_1.Logger.info(`Adding domain ${domain} to account ${username}`);
            // Validate inputs
            this.validateInput('username', username);
            this.validateInput('domain', domain);
            // Remove protocol from domain if present
            const cleanDomain = domain.replace(/^https?:\/\//, '');
            // Check if domain already exists
            try {
                const existingDomains = await this.executeCommand('v-list-web-domains', {
                    user: username,
                    format: 'json'
                });
                if (existingDomains && existingDomains[cleanDomain]) {
                    logger_1.Logger.warn(`Domain ${cleanDomain} already exists for user ${username}`);
                    return {
                        success: false,
                        domain: cleanDomain,
                        message: 'Domain already exists'
                    };
                }
            }
            catch (error) {
                logger_1.Logger.warn(`Could not check existing domains for ${username}, continuing...`, error);
            }
            // Add domain
            await this.executeCommand('v-add-domain', {
                user: username,
                domain: cleanDomain
            });
            // Configure SSL if requested
            let sslConfigured = false;
            if (options.ssl) {
                try {
                    await this.createSSL(username, cleanDomain);
                    sslConfigured = true;
                }
                catch (sslError) {
                    logger_1.Logger.warn(`SSL configuration failed for ${cleanDomain}, continuing...`, sslError);
                }
            }
            // Configure redirects if provided
            if (options.redirects && options.redirects.length > 0) {
                for (const redirect of options.redirects) {
                    try {
                        await this.executeCommand('v-add-web-domain-redirect', {
                            user: username,
                            domain: cleanDomain,
                            src: redirect.from,
                            target: redirect.to,
                            type: redirect.type === 'permanent' ? 'permanent' : 'temporary'
                        });
                    }
                    catch (redirectError) {
                        logger_1.Logger.warn(`Redirect configuration failed for ${cleanDomain}`, redirectError);
                    }
                }
            }
            // Configure aliases if provided
            if (options.aliases && options.aliases.length > 0) {
                for (const alias of options.aliases) {
                    try {
                        await this.executeCommand('v-add-web-domain-alias', {
                            user: username,
                            domain: cleanDomain,
                            alias: alias
                        });
                    }
                    catch (aliasError) {
                        logger_1.Logger.warn(`Alias configuration failed for ${cleanDomain}: ${alias}`, aliasError);
                    }
                }
            }
            logger_1.Logger.info(`Domain ${cleanDomain} added to account ${username}`);
            return {
                success: true,
                domain: cleanDomain,
                ssl: sslConfigured
            };
        }
        catch (error) {
            logger_1.Logger.error(`Error adding domain ${domain} to account ${username}:`, error);
            return {
                success: false,
                domain: domain.replace(/^https?:\/\//, ''),
                message: error.message
            };
        }
    }
    /**
     * Remove domain from hosting account with cleanup
     */
    async removeDomain(username, domain, options = {}) {
        try {
            logger_1.Logger.info(`Removing domain ${domain} from account ${username}`);
            // Validate inputs
            this.validateInput('username', username);
            this.validateInput('domain', domain);
            // Remove protocol from domain if present
            const cleanDomain = domain.replace(/^https?:\/\//, '');
            // Remove SSL certificate if requested
            if (options.removeSSL) {
                try {
                    await this.executeCommand('v-delete-letsencrypt-domain', {
                        user: username,
                        domain: cleanDomain
                    });
                }
                catch (sslError) {
                    logger_1.Logger.warn(`SSL removal failed for ${cleanDomain}, continuing...`, sslError);
                }
            }
            // Remove domain
            await this.executeCommand('v-delete-domain', {
                user: username,
                domain: cleanDomain
            });
            // Remove associated backups if requested
            if (options.removeBackups) {
                try {
                    const backups = await this.listBackups(username);
                    if (backups) {
                        // Remove backups containing the domain name
                        for (const [backupName, backupData] of Object.entries(backups)) {
                            if (backupName.includes(cleanDomain.replace('.', '_'))) {
                                await this.executeCommand('v-delete-user-backup', {
                                    user: username,
                                    backup: backupName
                                });
                            }
                        }
                    }
                }
                catch (backupError) {
                    logger_1.Logger.warn(`Backup cleanup failed for ${cleanDomain}, continuing...`, backupError);
                }
            }
            logger_1.Logger.info(`Domain ${cleanDomain} removed from account ${username}`);
            return {
                success: true,
                domain: cleanDomain
            };
        }
        catch (error) {
            logger_1.Logger.error(`Error removing domain ${domain} from account ${username}:`, error);
            return {
                success: false,
                domain: domain.replace(/^https?:\/\//, ''),
                message: error.message
            };
        }
    }
    /**
     * Deletar conta de usuário no HestiaCP
     */
    async deleteAccount(username) {
        try {
            logger_1.Logger.info(`Deletando conta ${username} no HestiaCP`);
            // Primeiro, deletar todos os domínios do usuário
            try {
                // Como não temos listDomains, vamos tentar remover domínios comuns
                const commonDomains = [`${username}.galaxyservers.com.br`, `hotel-${username}.com`];
                for (const domain of commonDomains) {
                    try {
                        await this.removeDomain(username, domain);
                        logger_1.Logger.debug(`Domínio ${domain} removido para usuário ${username}`);
                    }
                    catch (error) {
                        // Ignora erro se domínio não existir
                    }
                }
            }
            catch (error) {
                logger_1.Logger.warn(`Erro ao remover domínios:`, error);
            }
            // Deletar bancos de dados do usuário
            try {
                // Como não temos listDatabases, vamos tentar remover bancos comuns
                const commonDatabases = [`${username}_h`, `${username}_hotel`];
                for (const database of commonDatabases) {
                    try {
                        await this.deleteDatabase(username, database);
                        logger_1.Logger.debug(`Banco ${database} removido para usuário ${username}`);
                    }
                    catch (error) {
                        // Ignora erro se banco não existir
                    }
                }
            }
            catch (error) {
                logger_1.Logger.warn(`Erro ao remover bancos:`, error);
            }
            // Por fim, deletar a conta do usuário
            await this.executeCommand('v-delete-user', {
                user: username,
                restart: 'yes'
            });
            logger_1.Logger.info(`Conta ${username} deletada com sucesso no HestiaCP`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao deletar conta ${username} no HestiaCP:`, error);
            return false;
        }
    }
}
exports.HestiaCPService = HestiaCPService;
//# sourceMappingURL=HestiaCPService.js.map