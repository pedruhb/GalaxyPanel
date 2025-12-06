"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resellerRateLimit = exports.heavyOperationRateLimit = exports.createRateLimit = exports.authRateLimit = exports.generalRateLimit = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const logger_1 = require("../utils/logger");
// Rate limiter geral para todas as APIs
exports.generalRateLimit = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 1000, // limite de 1000 requests por janela
    message: {
        success: false,
        message: 'Muitas solicitações. Tente novamente em 15 minutos.',
        error: 'RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger_1.Logger.warn(`Rate limit excedido: ${req.ip} - ${req.method} ${req.path}`);
        res.status(429).json({
            success: false,
            message: 'Muitas solicitações. Tente novamente em 15 minutos.',
            error: 'RATE_LIMIT_EXCEEDED',
            retryAfter: Math.ceil(res.getHeader('Retry-After') / 1000) || 900
        });
    }
});
// Rate limiter mais restritivo para autenticação
exports.authRateLimit = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 5, // limite de 5 tentativas de login por janela
    message: {
        success: false,
        message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
        error: 'AUTH_RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger_1.Logger.warn(`Rate limit de autenticação excedido: ${req.ip}`);
        res.status(429).json({
            success: false,
            message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
            error: 'AUTH_RATE_LIMIT_EXCEEDED',
            retryAfter: 900
        });
    }
});
// Rate limiter para criação de recursos
exports.createRateLimit = (0, express_rate_limit_1.default)({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 20, // limite de 20 criações por hora
    message: {
        success: false,
        message: 'Limite de criação excedido. Tente novamente em 1 hora.',
        error: 'CREATE_RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger_1.Logger.warn(`Rate limit de criação excedido: ${req.ip} - ${req.method} ${req.path}`);
        res.status(429).json({
            success: false,
            message: 'Limite de criação excedido. Tente novamente em 1 hora.',
            error: 'CREATE_RATE_LIMIT_EXCEEDED',
            retryAfter: 3600
        });
    }
});
// Rate limiter para operações pesadas
exports.heavyOperationRateLimit = (0, express_rate_limit_1.default)({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 10, // limite de 10 operações pesadas por hora
    message: {
        success: false,
        message: 'Limite de operações pesadas excedido. Tente novamente em 1 hora.',
        error: 'HEAVY_OPERATION_RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger_1.Logger.warn(`Rate limit de operação pesada excedido: ${req.ip} - ${req.method} ${req.path}`);
        res.status(429).json({
            success: false,
            message: 'Limite de operações pesadas excedido. Tente novamente em 1 hora.',
            error: 'HEAVY_OPERATION_RATE_LIMIT_EXCEEDED',
            retryAfter: 3600
        });
    }
});
// Rate limiter específico para revendedores
exports.resellerRateLimit = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 200, // limite de 200 requests por janela para revendedores
    message: {
        success: false,
        message: 'Muitas solicitações. Tente novamente em 15 minutos.',
        error: 'RESELLER_RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger_1.Logger.warn(`Rate limit de revendedor excedido: ${req.ip} - ${req.method} ${req.path}`);
        res.status(429).json({
            success: false,
            message: 'Muitas solicitações. Tente novamente em 15 minutos.',
            error: 'RESELLER_RATE_LIMIT_EXCEEDED',
            retryAfter: 900
        });
    }
});
//# sourceMappingURL=rateLimiter.js.map