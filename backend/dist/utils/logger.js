"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultLogger = exports.EnhancedLogger = exports.Logger = void 0;
const winston_1 = __importDefault(require("winston"));
const winston_daily_rotate_file_1 = __importDefault(require("winston-daily-rotate-file"));
const path_1 = __importDefault(require("path"));
const os_1 = __importDefault(require("os"));
// Definir níveis de log expandidos
const levels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
    trace: 5,
    performance: 6,
};
// Definir cores para os níveis
const colors = {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'cyan',
    trace: 'gray',
    performance: 'blue',
};
// Adicionar cores ao winston
winston_1.default.addColors(colors);
// Criar diretório de logs se não existir
const logsDir = path_1.default.join(process.cwd(), 'logs');
require('fs').mkdirSync(logsDir, { recursive: true });
// Formato estruturado para arquivos (JSON)
const fileFormat = winston_1.default.format.combine(winston_1.default.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }), winston_1.default.format.errors({ stack: true }), winston_1.default.format.json(), winston_1.default.format.printf((info) => {
    const logEntry = {
        timestamp: info.timestamp,
        level: info.level,
        message: info.message,
        service: info.service || 'unknown',
        method: info.method || 'unknown',
        userId: info.userId,
        requestId: info.requestId,
        sessionId: info.sessionId,
        ip: info.ip,
        userAgent: info.userAgent,
        duration: info.duration,
        statusCode: info.statusCode,
        error: info.error ? {
            name: info.error.name,
            message: info.error.message,
            stack: info.error.stack,
            code: info.error.code,
        } : undefined,
        metadata: info.metadata || {},
        process: {
            pid: process.pid,
            memory: process.memoryUsage(),
            uptime: process.uptime(),
        },
        system: {
            platform: os_1.default.platform(),
            arch: os_1.default.arch(),
            version: os_1.default.version(),
            cpus: os_1.default.cpus().length,
            totalMemory: os_1.default.totalmem(),
            freeMemory: os_1.default.freemem(),
            loadAverage: os_1.default.loadavg(),
        },
    };
    return JSON.stringify(logEntry, null, 0);
}));
// Formato legível para console
const consoleFormat = winston_1.default.format.combine(winston_1.default.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }), winston_1.default.format.colorize({ all: true }), winston_1.default.format.errors({ stack: true }), winston_1.default.format.printf((info) => {
    let output = `${info.timestamp} ${info.level}: ${info.message}`;
    if (info.service)
        output += ` [${info.service}]`;
    if (info.method)
        output += ` ${info.method}`;
    if (info.userId)
        output += ` user:${info.userId}`;
    if (info.requestId)
        output += ` req:${info.requestId}`;
    if (info.duration)
        output += ` ${info.duration}ms`;
    if (info.statusCode)
        output += ` status:${info.statusCode}`;
    if (info.error && info.error instanceof Error)
        output += `\n  Error: ${info.error.message}`;
    return output;
}));
// Configuração de rotação de arquivos
const createRotateTransport = (filename, level) => {
    return new winston_daily_rotate_file_1.default({
        filename: path_1.default.join(logsDir, `${filename}-%DATE%.log`),
        datePattern: 'YYYY-MM-DD',
        maxSize: '20m',
        maxFiles: '14d',
        level: level,
        format: fileFormat,
    });
};
// Definir transportes
const transports = [
    // Console com formato legível
    new winston_1.default.transports.Console({
        level: process.env.CONSOLE_LOG_LEVEL || 'debug',
        format: consoleFormat,
    }),
    // Arquivo principal com rotação
    createRotateTransport('all', process.env.LOG_LEVEL || 'info'),
    // Arquivo de erros
    createRotateTransport('error', 'error'),
    // Arquivo HTTP
    createRotateTransport('http', 'http'),
    // Arquivo de debug detalhado
    createRotateTransport('debug', 'debug'),
    // Arquivo de performance
    createRotateTransport('performance', 'performance'),
    // Arquivo de trace (mais detalhado)
    createRotateTransport('trace', 'trace'),
];
// Criar logger principal
const Logger = winston_1.default.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    levels,
    format: fileFormat,
    transports,
    exitOnError: false,
});
exports.Logger = Logger;
// Classe Logger aprimorada
class EnhancedLogger {
    constructor(logger) {
        this.context = {};
        this.logger = logger;
    }
    // Métodos básicos com contexto
    error(message, meta) {
        this.logger.error(message, { ...this.context, ...meta });
    }
    warn(message, meta) {
        this.logger.warn(message, { ...this.context, ...meta });
    }
    info(message, meta) {
        this.logger.info(message, { ...this.context, ...meta });
    }
    http(message, meta) {
        this.logger.http(message, { ...this.context, ...meta });
    }
    debug(message, meta) {
        this.logger.debug(message, { ...this.context, ...meta });
    }
    trace(message, meta) {
        this.logger.log('trace', message, { ...this.context, ...meta });
    }
    performance(message, meta) {
        this.logger.log('performance', message, { ...this.context, ...meta });
    }
    // Métodos especializados
    request(req, res, duration) {
        const meta = {
            method: req.method,
            url: req.url,
            ip: req.ip || req.connection?.remoteAddress,
            userAgent: req.get?.('User-Agent'),
            userId: req.user?.id,
            sessionId: req.session?.id,
            requestId: req.requestId || this.generateRequestId(),
            statusCode: res?.statusCode,
            duration,
            headers: req.headers,
            query: req.query,
            body: req.method !== 'GET' ? this.sanitizeBody(req.body) : undefined,
        };
        if (res?.statusCode >= 400) {
            this.logger.warn(`HTTP ${req.method} ${req.url}`, meta);
        }
        else {
            this.logger.http(`HTTP ${req.method} ${req.url}`, meta);
        }
    }
    response(req, res, duration, data) {
        const meta = {
            method: req.method,
            url: req.url,
            statusCode: res.statusCode,
            duration,
            responseSize: data ? JSON.stringify(data).length : 0,
            userId: req.user?.id,
            requestId: req.requestId,
            data: process.env.LOG_RESPONSE_DATA === 'true' ? data : undefined,
        };
        this.logger.http(`Response ${res.statusCode}`, meta);
    }
    database(operation, table, duration, error) {
        const meta = {
            operation,
            table,
            duration,
            error: error ? {
                message: error.message,
                code: error.code,
                sql: error.sql,
            } : undefined,
        };
        if (error) {
            this.logger.error(`DB ${operation} ${table}`, meta);
        }
        else {
            this.logger.debug(`DB ${operation} ${table}`, meta);
        }
    }
    serviceCall(service, method, duration, error) {
        const meta = {
            service,
            method,
            duration,
            error: error ? {
                message: error.message,
                type: error.type,
                code: error.code,
            } : undefined,
        };
        if (error) {
            this.logger.error(`Service ${service}.${method}`, meta);
        }
        else {
            this.logger.debug(`Service ${service}.${method}`, meta);
        }
    }
    circuitBreaker(service, state, failures) {
        this.logger.warn(`Circuit Breaker ${service}: ${state}`, {
            service,
            state,
            failures,
            threshold: this.context.circuitBreaker?.failureThreshold,
        });
    }
    cache(operation, key, hit, duration) {
        const meta = {
            operation,
            key,
            hit,
            duration,
        };
        this.logger.debug(`Cache ${operation}`, meta);
    }
    // Métodos de contexto
    setContext(context) {
        this.context = { ...this.context, ...context };
        return this;
    }
    setService(service) {
        this.context.service = service;
        return this;
    }
    setUser(userId) {
        this.context.userId = userId;
        return this;
    }
    setRequest(requestId) {
        this.context.requestId = requestId;
        return this;
    }
    child(context = {}) {
        const childLogger = new EnhancedLogger(this.logger);
        childLogger.context = { ...this.context, ...context };
        return childLogger;
    }
    // Utilitários
    generateRequestId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    sanitizeBody(body) {
        if (!body)
            return body;
        const sanitized = { ...body };
        // Remover campos sensíveis
        const sensitiveFields = ['password', 'token', 'secret', 'key', 'credit_card'];
        sensitiveFields.forEach(field => {
            if (sanitized[field]) {
                sanitized[field] = '[REDACTED]';
            }
        });
        // Limitar tamanho se for muito grande
        const bodyStr = JSON.stringify(sanitized);
        if (bodyStr.length > 10000) {
            return { ...sanitized, _truncated: true, _originalSize: bodyStr.length };
        }
        return sanitized;
    }
}
exports.EnhancedLogger = EnhancedLogger;
// Criar instância aprimorada
const enhancedLogger = new EnhancedLogger(Logger);
exports.defaultLogger = enhancedLogger;
exports.default = enhancedLogger;
//# sourceMappingURL=logger.js.map