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
exports.UserController = void 0;
const UserService_1 = require("../services/UserService");
const logger_1 = require("../utils/logger");
class UserController {
    constructor() {
        this.userService = new UserService_1.UserService();
    }
    /**
     * Lista todos os usuários
     */
    async index(req, res) {
        try {
            const users = await this.userService.findAll();
            const response = {
                success: true,
                data: users
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar usuários:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Busca usuário por ID
     */
    async show(req, res) {
        try {
            const { id } = req.params;
            const userId = parseInt(id);
            if (isNaN(userId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário inválido'
                });
                return;
            }
            const user = await this.userService.findById(userId);
            if (!user) {
                res.status(404).json({
                    success: false,
                    message: 'Usuário não encontrado'
                });
                return;
            }
            // Remover senha da resposta
            const { senha, ...userWithoutPassword } = user;
            const response = {
                success: true,
                data: userWithoutPassword
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar usuário:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Cria um novo usuário
     */
    async store(req, res) {
        try {
            const data = req.body;
            // Validações
            if (!data.username?.trim() || !data.password?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Username e password são obrigatórios',
                    errors: {
                        username: !data.username?.trim() ? 'Username é obrigatório' : undefined,
                        password: !data.password?.trim() ? 'Password é obrigatório' : undefined
                    }
                });
                return;
            }
            // Validar username
            if (!/^[a-zA-Z0-9_]+$/.test(data.username)) {
                res.status(400).json({
                    success: false,
                    message: 'Username inválido',
                    errors: { username: 'Username deve conter apenas letras, números e underscore' }
                });
                return;
            }
            // Validar email se fornecido
            if (data.email && !/\S+@\S+\.\S+/.test(data.email)) {
                res.status(400).json({
                    success: false,
                    message: 'Email inválido',
                    errors: { email: 'Formato de email inválido' }
                });
                return;
            }
            // Validar role
            if (data.role && !['admin', 'moderator'].includes(data.role)) {
                res.status(400).json({
                    success: false,
                    message: 'Role inválido',
                    errors: { role: 'Role deve ser admin ou moderator' }
                });
                return;
            }
            // Verificar força da senha
            if (data.password.length < 8) {
                res.status(400).json({
                    success: false,
                    message: 'Senha muito fraca',
                    errors: { password: 'Senha deve ter pelo menos 8 caracteres' }
                });
                return;
            }
            const user = await this.userService.create(data);
            // Remover senha da resposta
            const { senha, ...userWithoutPassword } = user;
            const response = {
                success: true,
                message: 'Usuário criado com sucesso',
                data: userWithoutPassword
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar usuário:', error);
            if (error.message === 'Usuário já existe') {
                res.status(409).json({
                    success: false,
                    message: 'Usuário já existe',
                    errors: { username: 'Este username já está em uso' }
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualiza usuário
     */
    async update(req, res) {
        try {
            const { id } = req.params;
            const userId = parseInt(id);
            if (isNaN(userId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário inválido'
                });
                return;
            }
            const data = req.body;
            const user = await this.userService.update(userId, data);
            if (!user) {
                res.status(404).json({
                    success: false,
                    message: 'Usuário não encontrado'
                });
                return;
            }
            // Remover senha da resposta
            const { senha, ...userWithoutPassword } = user;
            const response = {
                success: true,
                message: 'Usuário atualizado com sucesso',
                data: userWithoutPassword
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar usuário:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Remove usuário
     */
    async destroy(req, res) {
        try {
            const { id } = req.params;
            const userId = parseInt(id);
            if (isNaN(userId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário inválido'
                });
                return;
            }
            const deleted = await this.userService.delete(userId);
            if (!deleted) {
                res.status(404).json({
                    success: false,
                    message: 'Usuário não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Usuário removido com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover usuário:', error);
            if (error.message === 'Não é possível remover o último administrador ativo') {
                res.status(400).json({
                    success: false,
                    message: error.message
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Altera senha do usuário
     */
    async changePassword(req, res) {
        try {
            const { id } = req.params;
            const userId = parseInt(id);
            const { newPassword, currentPassword } = req.body;
            if (isNaN(userId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário inválido'
                });
                return;
            }
            if (!newPassword?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Nova senha é obrigatória',
                    errors: { newPassword: 'Nova senha é obrigatória' }
                });
                return;
            }
            if (newPassword.length < 8) {
                res.status(400).json({
                    success: false,
                    message: 'Senha muito fraca',
                    errors: { newPassword: 'Senha deve ter pelo menos 8 caracteres' }
                });
                return;
            }
            // Verificar se o usuário atual tem permissão para alterar esta senha
            const currentUser = req.user;
            if (currentUser.role !== 'admin' && currentUser.id !== userId) {
                res.status(403).json({
                    success: false,
                    message: 'Você não tem permissão para alterar esta senha'
                });
                return;
            }
            // Se não for admin, verificar senha atual
            if (currentUser.role !== 'admin' && currentUser.id === userId) {
                if (!currentPassword?.trim()) {
                    res.status(400).json({
                        success: false,
                        message: 'Senha atual é obrigatória',
                        errors: { currentPassword: 'Senha atual é obrigatória' }
                    });
                    return;
                }
                const user = await this.userService.findById(userId);
                if (!user) {
                    res.status(404).json({
                        success: false,
                        message: 'Usuário não encontrado'
                    });
                    return;
                }
                const isValidCurrentPassword = await Promise.resolve().then(() => __importStar(require('bcrypt'))).then(bcrypt => bcrypt.compare(currentPassword, user.senha));
                if (!isValidCurrentPassword) {
                    res.status(400).json({
                        success: false,
                        message: 'Senha atual incorreta',
                        errors: { currentPassword: 'Senha atual incorreta' }
                    });
                    return;
                }
            }
            const success = await this.userService.changePassword(userId, newPassword);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Usuário não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Senha alterada com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao alterar senha:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Obtém perfil do usuário atual
     */
    async profile(req, res) {
        try {
            const user = req.user;
            if (!user) {
                res.status(401).json({
                    success: false,
                    message: 'Usuário não autenticado'
                });
                return;
            }
            const userData = await this.userService.findById(user.id);
            if (!userData) {
                res.status(404).json({
                    success: false,
                    message: 'Usuário não encontrado'
                });
                return;
            }
            // Remover senha da resposta
            const { senha, ...userWithoutPassword } = userData;
            const response = {
                success: true,
                data: userWithoutPassword
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter perfil:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Obtém estatísticas dos usuários
     */
    async statistics(req, res) {
        try {
            const [userCount, recentLogins] = await Promise.all([
                this.userService.countByRole(),
                this.userService.getRecentLogins(5)
            ]);
            const response = {
                success: true,
                data: {
                    count: userCount,
                    recentLogins: recentLogins.map(user => {
                        const { senha, ...userWithoutPassword } = user;
                        return userWithoutPassword;
                    })
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos usuários:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Obtém permissões do usuário atual
     */
    async permissions(req, res) {
        try {
            const user = req.user;
            if (!user) {
                res.status(401).json({
                    success: false,
                    message: 'Usuário não autenticado'
                });
                return;
            }
            const permissions = await this.userService.getUserPermissions(user.id);
            const response = {
                success: true,
                data: permissions
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter permissões:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
}
exports.UserController = UserController;
//# sourceMappingURL=UserController.js.map