"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorLogger = exports.requestTimeout = exports.attackDetection = exports.compressionCheck = exports.securityHeaders = exports.inputSanitizer = exports.requestLogger = void 0;
const MonitoringService_1 = require("@/services/MonitoringService");
const logger_1 = __importDefault(require("@/utils/logger"));
const uuid_1 = require("uuid");
const monitoringService = new MonitoringService_1.MonitoringService();
/**
 * Middleware para logging avançado de requisições HTTP
 */
const requestLogger = (req, res, next) => {
    const startTime = Date.now();
    const requestId = (0, uuid_1.v4)();
    req.requestId = requestId;
    // Log da requisição de entrada
    logger_1.default.request(req);
    // Capturar resposta quando ela terminar
    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const isError = res.statusCode >= 400;
        // Registrar métricas no MonitoringService
        monitoringService.recordRequest(req.method, req.route?.path || req.path, duration, isError);
        // Log detalhado da resposta usando o novo logger
        logger_1.default.response(req, res, duration);
        // Logs adicionais para debugging
        if (duration > 10000) { // Muito lento (>10s)
            logger_1.default.performance(`Critical slow request: ${req.method} ${req.path}`, {
                method: req.method,
                path: req.path,
                duration,
                statusCode: res.statusCode,
                userId: req.user?.id,
                ip: req.ip,
                userAgent: req.get('User-Agent'),
                memoryUsage: process.memoryUsage(),
                requestId,
            });
        }
        else if (duration > 5000) { // Lento (>5s)
            logger_1.default.performance(`Slow request: ${req.method} ${req.path}`, {
                method: req.method,
                path: req.path,
                duration,
                statusCode: res.statusCode,
                userId: req.user?.id,
                requestId,
            });
        }
        // Log detalhado de erros
        if (res.statusCode >= 500) {
            logger_1.default.error(`Server error ${res.statusCode}: ${req.method} ${req.path}`, {
                method: req.method,
                path: req.path,
                statusCode: res.statusCode,
                duration,
                userId: req.user?.id,
                ip: req.ip,
                userAgent: req.get('User-Agent'),
                headers: req.headers,
                query: req.query,
                body: req.method !== 'GET' ? req.body : undefined,
                stack: new Error().stack, // Capturar stack trace do contexto atual
                requestId,
            });
        }
        else if (res.statusCode >= 400) {
            logger_1.default.warn(`Client error ${res.statusCode}: ${req.method} ${req.path}`, {
                method: req.method,
                path: req.path,
                statusCode: res.statusCode,
                duration,
                userId: req.user?.id,
                ip: req.ip,
                userAgent: req.get('User-Agent'),
                error: req.error,
                requestId,
            });
        }
        // Log de debug para todas as requisições em modo debug
        logger_1.default.trace(`Request completed: ${req.method} ${req.path}`, {
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            duration,
            userId: req.user?.id,
            ip: req.ip,
            contentLength: res.get('Content-Length'),
            contentType: res.get('Content-Type'),
            requestId,
        });
    });
    // Capturar erros não tratados na resposta
    res.on('error', (error) => {
        logger_1.default.error(`Response error: ${req.method} ${req.path}`, {
            error: {
                message: error.message,
                stack: error.stack,
                code: error.code,
            },
            method: req.method,
            path: req.path,
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            userId: req.user?.id,
            requestId,
            duration: Date.now() - startTime,
        });
    });
    req.logger = logger_1.default.child({
        requestId,
        method: req.method,
        path: req.path,
        ip: req.ip,
        userId: req.user?.id,
    });
    next();
};
exports.requestLogger = requestLogger;
/**
 * Middleware para sanitização automática de entrada
 */
