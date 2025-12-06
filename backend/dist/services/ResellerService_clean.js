"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResellerService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const LogService_1 = require("./LogService");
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
          name,
          description,
          disk_space,
          emulator_ram as ram_memory,
          price,
          CASE WHEN status IS NOT NULL THEN status ELSE CASE WHEN is_active = 1 THEN 'active' ELSE 'inactive' END END as status,
          created_at,
          updated_at
        FROM plans
        WHERE 1=1
      `;
            const params = [];
            if (activeOnly) {
                sql += ' AND (status = "active" OR (status IS NULL AND is_active = TRUE))';
            }
            sql += ' ORDER BY name ASC';
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                name: row.name,
                disk_space: row.disk_space,
                ram_memory: row.ram_memory || 1024,
                max_hotels: 999, // Ilimitado para planos de admin
                status: row.status === 1 ? 'active' : 'inactive',
                description: row.description,
                price: row.price,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar planos:', error);
            return [];
        }
    }
    /**
     * Buscar plano por ID
     */
    async findById(id) {
        try {
            const sql = `
        SELECT
          id,
          name,
          description,
          disk_space,
          emulator_ram as ram_memory,
          price,
          CASE WHEN status IS NOT NULL THEN status ELSE CASE WHEN is_active = 1 THEN 'active' ELSE 'inactive' END END as status,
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
                name: row.name,
                disk_space: row.disk_space,
                ram_memory: row.ram_memory || 1024,
                max_hotels: 999, // Ilimitado para planos de admin
                status: row.status === 1 ? 'active' : 'inactive',
                description: row.description,
                price: row.price,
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
     * Criar novo plano de revendedor
     */
    async createPlan(planData, createdBy) {
        // Implementação básica
        throw new Error('Método não implementado');
    }
    /**
     * Atualizar plano de revendedor
     */
    async updatePlan(id, updates) {
        // Implementação básica
        throw new Error('Método não implementado');
    }
    /**
     * Deletar plano de revendedor
     */
    async deletePlan(id) {
        // Implementação básica
        throw new Error('Método não implementado');
    }
    /**
     * Criar conta de revendedor
     */
    async createAccount(accountData) {
        // Implementação básica
        throw new Error('Método não implementado');
    }
    /**
     * Buscar conta por ID
     */
    async findAccountById(id) {
        // Implementação básica
        throw new Error('Método não implementado');
    }
    /**
     * Atualizar conta de revendedor
     */
    async updateAccount(id, updates) {
        // Implementação básica
        throw new Error('Método não implementado');
    }
    /**
     * Deletar conta de revendedor
     */
    async deleteAccount(id) {
        // Implementação básica
        throw new Error('Método não implementado');
    }
}
exports.ResellerService = ResellerService;
//# sourceMappingURL=ResellerService_clean.js.map