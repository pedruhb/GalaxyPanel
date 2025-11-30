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
exports.WHMCSController = void 0;
const UserService_1 = require("@/services/UserService");
const ResellerService_1 = require("@/services/ResellerService");
const ServerService_1 = require("@/services/ServerService");
const logger_1 = require("@/utils/logger");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
class WHMCSController {
    constructor() {
        this.userService = new UserService_1.UserService();
        this.resellerService = new ResellerService_1.ResellerService();
        this.serverService = new ServerService_1.ServerService();
    }
    // Middleware para autenticação da API WHMCS
    async authenticateAPI(req, res, next) {
        try {
            const apiKey = req.headers['x-api-key'];
            const timestamp = req.headers['x-api-timestamp'];
            const signature = req.headers['x-api-signature'];
            if (!apiKey || !timestamp || !signature) {
                return res.status(401).json({
                    success: false,
                    message: 'Missing API authentication headers'
                });
            }
            // Verificar se a timestamp não é muito antiga (5 minutos de tolerância)
            const requestTime = parseInt(timestamp);
            const currentTime = Math.floor(Date.now() / 1000);
            const timeDiff = Math.abs(currentTime - requestTime);
            if (timeDiff > 300) { // 5 minutos
                return res.status(401).json({
                    success: false,
                    message: 'Request timestamp is too old'
                });
            }
            // Verificar assinatura HMAC
            const crypto = await Promise.resolve().then(() => __importStar(require('crypto')));
            const expectedSignature = crypto.default
                .createHmac('sha256', process.env.WHMCS_API_SECRET || '')
                .update(timestamp + req.method + req.path)
                .digest('hex');
            if (signature !== expectedSignature) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid API signature'
                });
            }
            // Verificar API key
            if (apiKey !== (process.env.WHMCS_API_KEY || '')) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid API key'
                });
            }
            next();
        }
        catch (error) {
            logger_1.Logger.error('WHMCS API authentication error:', error);
            res.status(500).json({
                success: false,
                message: 'Authentication error'
            });
        }
    }
    async createAccount(req, res) {
        try {
            const accountData = req.body;
            // Validar dados obrigatórios
            if (!accountData.username || !accountData.email || !accountData.plan) {
                res.status(400).json({
                    success: false,
                    message: 'Missing required fields: username, email, plan'
                });
                return;
            }
            // Buscar plano de revendedor
            const plan = await this.resellerService.getPlanByName(accountData.plan);
            if (!plan) {
                res.status(400).json({
                    success: false,
                    message: `Reseller plan "${accountData.plan}" not found`
                });
                return;
            }
            // Gerar senha aleatória
            const password = this.generateRandomPassword();
            // Criar conta de revendedor
            const resellerAccount = await this.resellerService.createAccount({
                username: accountData.username,
                email: accountData.email,
                password: password,
                plan_id: plan.id,
                created_by: 1, // Admin WHMCS
                metadata: {
                    whmcs_service_id: accountData.service_id,
                    domain: accountData.domain,
                    firstname: accountData.firstname,
                    lastname: accountData.lastname,
                    companyname: accountData.companyname,
                    max_users: accountData.max_users
                }
            }, 1);
            // Criar servidor automaticamente
            const server = await this.serverService.create({
                hotel_name: `${accountData.firstname}'s Hotel`,
                username: accountData.username,
                client_email: accountData.email,
                hotel_url: `https://${accountData.domain}`,
                password: this.generateRandomPassword(),
                plan_id: 1,
                reseller_id: resellerAccount.id
            });
            logger_1.Logger.info(`WHMCS account created: ${accountData.username} (${resellerAccount.id})`);
            res.json({
                success: true,
                message: 'Account created successfully',
                data: {
                    account_id: resellerAccount.id,
                    server_id: server.id,
                    hotel_name: server.hotel_name,
                    domain: accountData.domain,
                    login_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reseller/login`,
                    hotel_url: `https://${accountData.domain}/client`,
                    username: accountData.username,
                    temp_password: password // Em produção, enviar por email
                }
            });
        }
        catch (error) {
            logger_1.Logger.error('WHMCS create account error:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to create account'
            });
        }
    }
    async suspendAccount(req, res) {
        try {
            const { accountId } = req.params;
            await this.resellerService.suspendAccount(parseInt(accountId));
            logger_1.Logger.info(`WHMCS account suspended: ${accountId}`);
            res.json({
                success: true,
                message: 'Account suspended successfully'
            });
        }
        catch (error) {
            logger_1.Logger.error('WHMCS suspend account error:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to suspend account'
            });
        }
    }
    async unsuspendAccount(req, res) {
        try {
            const { accountId } = req.params;
            await this.resellerService.unsuspendAccount(parseInt(accountId));
            logger_1.Logger.info(`WHMCS account unsuspended: ${accountId}`);
            res.json({
                success: true,
                message: 'Account unsuspended successfully'
            });
        }
        catch (error) {
            logger_1.Logger.error('WHMCS unsuspend account error:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to unsuspend account'
            });
        }
    }
    async terminateAccount(req, res) {
        try {
            const { accountId } = req.params;
            await this.resellerService.terminateAccount(parseInt(accountId));
            logger_1.Logger.info(`WHMCS account terminated: ${accountId}`);
            res.json({
                success: true,
                message: 'Account terminated successfully'
            });
        }
        catch (error) {
            logger_1.Logger.error('WHMCS terminate account error:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to terminate account'
            });
        }
    }
    async changePackage(req, res) {
        try {
            const { accountId } = req.params;
            const { plan, max_users } = req.body;
            if (!plan) {
                res.status(400).json({
                    success: false,
                    message: 'Plan name is required'
                });
                return;
            }
            // Buscar novo plano
            const newPlan = await this.resellerService.getPlanByName(plan);
            if (!newPlan) {
                res.status(400).json({
                    success: false,
                    message: `Plan "${plan}" not found`
                });
                return;
            }
            // Atualizar plano da conta
            await this.resellerService.changePlan(parseInt(accountId), newPlan.id);
            // Atualizar servidor se necessário
            if (max_users) {
                await this.serverService.updateServer(parseInt(accountId), {
                    max_users: max_users
                });
            }
            logger_1.Logger.info(`WHMCS account plan changed: ${accountId} -> ${plan}`);
            res.json({
                success: true,
                message: 'Package changed successfully'
            });
        }
        catch (error) {
            logger_1.Logger.error('WHMCS change package error:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to change package'
            });
        }
    }
    async getAccountStatus(req, res) {
        try {
            const { accountId } = req.params;
            const account = await this.resellerService.getAccountById(parseInt(accountId));
            if (!account) {
                res.status(404).json({
                    success: false,
                    message: 'Account not found'
                });
                return;
            }
            // Buscar servidor associado
            const servers = await this.serverService.getServersByOwner(account.id, 'reseller');
            const server = servers[0]; // Assume o primeiro servidor
            res.json({
                success: true,
                data: {
                    account_id: account.id,
                    username: account.username,
                    email: account.email,
                    status: account.is_active ? 'active' : 'suspended',
                    plan: account.plan?.name,
                    hotel_name: server?.hotel_name,
                    domain: server?.domain,
                    max_users: server?.max_users,
                    created_at: account.created_at.toISOString(),
                    servers_count: servers.servers?.length || 0
                }
            });
        }
        catch (error) {
            logger_1.Logger.error('WHMCS get account status error:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to get account status'
            });
        }
    }
    async getUsageStats(req, res) {
        try {
            const { accountId } = req.params;
            // Buscar estatísticas de uso (simulado por enquanto)
            const stats = {
                disk_usage: 0, // MB
                disk_limit: 1000, // MB
                bandwidth_usage: 0, // GB
                bandwidth_limit: 50, // GB
                active_users: 0,
                total_users: 0
            };
            res.json({
                success: true,
                data: stats
            });
        }
        catch (error) {
            logger_1.Logger.error('WHMCS get usage stats error:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to get usage stats'
            });
        }
    }
    async generateLoginToken(req, res) {
        try {
            const { accountId } = req.params;
            // Gerar token JWT temporário para login
            const token = jsonwebtoken_1.default.sign({
                account_id: accountId,
                type: 'reseller_login',
                exp: Math.floor(Date.now() / 1000) + (15 * 60) // 15 minutos
            }, process.env.JWT_SECRET || 'fallback_secret');
            res.json({
                success: true,
                data: {
                    token: token,
                    expires_in: 900 // 15 minutos em segundos
                }
            });
        }
        catch (error) {
            logger_1.Logger.error('WHMCS generate login token error:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to generate login token'
            });
        }
    }
    async generateAdminLoginToken(req, res) {
        try {
            // Gerar token JWT temporário para login de admin
            const token = jsonwebtoken_1.default.sign({
                type: 'admin_login',
                exp: Math.floor(Date.now() / 1000) + (15 * 60) // 15 minutos
            }, process.env.JWT_SECRET || 'fallback_secret');
            res.json({
                success: true,
                data: {
                    token: token,
                    expires_in: 900 // 15 minutos em segundos
                }
            });
        }
        catch (error) {
            logger_1.Logger.error('WHMCS generate admin login token error:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Failed to generate admin login token'
            });
        }
    }
    generateRandomPassword(length = 12) {
        const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        let password = '';
        for (let i = 0; i < length; i++) {
            password += charset.charAt(Math.floor(Math.random() * charset.length));
        }
        return password;
    }
}
exports.WHMCSController = WHMCSController;
//# sourceMappingURL=WHMCSController.js.map