"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireActiveUser = exports.requireAnyPermission = exports.requireAdmin = exports.requirePermission = exports.requireResellerSession = exports.requireAdminSession = exports.requireClientSession = exports.requireSessionType = exports.loadPermissions = exports.authenticateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../config");
const logger_1 = require("../utils/logger");
const UserService_1 = require("../services/UserService");
const userService = new UserService_1.UserService();
/**
 * Middleware de autenticação JWT
 */
const authenticateToken = (req, res, next) => {
    console.log('🔐 AUTH MIDDLEWARE - Path:', req.path, 'Method:', req.method);
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    console.log('🔐 AUTH MIDDLEWARE - Token present:', !!token);
    if (!token) {
        console.log('❌ AUTH FAILED - No token provided');
        res.status(401).json({
            success: false,
            message: 'Token de autenticação não fornecido'
        });
        return;
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token, config_1.config.jwtSecret);
        // Verificar se é um access token
        if (decoded.type !== 'access') {
            res.status(403).json({
                success: false,
                message: 'Tipo de token inválido'
            });
            return;
        }
        req.user = {
            id: decoded.id,
            username: decoded.username,
            role: decoded.role,
            sessionType: decoded.sessionType || 'client'
        };
        next();
    }
    catch (error) {
        logger_1.Logger.error('Erro na verificação do token:', error);
        res.status(403).json({
            success: false,
            message: 'Token inválido ou expirado'
        });
    }
};
exports.authenticateToken = authenticateToken;
/**
 * Middleware para carregar permissões do usuário
 */
const loadPermissions = async (req, res, next) => {
    if (!req.user) {
        next();
        return;
    }
    try {
        const permissions = await userService.getUserPermissions(req.user.id);
        req.user.permissions = permissions;
        next();
    }
    catch (error) {
        logger_1.Logger.error('Erro ao carregar permissões:', error);
        res.status(500).json({
            success: false,
            message: 'Erro ao carregar permissões'
        });
    }
};
exports.loadPermissions = loadPermissions;
/**
 * Middleware para verificar tipo de sessão específica
 */
const requireSessionType = (sessionType) => {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({
                success: false,
                message: 'Usuário não autenticado'
            });
            return;
        }
        if (req.user.sessionType !== sessionType) {
            res.status(403).json({
                success: false,
                message: `Acesso negado. Esta rota requer sessão do tipo: ${sessionType}`
            });
            return;
        }
        next();
    };
};
exports.requireSessionType = requireSessionType;
/**
 * Middleware para sessões de cliente final
 */
exports.requireClientSession = (0, exports.requireSessionType)('client');
/**
 * Middleware para sessões de administrador
 */
const requireAdminSession = (req, res, next) => {
    console.log('👑 ADMIN SESSION CHECK - User:', req.user?.username, 'SessionType:', req.user?.sessionType);
    if (req.user?.sessionType !== 'admin') {
        console.log('❌ ADMIN SESSION FAILED - Session type:', req.user?.sessionType);
        res.status(403).json({
            success: false,
            message: 'Acesso negado. Esta rota requer sessão de administrador'
        });
        return;
    }
    console.log('✅ ADMIN SESSION PASSED');
    next();
};
exports.requireAdminSession = requireAdminSession;
/**
 * Middleware para sessões de revendedor
 */
exports.requireResellerSession = (0, exports.requireSessionType)('reseller');
/**
 * Middleware para verificar permissões específicas
 */
const requirePermission = (permission) => {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({
                success: false,
                message: 'Usuário não autenticado'
            });
            return;
        }
        // Admin tem todas as permissões
        if (req.user.role === 'admin') {
            next();
            return;
        }
        // Verificar permissão específica
        if (!req.user.permissions || req.user.permissions[permission] !== true) {
            res.status(403).json({
                success: false,
                message: `Acesso negado. Permissão '${permission}' requerida.`
            });
            return;
        }
        next();
    };
};
exports.requirePermission = requirePermission;
/**
 * Middleware para usuários admin
 */
const requireAdmin = (req, res, next) => {
    if (!req.user) {
        res.status(401).json({
            success: false,
            message: 'Usuário não autenticado'
        });
        return;
    }
    if (req.user.role !== 'admin') {
        res.status(403).json({
            success: false,
            message: 'Acesso negado. Privilégios de administrador requeridos.'
        });
        return;
    }
    next();
};
exports.requireAdmin = requireAdmin;
/**
 * Middleware para verificar múltiplas permissões (OR)
 */
const requireAnyPermission = (...permissions) => {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({
                success: false,
                message: 'Usuário não autenticado'
            });
            return;
        }
        // Admin tem todas as permissões
        if (req.user.role === 'admin') {
            next();
            return;
        }
        // Verificar se tem pelo menos uma das permissões
        const hasPermission = permissions.some(permission => req.user.permissions && req.user.permissions[permission] === true);
        if (!hasPermission) {
            res.status(403).json({
                success: false,
                message: `Acesso negado. Uma das seguintes permissões é requerida: ${permissions.join(', ')}`
            });
            return;
        }
        next();
    };
};
exports.requireAnyPermission = requireAnyPermission;
/**
 * Middleware para verificar se usuário está ativo
 */
const requireActiveUser = async (req, res, next) => {
    if (!req.user) {
        next();
        return;
    }
    try {
        const user = await userService.findById(req.user.id);
        if (!user || !user.is_active) {
            res.status(403).json({
                success: false,
                message: 'Conta desativada. Entre em contato com o administrador.'
            });
            return;
        }
        next();
    }
    catch (error) {
        logger_1.Logger.error('Erro ao verificar status do usuário:', error);
        res.status(500).json({
            success: false,
            message: 'Erro interno do servidor'
        });
    }
};
exports.requireActiveUser = requireActiveUser;
//# sourceMappingURL=auth.js.map