"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResellerController = void 0;
const ResellerService_1 = require("../services/ResellerService");
const LogService_1 = require("../services/LogService");
const logger_1 = require("../utils/logger");
class ResellerController {
    constructor() {
        this.resellerService = new ResellerService_1.ResellerService();
        this.logService = new LogService_1.LogService();
    }
    // ===== PLANOS =====
    /**
     * Listar planos de revendedor
     */
    async getPlans(req, res) {
        try {
            const activeOnly = req.query.active_only === 'true';
            const plans = await this.resellerService.getPlans(activeOnly);
            const response = {
                success: true,
                data: plans,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar planos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Buscar plano por ID
     */
    async getPlan(req, res) {
        try {
            const { id } = req.params;
            if (!id || isNaN(parseInt(id))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const plan = await this.resellerService.getPlanById(parseInt(id));
            if (!plan) {
                res.status(404).json({
                    success: false,
                    message: 'Plano não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const response = {
                success: true,
                data: plan,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar plano:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    // ===== CONTAS =====
    /**
     * Listar contas de revendedor
     */
    async getAccounts(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 50;
            const result = await this.resellerService.getAccounts(page, limit);
            const response = {
                success: true,
                data: result.accounts,
                pagination: {
                    page: result.page,
                    limit,
                    total: result.total,
                    pages: result.pages,
                    has_next: result.page < result.pages,
                    has_prev: result.page > 1
                },
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar contas:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Buscar conta por ID
     */
    async getAccount(req, res) {
        try {
            const { id } = req.params;
            if (!id || isNaN(parseInt(id))) {
                res.status(400).json({
                    success: false,
                    message: 'ID da conta é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const account = await this.resellerService.getAccountById(parseInt(id));
            if (!account) {
                res.status(404).json({
                    success: false,
                    message: 'Conta não encontrada',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const response = {
                success: true,
                data: account,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar conta:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Criar conta de revendedor
     */
    async createAccount(req, res) {
        try {
            console.log('CREATE ACCOUNT - Request body:', req.body);
            const { username, email, password, plan_id } = req.body;
            // Validações
            if (!username || typeof username !== 'string' || username.trim().length === 0) {
                console.log('CREATE ACCOUNT - Username validation failed');
                res.status(400).json({
                    success: false,
                    message: 'Username é obrigatório',
                    errors: { username: 'Username obrigatório' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!email || typeof email !== 'string' || !email.includes('@')) {
                res.status(400).json({
                    success: false,
                    message: 'Email válido é obrigatório',
                    errors: { email: 'Email inválido' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!password || typeof password !== 'string' || password.length < 6) {
                res.status(400).json({
                    success: false,
                    message: 'Senha deve ter pelo menos 6 caracteres',
                    errors: { password: 'Senha muito curta' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!plan_id || isNaN(parseInt(plan_id))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano é obrigatório e deve ser numérico',
                    errors: { plan_id: 'Plano obrigatório' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const currentUser = req.user;
            if (!currentUser?.id) {
                res.status(401).json({
                    success: false,
                    message: 'Usuário não autenticado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const request = {
                username: username.trim(),
                email: email.trim(),
                password,
                plan_id: parseInt(plan_id),
                created_by: currentUser.id
            };
            console.log('CREATE ACCOUNT - Prepared request:', request);
            console.log('CREATE ACCOUNT - Current user:', currentUser);
            const account = await this.resellerService.createAccount(request);
            // Registrar log de auditoria
            await this.logService.logAdminAction(currentUser.id, 'RESELLER_ACCOUNT_CREATED', `Conta de revendedor "${account.username}" (${account.email}) criada com sucesso`, account.id, undefined);
            const response = {
                success: true,
                message: 'Conta de revendedor criada com sucesso',
                data: {
                    ...account,
                    // Não retornar senha
                },
                timestamp: new Date().toISOString()
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar conta:', error);
            if (error.message.includes('já está em uso') || error.message.includes('Plano inválido')) {
                res.status(409).json({
                    success: false,
                    message: error.message,
                    timestamp: new Date().toISOString()
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Atualizar conta de revendedor
     */
    async updateAccount(req, res) {
        try {
            const { id } = req.params;
            const { username, email, password, plan_id, is_active } = req.body;
            if (!id || isNaN(parseInt(id))) {
                res.status(400).json({
                    success: false,
                    message: 'ID da conta é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const updates = {};
            if (username !== undefined)
                updates.username = username?.trim();
            if (email !== undefined)
                updates.email = email?.trim();
            if (password !== undefined && password)
                updates.password = password;
            if (plan_id !== undefined)
                updates.plan_id = parseInt(plan_id);
            if (is_active !== undefined)
                updates.is_active = is_active === true;
            const account = await this.resellerService.updateAccount(parseInt(id), updates);
            if (!account) {
                res.status(404).json({
                    success: false,
                    message: 'Conta não encontrada',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Registrar log de auditoria
            const adminId = req.user?.id || 1;
            await this.logService.logAdminAction(adminId, 'RESELLER_ACCOUNT_UPDATED', `Conta de revendedor "${account.username}" (${account.email}) foi atualizada`, account.id, undefined);
            const response = {
                success: true,
                message: 'Conta atualizada com sucesso',
                data: account,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar conta:', error);
            if (error.message.includes('não suporta')) {
                res.status(409).json({
                    success: false,
                    message: error.message,
                    timestamp: new Date().toISOString()
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Deletar conta de revendedor
     */
    async deleteAccount(req, res) {
        try {
            const { id } = req.params;
            if (!id || isNaN(parseInt(id))) {
                res.status(400).json({
                    success: false,
                    message: 'ID da conta é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const success = await this.resellerService.deleteAccount(parseInt(id));
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Conta não encontrada',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Registrar log de auditoria
            const adminId = req.user?.id || 1;
            await this.logService.logAdminAction(adminId, 'RESELLER_ACCOUNT_DELETED', `Conta de revendedor ID ${id} foi removida`, parseInt(id), 'high');
            const response = {
                success: true,
                message: 'Conta removida com sucesso',
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar conta:', error);
            if (error.message.includes('possui hotéis ativos')) {
                res.status(409).json({
                    success: false,
                    message: error.message,
                    timestamp: new Date().toISOString()
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    // ===== DASHBOARD REVENDEDOR =====
    /**
     * Dashboard do revendedor
     */
    async getDashboard(req, res) {
        try {
            const currentUser = req.user;
            if (!currentUser?.username) {
                res.status(401).json({
                    success: false,
                    message: 'Usuário não autenticado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const account = await this.resellerService.getAccountByUsername(currentUser.username);
            if (!account) {
                res.status(404).json({
                    success: false,
                    message: 'Conta de revendedor não encontrada',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const limits = await this.resellerService.checkLimits(account.id, 'hotel');
            const response = {
                success: true,
                data: {
                    account,
                    limits,
                    usage_percentage: {
                        hotels: account.plan.max_hotels ? (account.used_hotels / account.plan.max_hotels) * 100 : 0,
                        disk_space: account.plan.disk_space ? (account.used_disk_space / account.plan.disk_space) * 100 : 0,
                        memory: account.plan.ram_memory ? ((account.used_memory || 0) / account.plan.ram_memory) * 100 : 0
                    },
                    memory: {
                        total: account.plan.ram_memory || 0,
                        used: account.used_memory || 0,
                        available: (account.plan.ram_memory || 0) - (account.used_memory || 0)
                    }
                },
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter dashboard:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Verificar limites para criação de hotel
     */
    async checkLimits(req, res) {
        try {
            const { reseller_id } = req.params;
            if (!reseller_id || isNaN(parseInt(reseller_id))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do revendedor é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const limits = await this.resellerService.checkLimits(parseInt(reseller_id), 'hotel');
            const response = {
                success: true,
                data: limits,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar limites:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    // ===== ESTATÍSTICAS =====
    /**
     * Estatísticas dos revendedores
     */
    async getStats(req, res) {
        try {
            const stats = await this.resellerService.getResellerStats(0); // Estatísticas gerais
            const response = {
                success: true,
                data: stats,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    // ===== AUTENTICAÇÃO REVENDEDOR =====
    /**
     * Login de revendedor
     */
    async login(req, res) {
        try {
            const { username, password } = req.body;
            if (!username || !password) {
                res.status(400).json({
                    success: false,
                    message: 'Username e senha são obrigatórios',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const account = await this.resellerService.authenticateReseller(username, password);
            if (!account || !account.is_active) {
                res.status(401).json({
                    success: false,
                    message: 'Credenciais inválidas ou conta inativa',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Aqui você pode gerar um JWT específico para revendedores
            // Por enquanto, retornamos os dados da conta
            const response = {
                success: true,
                message: 'Login realizado com sucesso',
                data: {
                    account,
                    // token: jwtToken // implementar se necessário
                },
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro no login:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    // ===== CRUD DE PLANOS (APENAS ADMIN) =====
    /**
     * Listar todos os planos de revendedor (para admin)
     */
    async getAllPlans(req, res) {
        try {
            console.log('🎯 GET ALL PLANS: Iniciando busca de planos');
            const plans = await this.resellerService.getAllPlans();
            console.log('🎯 GET ALL PLANS: Planos encontrados:', plans.length);
            const response = {
                success: true,
                data: plans,
                timestamp: new Date().toISOString()
            };
            console.log('🎯 GET ALL PLANS: Response final:', response);
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar planos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Criar novo plano de revendedor
     */
    async createPlan(req, res) {
        try {
            const { name, description, max_hotels, disk_space, ram_memory, price } = req.body;
            console.log('🎯 CREATE PLAN - Dados recebidos:', {
                name,
                max_hotels,
                disk_space,
                ram_memory,
                price
            });
            if (!name || max_hotels === undefined || disk_space === undefined || price === undefined) {
                res.status(400).json({
                    success: false,
                    message: 'Campos obrigatórios: name, max_hotels, disk_space, price',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const planData = {
                name: name.trim(),
                description: description ? description.trim() : `Plano ${name.trim()}`,
                max_hotels: Number(max_hotels),
                disk_space: Number(disk_space),
                ram_memory: ram_memory ? Number(ram_memory) : 0,
                price: Number(price)
            };
            const plan = await this.resellerService.createPlanAdmin(planData);
            // Registrar log de auditoria
            const adminId = req.user?.id || 1;
            console.log('🎯 CONTROLLER: Tentando registrar log de criação de plano', {
                adminId,
                planName: plan.name,
                planId: plan.id
            });
            await this.logService.logAdminAction(adminId, 'RESELLER_PLAN_CREATED', `Plano de revendedor "${plan.name}" criado com sucesso`, plan.id, undefined);
            const response = {
                success: true,
                data: plan,
                message: 'Plano criado com sucesso',
                timestamp: new Date().toISOString()
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar plano:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Atualizar plano de revendedor
     */
    async updatePlan(req, res) {
        try {
            const planId = parseInt(req.params.id);
            const { name, description, max_hotels, disk_space, ram_memory, price, status } = req.body;
            console.log('🎯 UPDATE PLAN - Dados recebidos:', {
                planId,
                name,
                max_hotels,
                disk_space,
                ram_memory,
                price,
                status
            });
            if (isNaN(planId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano inválido',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const updateData = {};
            if (name !== undefined)
                updateData.name = name.trim();
            if (description !== undefined)
                updateData.description = description.trim();
            if (max_hotels !== undefined)
                updateData.max_hotels = Number(max_hotels);
            if (disk_space !== undefined)
                updateData.disk_space = Number(disk_space);
            if (ram_memory !== undefined)
                updateData.ram_memory = Number(ram_memory);
            if (price !== undefined)
                updateData.price = Number(price);
            if (status !== undefined)
                updateData.status = status;
            const plan = await this.resellerService.updatePlanAdmin(planId, updateData);
            if (!plan) {
                res.status(404).json({
                    success: false,
                    message: 'Plano não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Registrar log de auditoria
            const adminId = req.user?.id || 1;
            await this.logService.logAdminAction(adminId, 'RESELLER_PLAN_UPDATED', `Plano de revendedor "${plan.name}" foi atualizado`, plan.id, undefined);
            const response = {
                success: true,
                data: plan,
                message: 'Plano atualizado com sucesso',
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar plano:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Deletar plano de revendedor
     */
    async deletePlan(req, res) {
        try {
            const planId = parseInt(req.params.id);
            if (isNaN(planId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano inválido',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const success = await this.resellerService.deletePlanAdmin(planId);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Plano não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Registrar log de auditoria
            const adminId = req.user?.id || 1;
            await this.logService.logAdminAction(adminId, 'RESELLER_PLAN_DELETED', `Plano de revendedor ID ${planId} foi deletado`, planId, undefined);
            const response = {
                success: true,
                message: 'Plano deletado com sucesso',
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar plano:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
}
exports.ResellerController = ResellerController;
//# sourceMappingURL=ResellerController.js.map