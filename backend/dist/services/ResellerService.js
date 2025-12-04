"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResellerService = void 0;
const database_1 = __importDefault(require("@/config/database"));
const logger_1 = require("@/utils/logger");
const LogService_1 = require("./LogService");
const bcrypt_1 = __importDefault(require("bcrypt"));
class ResellerService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
    }
    /**
     * Listar planos disponíveis (usando tabela plans de administradores)
     */
    async getPlans(activeOnly = false) {
        try {
            let sql = `
        SELECT
          id,
          COALESCE(nome, name) as name,
          description,
          COALESCE(espaco, disk_space) as max_disk_space,
          memoria_ram_emulador as memoria_ram,
          price,
          CASE WHEN status IS NOT NULL THEN status ELSE CASE WHEN is_active = 1 THEN 'ativo' ELSE 'inativo' END END as status,
          created_at,
          updated_at
        FROM plans
        WHERE 1=1
      `;
            const params = [];
            if (activeOnly) {
                sql += ' AND (status = "ativo" OR (status IS NULL AND is_active = TRUE))';
            }
            sql += ' ORDER BY name ASC';
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                nome: row.name,
                espaco: row.max_disk_space,
                memoria_ram: row.memoria_ram || 1024,
                max_servidores: 999, // Ilimitado para planos de admin
                status: row.status,
                description: row.description,
                price: row.price,
                // Campos antigos para compatibilidade
                name: row.name,
                max_hotels: 999,
                max_disk_space: row.max_disk_space,
                is_active: row.status === 'ativo',
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar planos:', error);
            return [];
        }
    }
    /**
     * Buscar plano por ID (da tabela plans)
     */
    async getPlanById(id) {
        try {
            const sql = `
        SELECT
          id,
          COALESCE(nome, name) as name,
          description,
          COALESCE(espaco, disk_space) as max_disk_space,
          memoria_ram_emulador as memoria_ram,
          price,
          CASE WHEN status IS NOT NULL THEN status ELSE CASE WHEN is_active = 1 THEN 'ativo' ELSE 'inativo' END END as status,
          created_at,
          updated_at
        FROM plans
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                nome: row.name,
                espaco: row.max_disk_space,
                memoria_ram: row.memoria_ram || 1024,
                max_servidores: 999, // Ilimitado para planos de admin
                status: row.status,
                description: row.description,
                price: row.price,
                // Campos antigos para compatibilidade
                name: row.name,
                max_hotels: 999,
                max_disk_space: row.max_disk_space,
                is_active: row.status === 'ativo',
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar plano:', error);
            return null;
        }
    }
    /**
     * Buscar plano por nome
     */
    async getPlanByName(name) {
        try {
            const sql = `
        SELECT
          id,
          COALESCE(nome, name) as name,
          description,
          COALESCE(espaco, disk_space) as max_disk_space,
          memoria_ram_emulador as memoria_ram,
          price,
          CASE WHEN status IS NOT NULL THEN status ELSE CASE WHEN is_active = 1 THEN 'ativo' ELSE 'inativo' END END as status,
          created_at,
          updated_at
        FROM plans
        WHERE COALESCE(nome, name) = ?
      `;
            const rows = await this.db.query(sql, [name]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                nome: row.name,
                espaco: row.max_disk_space,
                memoria_ram: row.memoria_ram || 1024,
                max_servidores: 999, // Ilimitado para planos de admin
                status: row.status,
                description: row.description,
                price: row.price,
                // Campos antigos para compatibilidade
                name: row.name,
                max_hotels: 999,
                max_disk_space: row.max_disk_space,
                is_active: row.status === 'ativo',
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar plano por nome:', error);
            return null;
        }
    }
    /**
     * Criar plano de revendedor - DESABILITADO
     * Revendedores não podem criar planos customizados, usam os planos de admin
     */
    async createPlan(request) {
        throw new Error('Revendedores não podem criar planos customizados. Use os planos disponíveis.');
    }
    /**
     * Atualizar plano de revendedor - DESABILITADO
     * Revendedores não podem modificar planos, apenas admins
     */
    async updatePlan(id, updates) {
        throw new Error('Revendedores não podem modificar planos. Apenas administradores podem fazer isso.');
    }
    /**
     * Deletar plano de revendedor - DESABILITADO
     * Revendedores não podem deletar planos, apenas admins
     */
    async deletePlan(id) {
        throw new Error('Revendedores não podem deletar planos. Apenas administradores podem fazer isso.');
    }
    // ===== MÉTODOS ADMIN PARA PLANOS =====
    /**
     * Listar todos os planos de revendedor (admin)
     */
    async getAllPlans() {
        try {
            const sql = `
        SELECT
          id,
          COALESCE(nome, name) as name,
          description,
          max_hotels,
          max_disk_space,
          price,
          is_active,
          created_at,
          updated_at
        FROM reseller_plans
        ORDER BY created_at DESC
      `;
            const rows = await this.db.query(sql);
            return rows.map(row => ({
                id: row.id,
                name: row.name,
                description: row.description,
                max_hotels: row.max_hotels,
                max_disk_space: row.max_disk_space,
                price: row.price,
                is_active: Boolean(row.is_active),
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar planos:', error);
            throw error;
        }
    }
    /**
     * Criar plano de revendedor (admin)
     */
    async createPlanAdmin(request) {
        try {
            // Verificar se já existe um plano com o mesmo nome
            const existingPlan = await this.db.query('SELECT id FROM reseller_plans WHERE name = ?', [request.name]);
            if (existingPlan.length > 0) {
                throw new Error('Já existe um plano com este nome');
            }
            const sql = `
        INSERT INTO reseller_plans (
          name, description, max_hotels, max_disk_space, price, is_active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 1, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                request.name,
                request.description,
                request.max_hotels,
                request.max_disk_space,
                request.price
            ]);
            const planId = result.insertId;
            // Registrar log
            await this.logService.logAdminAction(0, // admin_id será definido pelo contexto
            'RESELLER_PLAN_CREATED', `Plano de revendedor criado: ${request.name} (ID: ${planId})`);
            // Retornar o plano criado
            const newPlan = await this.db.query('SELECT * FROM reseller_plans WHERE id = ?', [planId]);
            return {
                id: newPlan[0].id,
                nome: newPlan[0].name,
                espaco: newPlan[0].max_disk_space,
                memoria_ram: 0, // Campo não usado nos planos de revendedor
                max_servidores: newPlan[0].max_hotels,
                status: Boolean(newPlan[0].is_active) ? 'ativo' : 'inativo',
                description: newPlan[0].description,
                price: newPlan[0].price,
                created_at: new Date(newPlan[0].created_at),
                updated_at: new Date(newPlan[0].updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar plano:', error);
            throw error;
        }
    }
    /**
     * Atualizar plano de revendedor (admin)
     */
    async updatePlanAdmin(id, updates) {
        try {
            // Verificar se o plano existe
            const existingPlan = await this.db.query('SELECT * FROM reseller_plans WHERE id = ?', [id]);
            if (existingPlan.length === 0) {
                return null;
            }
            // Construir query de update dinamicamente
            const updateFields = [];
            const updateValues = [];
            if (updates.name !== undefined) {
                updateFields.push('name = ?');
                updateValues.push(updates.name);
            }
            if (updates.description !== undefined) {
                updateFields.push('description = ?');
                updateValues.push(updates.description);
            }
            if (updates.max_hotels !== undefined) {
                updateFields.push('max_hotels = ?');
                updateValues.push(updates.max_hotels);
            }
            if (updates.max_disk_space !== undefined) {
                updateFields.push('max_disk_space = ?');
                updateValues.push(updates.max_disk_space);
            }
            if (updates.price !== undefined) {
                updateFields.push('price = ?');
                updateValues.push(updates.price);
            }
            if (updates.is_active !== undefined) {
                updateFields.push('is_active = ?');
                updateValues.push(updates.is_active ? 1 : 0);
            }
            if (updateFields.length === 0) {
                throw new Error('Nenhum campo para atualizar');
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE reseller_plans SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            // Registrar log
            await this.logService.logAdminAction(0, 'RESELLER_PLAN_UPDATED', `Plano de revendedor atualizado: ${existingPlan[0].name} (ID: ${id})`);
            // Retornar o plano atualizado
            const updatedPlan = await this.db.query('SELECT * FROM reseller_plans WHERE id = ?', [id]);
            return {
                id: updatedPlan[0].id,
                nome: updatedPlan[0].name,
                espaco: updatedPlan[0].max_disk_space,
                memoria_ram: 0, // Campo não usado nos planos de revendedor
                max_servidores: updatedPlan[0].max_hotels,
                status: Boolean(updatedPlan[0].is_active) ? 'ativo' : 'inativo',
                description: updatedPlan[0].description,
                price: updatedPlan[0].price,
                created_at: new Date(updatedPlan[0].created_at),
                updated_at: new Date(updatedPlan[0].updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar plano:', error);
            throw error;
        }
    }
    /**
     * Deletar plano de revendedor (admin)
     */
    async deletePlanAdmin(id) {
        try {
            // Verificar se o plano existe
            const existingPlan = await this.db.query('SELECT * FROM reseller_plans WHERE id = ?', [id]);
            if (existingPlan.length === 0) {
                return false;
            }
            // Verificar se há contas usando este plano
            const accountsUsingPlan = await this.db.query('SELECT COUNT(*) as count FROM reseller_accounts WHERE plan_id = ?', [id]);
            if (accountsUsingPlan[0].count > 0) {
                throw new Error('Não é possível deletar um plano que está sendo usado por contas de revendedor');
            }
            // Deletar o plano
            await this.db.query('DELETE FROM reseller_plans WHERE id = ?', [id]);
            // Registrar log
            await this.logService.logAdminAction(0, 'RESELLER_PLAN_DELETED', `Plano de revendedor deletado: ${existingPlan[0].name} (ID: ${id})`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar plano:', error);
            throw error;
        }
    }
    /**
     * Listar contas de revendedor
     */
    async getAccounts(page = 1, limit = 50) {
        try {
            const offset = (page - 1) * limit;
            // Contar total
            const countSql = 'SELECT COUNT(*) as total FROM reseller_accounts';
            const countRows = await this.db.query(countSql);
            const total = countRows[0].total;
            // Buscar contas
            const sql = `
        SELECT
          ra.id, ra.username, ra.email, ra.plan_id, ra.used_hotels, ra.used_disk_space,
          ra.is_active, ra.created_by, ra.created_at, ra.updated_at,
          rp.name as plan_name, rp.description as plan_description, rp.max_hotels,
          rp.max_disk_space, rp.price, rp.is_active as plan_active
        FROM reseller_accounts ra
        LEFT JOIN reseller_plans rp ON ra.plan_id = rp.id
        ORDER BY ra.created_at DESC
        LIMIT ? OFFSET ?
      `;
            const rows = await this.db.query(sql, [limit, offset]);
            const accounts = rows.map(row => ({
                id: row.id,
                username: row.username,
                email: row.email,
                plan_id: row.plan_id,
                user_id: row.user_id || row.created_by || 1,
                plan: {
                    id: row.plan_id,
                    nome: row.plan_name,
                    espaco: row.max_disk_space,
                    memoria_ram: row.memoria_ram || 1024,
                    max_servidores: row.max_hotels,
                    status: row.plan_active === 1 ? 'ativo' : 'inativo',
                    description: row.plan_description,
                    price: row.price,
                    // Campos antigos para compatibilidade
                    name: row.plan_name,
                    max_hotels: row.max_hotels,
                    max_disk_space: row.max_disk_space,
                    is_active: row.plan_active === 1,
                    created_at: new Date(), // Não temos essa info na query
                    updated_at: new Date()
                },
                used_hotels: row.used_hotels,
                used_disk_space: row.used_disk_space,
                is_active: row.is_active === 1,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
            return {
                accounts,
                total,
                page,
                pages: Math.ceil(total / limit)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar contas de revendedor:', error);
            return { accounts: [], total: 0, page: 1, pages: 0 };
        }
    }
    /**
     * Buscar conta de revendedor por ID
     */
    async getAccountById(id) {
        try {
            const sql = `
        SELECT
          ra.id, ra.username, ra.email, ra.plan_id, ra.used_hotels, ra.used_disk_space,
          ra.is_active, ra.created_by, ra.created_at, ra.updated_at,
          rp.name as plan_name, rp.description as plan_description, rp.max_hotels,
          rp.max_disk_space, rp.price, rp.is_active as plan_active
        FROM reseller_accounts ra
        LEFT JOIN reseller_plans rp ON ra.plan_id = rp.id
        WHERE ra.id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                username: row.username,
                email: row.email,
                plan_id: row.plan_id,
                user_id: row.user_id || row.created_by || 1,
                plan: {
                    id: row.plan_id,
                    nome: row.plan_name,
                    espaco: row.max_disk_space,
                    memoria_ram: row.memoria_ram || 1024,
                    max_servidores: row.max_hotels,
                    status: row.plan_active === 1 ? 'ativo' : 'inativo',
                    description: row.plan_description,
                    price: row.price,
                    // Campos antigos para compatibilidade
                    name: row.plan_name,
                    max_hotels: row.max_hotels,
                    max_disk_space: row.max_disk_space,
                    is_active: row.plan_active === 1,
                    created_at: new Date(),
                    updated_at: new Date()
                },
                used_hotels: row.used_hotels,
                used_disk_space: row.used_disk_space,
                used_memory: row.used_memory || 0,
                is_active: row.is_active === 1,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar conta de revendedor:', error);
            return null;
        }
    }
    /**
     * Buscar revendas ativas
     */
    async getActiveResellers() {
        try {
            const sql = `
        SELECT
          ra.id, ra.username, ra.email, ra.plan_id, ra.used_hotels, ra.used_disk_space,
          ra.is_active, ra.created_by, ra.created_at, ra.updated_at,
          rp.name as plan_name, rp.description as plan_description, rp.max_hotels,
          rp.max_disk_space, rp.price, rp.is_active as plan_active
        FROM reseller_accounts ra
        LEFT JOIN reseller_plans rp ON ra.plan_id = rp.id
        WHERE ra.is_active = 1
        ORDER BY ra.created_at DESC
      `;
            const rows = await this.db.query(sql);
            return rows.map(row => ({
                id: row.id,
                username: row.username,
                email: row.email,
                plan_id: row.plan_id,
                user_id: row.user_id || row.created_by || 1,
                used_hotels: row.used_hotels,
                used_disk_space: row.used_disk_space,
                used_memory: row.used_memory || 0,
                is_active: row.is_active === 1,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at),
                plan: {
                    id: row.plan_id,
                    nome: row.plan_name,
                    description: row.plan_description,
                    max_hotels: row.max_hotels,
                    max_disk_space: row.max_disk_space,
                    price: row.price,
                    status: row.plan_active === 1 ? 'ativo' : 'inativo',
                    is_active: row.plan_active === 1,
                    created_at: row.created_at,
                    updated_at: row.updated_at
                }
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar revendas ativas:', error);
            return [];
        }
    }
    /**
     * Buscar conta de revendedor por username
     */
    async getAccountByUsername(username) {
        try {
            const sql = `
        SELECT
          ra.id, ra.username, ra.email, ra.plan_id, ra.used_hotels, ra.used_disk_space,
          ra.is_active, ra.created_by, ra.created_at, ra.updated_at,
          rp.name as plan_name, rp.description as plan_description, rp.max_hotels,
          rp.max_disk_space, rp.price, rp.is_active as plan_active
        FROM reseller_accounts ra
        LEFT JOIN reseller_plans rp ON ra.plan_id = rp.id
        WHERE ra.username = ?
      `;
            const rows = await this.db.query(sql, [username]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                username: row.username,
                email: row.email,
                plan_id: row.plan_id,
                user_id: row.user_id || row.created_by || 1,
                plan: {
                    id: row.plan_id,
                    nome: row.plan_name,
                    espaco: row.max_disk_space,
                    memoria_ram: row.memoria_ram || 1024,
                    max_servidores: row.max_hotels,
                    status: row.plan_active === 1 ? 'ativo' : 'inativo',
                    description: row.plan_description,
                    price: row.price,
                    // Campos antigos para compatibilidade
                    name: row.plan_name,
                    max_hotels: row.max_hotels,
                    max_disk_space: row.max_disk_space,
                    is_active: row.plan_active === 1,
                    created_at: new Date(),
                    updated_at: new Date()
                },
                used_hotels: row.used_hotels,
                used_disk_space: row.used_disk_space,
                used_memory: row.used_memory || 0,
                is_active: row.is_active === 1,
                created_by: row.created_by,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar conta de revendedor por username:', error);
            return null;
        }
    }
    /**
     * Criar conta de revendedor
     */
    async createAccount(request, createdBy) {
        try {
            // Validar dados
            if (!request.username || request.username.trim().length === 0) {
                throw new Error('Username é obrigatório');
            }
            if (!request.email || !request.email.includes('@')) {
                throw new Error('Email válido é obrigatório');
            }
            if (!request.password || request.password.length < 6) {
                throw new Error('Senha deve ter pelo menos 6 caracteres');
            }
            // Verificar se username já existe
            const existing = await this.getAccountByUsername(request.username);
            if (existing) {
                throw new Error('Username já está em uso');
            }
            // Verificar se plano existe e está ativo
            const plan = await this.getPlanById(request.plan_id);
            if (!plan || !plan.is_active) {
                throw new Error('Plano inválido ou inativo');
            }
            // Hash da senha
            const hashedPassword = await bcrypt_1.default.hash(request.password, 12);
            const sql = `
        INSERT INTO reseller_accounts (username, email, password, plan_id, used_hotels, used_disk_space, used_memory, is_active, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, 0, 0, 0, TRUE, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                request.username.trim(),
                request.email.trim(),
                hashedPassword,
                request.plan_id,
                createdBy
            ]);
            const accountId = result.insertId;
            logger_1.Logger.info(`Conta de revendedor criada: ${request.username} (ID: ${accountId})`);
            // Registrar log
            await this.logService.logResellerAction(accountId, 'ACCOUNT_CREATED', `Conta de revendedor criada: ${request.username} (Plano: ${plan.name})`, undefined);
            const account = await this.getAccountById(accountId);
            if (!account) {
                throw new Error('Erro ao recuperar conta criada');
            }
            return account;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar conta de revendedor:', error);
            throw error;
        }
    }
    /**
     * Atualizar conta de revendedor
     */
    async updateAccount(id, updates) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (updates.email !== undefined) {
                if (!updates.email.includes('@')) {
                    throw new Error('Email válido é obrigatório');
                }
                updateFields.push('email = ?');
                updateValues.push(updates.email.trim());
            }
            if (updates.plan_id !== undefined) {
                // Verificar se plano existe e está ativo
                const plan = await this.getPlanById(updates.plan_id);
                if (!plan || !plan.is_active) {
                    throw new Error('Plano inválido ou inativo');
                }
                // Verificar se mudança não viola limites atuais
                const account = await this.getAccountById(id);
                if (account && plan.max_hotels !== undefined && account.used_hotels > plan.max_hotels) {
                    throw new Error('Novo plano não suporta a quantidade atual de hotéis');
                }
                updateFields.push('plan_id = ?');
                updateValues.push(updates.plan_id);
            }
            if (updates.is_active !== undefined) {
                updateFields.push('is_active = ?');
                updateValues.push(updates.is_active ? 1 : 0);
            }
            if (updateFields.length === 0) {
                return await this.getAccountById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE reseller_accounts SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            const account = await this.getAccountById(id);
            if (account) {
                logger_1.Logger.info(`Conta de revendedor atualizada: ${account.username} (ID: ${id})`);
                // Registrar log
                await this.logService.logResellerAction(account.id, 'ACCOUNT_UPDATED', `Conta de revendedor atualizada: ${account.username}`, undefined);
            }
            return account;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar conta de revendedor:', error);
            throw error;
        }
    }
    /**
     * Deletar conta de revendedor
     */
    async deleteAccount(id) {
        try {
            const account = await this.getAccountById(id);
            if (!account) {
                return false;
            }
            // Verificar se tem hotéis ativos
            if (account.used_hotels > 0) {
                throw new Error('Não é possível deletar revendedor que possui hotéis ativos');
            }
            // Deletar da tabela de usuários do painel
            await this.db.query('DELETE FROM users WHERE username = ?', [account.username]);
            // Deletar conta de revendedor
            await this.db.query('DELETE FROM reseller_accounts WHERE id = ?', [id]);
            logger_1.Logger.info(`Conta de revendedor removida: ${account.username} (ID: ${id})`);
            // Registrar log
            await this.logService.logResellerAction(account.id, 'ACCOUNT_DELETED', `Conta de revendedor removida: ${account.username}`, undefined);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar conta de revendedor:', error);
            throw error;
        }
    }
    /**
     * Verificar limites do revendedor (usando planos de admin)
     */
    async checkLimits(resellerId) {
        try {
            const account = await this.getAccountById(resellerId);
            if (!account) {
                throw new Error('Revendedor não encontrado');
            }
            // Para planos de admin, não há limite de hotéis (max_hotels = 999 significa ilimitado)
            const maxHotels = (account.plan.max_hotels || 0) >= 999 ? Infinity : (account.plan.max_hotels || 0);
            const remaining_hotels = maxHotels - account.used_hotels;
            const remaining_disk_space = (account.plan.max_disk_space || 0) - account.used_disk_space;
            // Calcular limite de RAM baseado no plano (memoria_ram do plano representa RAM total disponível)
            const total_memory = account.plan.memoria_ram || 0;
            const remaining_memory = total_memory - (account.used_memory || 0);
            return {
                can_create_hotel: account.is_active && remaining_hotels > 0 && remaining_disk_space > 0 && remaining_memory > 0,
                remaining_hotels: remaining_hotels === Infinity ? 999 : remaining_hotels,
                remaining_disk_space,
                remaining_memory,
                plan: account.plan
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar limites do revendedor:', error);
            throw error;
        }
    }
    /**
     * Atualizar uso do revendedor
     */
    async updateUsage(resellerId, diskSpaceUsed) {
        try {
            const account = await this.getAccountById(resellerId);
            if (!account) {
                return;
            }
            // Contar hotéis ativos
            const sql = 'SELECT COUNT(*) as count FROM servers WHERE client_email = ? AND blocked = "no"';
            const result = await this.db.query(sql, [account.username]);
            const activeHotels = result[0].count;
            // Atualizar uso
            await this.db.query('UPDATE reseller_accounts SET used_hotels = ?, used_disk_space = ?, updated_at = NOW() WHERE id = ?', [activeHotels, diskSpaceUsed, resellerId]);
            logger_1.Logger.info(`Uso do revendedor atualizado: ${account.username} - Hotéis: ${activeHotels}, Disco: ${diskSpaceUsed}MB`);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar uso do revendedor:', error);
            throw error;
        }
    }
    /**
     * Obter estatísticas dos revendedores
     */
    async getResellerStats() {
        try {
            // Estatísticas gerais
            const plansStats = await this.db.query(`
        SELECT
          COUNT(*) as total_plans,
          SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_plans
        FROM reseller_plans
      `);
            const resellersStats = await this.db.query(`
        SELECT
          COUNT(*) as total_resellers,
          SUM(CASE WHEN ra.is_active = 1 THEN 1 ELSE 0 END) as active_resellers,
          SUM(ra.used_hotels) as total_hotels_created,
          SUM(ra.used_disk_space) as total_disk_used
        FROM reseller_accounts ra
      `);
            // Uso por plano (usando tabela plans)
            const plansUsage = await this.db.query(`
        SELECT p.nome as name, COUNT(ra.id) as count
        FROM plans p
        LEFT JOIN reseller_accounts ra ON p.id = ra.plan_id
        GROUP BY p.id, p.nome
      `);
            const plansUsageMap = {};
            plansUsage.forEach(row => {
                plansUsageMap[row.name] = row.count;
            });
            return {
                total_plans: plansStats[0].total_plans || 0,
                active_plans: plansStats[0].active_plans || 0,
                total_resellers: resellersStats[0].total_resellers || 0,
                active_resellers: resellersStats[0].active_resellers || 0,
                total_hotels_created: resellersStats[0].total_hotels_created || 0,
                total_disk_used: resellersStats[0].total_disk_used || 0,
                plans_usage: plansUsageMap
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos revendedores:', error);
            return {
                total_plans: 0,
                active_plans: 0,
                total_resellers: 0,
                active_resellers: 0,
                total_hotels_created: 0,
                total_disk_used: 0,
                plans_usage: {}
            };
        }
    }
    /**
     * Suspender conta de revendedor
     */
    async suspendAccount(resellerId) {
        try {
            const sql = 'UPDATE reseller_accounts SET is_active = FALSE, updated_at = NOW() WHERE id = ?';
            const result = await this.db.query(sql, [resellerId]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Conta de revendedor suspensa: ${resellerId}`);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao suspender conta de revendedor:', error);
            throw error;
        }
    }
    /**
     * Reativar conta de revendedor
     */
    async unsuspendAccount(resellerId) {
        try {
            const sql = 'UPDATE reseller_accounts SET is_active = TRUE, updated_at = NOW() WHERE id = ?';
            const result = await this.db.query(sql, [resellerId]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Conta de revendedor reativada: ${resellerId}`);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao reativar conta de revendedor:', error);
            throw error;
        }
    }
    /**
     * Encerrar conta de revendedor
     */
    async terminateAccount(resellerId) {
        try {
            // Primeiro suspender todos os servidores do revendedor
            const serversSql = 'UPDATE servers SET blocked = "yes", updated_at = NOW() WHERE reseller_id = ?';
            await this.db.query(serversSql, [resellerId]);
            // Depois marcar a conta como inativa
            const sql = 'UPDATE reseller_accounts SET is_active = FALSE, updated_at = NOW() WHERE id = ?';
            const result = await this.db.query(sql, [resellerId]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Conta de revendedor encerrada: ${resellerId}`);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao encerrar conta de revendedor:', error);
            throw error;
        }
    }
    /**
     * Alterar plano de revendedor
     */
    async changePlan(resellerId, newPlanId) {
        try {
            // Verificar se o plano existe
            const plan = await this.getPlanById(newPlanId);
            if (!plan) {
                throw new Error('Plano não encontrado');
            }
            const sql = 'UPDATE reseller_accounts SET plan_id = ?, updated_at = NOW() WHERE id = ?';
            const result = await this.db.query(sql, [newPlanId, resellerId]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Plano de revendedor alterado: ${resellerId} -> Plano ${newPlanId}`);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao alterar plano de revendedor:', error);
            throw error;
        }
    }
    /**
     * Autenticar revendedor
     */
    async authenticateReseller(username, password) {
        try {
            // Buscar conta de revendedor diretamente
            const sql = `
        SELECT ra.*, rp.name as plan_name, rp.max_hotels, rp.max_disk_space, rp.price
        FROM reseller_accounts ra
        JOIN reseller_plans rp ON ra.plan_id = rp.id
        WHERE ra.username = ? AND ra.is_active = TRUE
      `;
            const rows = await this.db.query(sql, [username]);
            if (rows.length === 0) {
                return null;
            }
            const account = rows[0];
            // Verificar senha
            const passwordMatch = await bcrypt_1.default.compare(password, account.password);
            if (!passwordMatch) {
                return null;
            }
            // Atualizar último login
            await this.db.query('UPDATE reseller_accounts SET last_login = NOW() WHERE id = ?', [account.id]);
            return {
                id: account.id,
                username: account.username,
                email: account.email,
                plan_id: account.plan_id,
                user_id: account.user_id || account.created_by || 1,
                plan: {
                    id: account.plan_id,
                    nome: account.plan_name,
                    espaco: account.max_disk_space,
                    memoria_ram: account.memoria_ram || 1024,
                    max_servidores: account.max_hotels,
                    status: account.is_active ? 'ativo' : 'inativo',
                    description: account.description,
                    price: account.price,
                    // Campos antigos para compatibilidade
                    name: account.plan_name,
                    max_hotels: account.max_hotels,
                    max_disk_space: account.max_disk_space,
                    is_active: account.is_active,
                    created_at: account.created_at,
                    updated_at: account.updated_at
                },
                used_hotels: account.used_hotels,
                used_disk_space: account.used_disk_space,
                used_memory: account.used_memory || 0,
                is_active: account.is_active,
                created_by: account.created_by,
                created_at: account.created_at,
                updated_at: account.updated_at
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao autenticar revendedor:', error);
            return null;
        }
    }
}
exports.ResellerService = ResellerService;
//# sourceMappingURL=ResellerService.js.map