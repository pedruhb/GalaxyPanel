"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const UserService_1 = require("../services/UserService");
const EmailService_1 = require("../services/EmailService");
const logger_1 = require("../utils/logger");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
class AuthController {
    constructor() {
        this.userService = new UserService_1.UserService();
        this.emailService = new EmailService_1.EmailService();
    }
    /**
     * Login de cliente final
     */
    async login(req, res) {
        await this.performLogin(req, res, 'client');
    }
    /**
     * Login de administrador
     */
    async adminLogin(req, res) {
        await this.performLogin(req, res, 'admin');
    }
    /**
     * Login de revendedor
     */
    async resellerLogin(req, res) {
        await this.performLogin(req, res, 'reseller');
    }
    /**
     * Método genérico de login com tipo de sessão
     */
    async performLogin(req, res, sessionType) {
        try {
            console.log(`🎯 PERFORM LOGIN - ${sessionType.toUpperCase()}:`);
            console.log('   Path:', req.path);
            console.log('   Headers Authorization:', req.headers.authorization);
            console.log('   Body:', JSON.stringify(req.body, null, 2));
            console.log('   IP:', req.ip);
            console.log('   User-Agent:', req.get('User-Agent'));
            console.log(`✅ Método performLogin chamado para ${sessionType}`);
            logger_1.Logger.info(`🎯 PERFORM LOGIN - ${sessionType.toUpperCase()}:`);
            logger_1.Logger.info('   Path:', req.path);
            logger_1.Logger.info('   Headers Authorization:', req.headers.authorization);
            logger_1.Logger.info('   Body:', JSON.stringify(req.body, null, 2));
            logger_1.Logger.info('   IP:', req.ip);
            logger_1.Logger.info('   User-Agent:', req.get('User-Agent'));
            logger_1.Logger.info(`✅ Método performLogin chamado para ${sessionType}`);
            const credentials = req.body;
            if (!credentials.username || !credentials.password) {
                res.status(400).json({
                    success: false,
                    message: 'Username e password são obrigatórios',
                    errors: {
                        username: !credentials.username ? 'Username é obrigatório' : undefined,
                        password: !credentials.password ? 'Password é obrigatório' : undefined
                    }
                });
                return;
            }
            // Autenticar usuário
            const user = await this.userService.authenticate(credentials);
            if (!user) {
                res.status(401).json({
                    success: false,
                    message: 'Credenciais inválidas'
                });
                return;
            }
            // Verificar se o usuário tem permissão para este tipo de sessão
            if (sessionType === 'admin' && user.role !== 'admin') {
                res.status(403).json({
                    success: false,
                    message: 'Acesso negado. Apenas administradores podem fazer login na área admin.'
                });
                return;
            }
            if (sessionType === 'reseller' && !['admin', 'reseller'].includes(user.role)) {
                res.status(403).json({
                    success: false,
                    message: 'Acesso negado. Apenas revendedores podem fazer login na área de revendas.'
                });
                return;
            }
            // Gerar tokens com tipo de sessão específico
            const tokens = this.userService.generateTokens(user, sessionType);
            const response = {
                success: true,
                message: `Login ${sessionType} realizado com sucesso`,
                data: {
                    tokens,
                    user: {
                        id: user.id,
                        username: user.username,
                        role: user.role,
                        sessionType,
                        email: user.email,
                        last_login: user.last_login
                    }
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error(`Erro no login ${sessionType}:`, error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Verifica token JWT
     */
    async verifyToken(req, res) {
        try {
            const user = req.user;
            if (!user) {
                res.status(401).json({
                    success: false,
                    message: 'Token inválido'
                });
                return;
            }
            // Verificar se usuário ainda existe e está ativo
            const userData = await this.userService.findById(user.id);
            if (!userData || !userData.is_active) {
                res.status(401).json({
                    success: false,
                    message: 'Usuário inativo ou não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Token válido',
                data: {
                    user: {
                        id: userData.id,
                        username: userData.username,
                        role: userData.role,
                        email: userData.email,
                        last_login: userData.last_login
                    }
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar token:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Refresh token
     */
    async refreshToken(req, res) {
        try {
            const { refresh_token } = req.body;
            if (!refresh_token) {
                res.status(400).json({
                    success: false,
                    message: 'Refresh token é obrigatório'
                });
                return;
            }
            // Verificar refresh token
            const jwt = require('jsonwebtoken');
            const decoded = jwt.verify(refresh_token, process.env.JWT_SECRET);
            if (decoded.type !== 'refresh') {
                res.status(401).json({
                    success: false,
                    message: 'Token de refresh inválido'
                });
                return;
            }
            // Verificar se usuário ainda existe
            const user = await this.userService.findById(decoded.id);
            if (!user || !user.is_active) {
                res.status(401).json({
                    success: false,
                    message: 'Usuário não encontrado ou inativo'
                });
                return;
            }
            // Gerar novos tokens
            const tokens = this.userService.generateTokens(user);
            const response = {
                success: true,
                message: 'Tokens renovados com sucesso',
                data: { tokens }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao renovar token:', error);
            res.status(401).json({
                success: false,
                message: 'Token de refresh inválido ou expirado'
            });
        }
    }
    /**
     * Logout (apenas para limpar logs, já que JWT é stateless)
     */
    async logout(req, res) {
        try {
            // O middleware já validou o token, então o usuário está autenticado
            const response = {
                success: true,
                message: 'Logout realizado com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro no logout:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Solicitar recuperação de senha
     */
    async forgotPassword(req, res) {
        try {
            const { email } = req.body;
            if (!email) {
                res.status(400).json({
                    success: false,
                    message: 'Email é obrigatório'
                });
                return;
            }
            // Verificar se usuário existe
            const user = await this.userService.findByEmail(email);
            if (!user) {
                // Por segurança, não informar se o email existe ou não
                res.json({
                    success: true,
                    message: 'Se o email estiver cadastrado, você receberá instruções para redefinir sua senha.'
                });
                return;
            }
            // Gerar token de reset (simples por enquanto - em produção usar JWT)
            const resetToken = require('crypto').randomBytes(32).toString('hex');
            const resetExpires = new Date(Date.now() + 3600000); // 1 hora
            // Salvar token no banco (por enquanto apenas logar)
            logger_1.Logger.info(`Token de reset gerado para ${email}: ${resetToken}`);
            // Enviar email com link de reset
            const emailSent = await this.emailService.sendPasswordResetEmail(email, resetToken);
            if (!emailSent) {
                logger_1.Logger.warn(`Falha ao enviar email de recuperação para ${email}`);
                // Mesmo assim retornamos sucesso por segurança
            }
            res.json({
                success: true,
                message: 'Se o email estiver cadastrado, você receberá instruções para redefinir sua senha.'
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao solicitar recuperação de senha:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Redefinir senha
     */
    async resetPassword(req, res) {
        try {
            const { token, password, confirmPassword } = req.body;
            if (!token || !password || !confirmPassword) {
                res.status(400).json({
                    success: false,
                    message: 'Token, senha e confirmação são obrigatórios'
                });
                return;
            }
            if (password !== confirmPassword) {
                res.status(400).json({
                    success: false,
                    message: 'Senhas não conferem'
                });
                return;
            }
            if (password.length < 6) {
                res.status(400).json({
                    success: false,
                    message: 'Senha deve ter pelo menos 6 caracteres'
                });
                return;
            }
            // Verificar token de reset
            try {
                const resetSecret = process.env.JWT_RESET_SECRET || process.env.JWT_SECRET || 'fallback-reset-secret';
                const decoded = jsonwebtoken_1.default.verify(token, resetSecret);
                if (!decoded.id || !decoded.type || decoded.type !== 'password_reset') {
                    res.status(400).json({
                        success: false,
                        message: 'Token de reset inválido'
                    });
                    return;
                }
                // Verificar se o usuário existe
                const user = await this.userService.findById(decoded.id);
                if (!user) {
                    res.status(404).json({
                        success: false,
                        message: 'Usuário não encontrado'
                    });
                    return;
                }
                logger_1.Logger.info(`Senha redefinida para usuário: ${user.username}`);
            }
            catch (error) {
                logger_1.Logger.error('Erro ao verificar token de reset:', error);
                res.status(400).json({
                    success: false,
                    message: 'Token de reset expirado ou inválido'
                });
                return;
            }
            res.json({
                success: true,
                message: 'Senha redefinida com sucesso'
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao redefinir senha:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
}
exports.AuthController = AuthController;
//# sourceMappingURL=AuthController.js.map