const inputSanitizer = (req, res, next) => {
    // Sanitizar query parameters
    if (req.query) {
        Object.keys(req.query).forEach(key => {
            if (typeof req.query[key] === 'string') {
                // Remover caracteres de controle e normalizar
                req.query[key] = req.query[key]
                    .replace(/[\x00-\x1F\x7F-\x9F]/g, '') // Remove control chars
                    .trim();
            }
        });
    }
    // Sanitizar body (apenas para content-type JSON)
    if (req.body && req.is('application/json')) {
        const sanitizeValue = (value) => {
            if (typeof value === 'string') {
                return value
                    .replace(/[\x00-\x1F\x7F-\x9F]/g, '') // Remove control chars
                    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove scripts
                    .trim();
            }
            else if (typeof value === 'object' && value !== null) {
                if (Array.isArray(value)) {
                    return value.map(sanitizeValue);
                }
                else {
                    const sanitized = {};
                    Object.keys(value).forEach(key => {
                        // Verificar se a chave contém apenas caracteres seguros
                        if (/^[a-zA-Z0-9_.-]+$/.test(key)) {
                            sanitized[key] = sanitizeValue(value[key]);
                        }
                        else {
                            logger_1.default.warn(`Unsafe key detected and removed: ${key}`);
                        }
                    });
                    return sanitized;
                }
            }
            return value;
        };
        req.body = sanitizeValue(req.body);
    }
    next();
};
exports.inputSanitizer = inputSanitizer;
/**
 * Middleware para validação de headers de segurança
 */
const securityHeaders = (req, res, next) => {
    // Adicionar headers de segurança
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    // Content Security Policy (ajuste conforme necessário)
    res.setHeader('Content-Security-Policy', "default-src 'self'; " +
        "script-src 'self' 'unsafe-inline'; " +
        "style-src 'self' 'unsafe-inline'; " +
        "img-src 'self' data: https:; " +
        "font-src 'self'; " +
        "connect-src 'self'");
    next();
};
exports.securityHeaders = securityHeaders;
/**
 * Middleware para compressão automática
 */
const compressionCheck = (req, res, next) => {
    // Verificar se cliente suporta compressão
    const acceptEncoding = req.get('Accept-Encoding') || '';
    const supportsGzip = acceptEncoding.includes('gzip');
    const supportsDeflate = acceptEncoding.includes('deflate');
    if (supportsGzip || supportsDeflate) {
        res.setHeader('Content-Encoding', supportsGzip ? 'gzip' : 'deflate');
    }
    next();
};
exports.compressionCheck = compressionCheck;
/**
 * Middleware para detecção de ataques comuns
 */
const attackDetection = (req, res, next) => {
    const suspiciousPatterns = [
        /\.\./, // Path traversal
        /<script/i, // XSS attempts
        /union.*select/i, // SQL injection attempts
        /eval\(/i, // Code injection
        /base64_decode/i, // Encoding attacks
        /\b(or|and)\b.*(=|>|<)/i // SQL logic attacks
    ];
    const checkString = `${req.url} ${JSON.stringify(req.query)} ${JSON.stringify(req.body)}`;
    for (const pattern of suspiciousPatterns) {
        if (pattern.test(checkString)) {
            logger_1.default.warn(`Suspicious request detected: ${req.method} ${req.url}`, {
                ip: req.ip,
                userAgent: req.get('User-Agent'),
                pattern: pattern.toString()
            });
            return res.status(403).json({
                success: false,
                message: 'Request blocked for security reasons',
                error: 'SUSPICIOUS_REQUEST'
            });
        }
    }
    next();
};
exports.attackDetection = attackDetection;
/**
 * Middleware para timeout de requisições
 */
const requestTimeout = (timeoutMs = 30000) => {
    return (req, res, next) => {
        const timeout = setTimeout(() => {
            if (!res.headersSent) {
                logger_1.default.warn(`Request timeout: ${req.method} ${req.path}`, {
                    ip: req.ip,
                    timeout: timeoutMs
                });
                res.status(408).json({
                    success: false,
                    message: 'Request timeout',
                    error: 'REQUEST_TIMEOUT'
                });
            }
        }, timeoutMs);
        res.on('finish', () => {
            clearTimeout(timeout);
        });
        next();
        return;
    };
};
exports.requestTimeout = requestTimeout;
/**
 * Middleware para logging de erros 5xx
 */
const errorLogger = (error, req, res, next) => {
    if (error) {
        logger_1.default.error('Unhandled error:', {
            error: error.message,
            stack: error.stack,
            url: req.url,
            method: req.method,
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            body: req.method !== 'GET' ? req.body : undefined,
            query: req.query,
            params: req.params
        });
    }
    next(error);
};
exports.errorLogger = errorLogger;
//# sourceMappingURL=requestLogger.js.map