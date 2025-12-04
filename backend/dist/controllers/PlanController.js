"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlanController = void 0;
const database_1 = __importDefault(require("@/config/database"));
const logger_1 = require("@/utils/logger");
const LogService_1 = require("@/services/LogService");
class PlanController {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
    }
    /**
     * Listar todos os planos de servidor
     */
    async index(req, res) {
        try {
            const sql = `
        SELECT
          id,
          nome,
          codigo_hestiacp,
          espaco,
          memoria_ram_emulador,
          status,
          description,
          price,
          created_at,
          updated_at
        FROM plans
        ORDER BY created_at DESC
      `;
            const plans = await this.db.query(sql);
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
     * Criar novo plano
     */
    async create(req, res) {
        try {
            const { nome, codigo_hestiacp, espaco, memoria_ram_emulador, status = 'ativo', description, price } = req.body;
            // Validar e sanitizar campos obrigatórios
            const sanitizedNome = String(nome || '').trim();
            const sanitizedCodigo = String(codigo_hestiacp || '').trim();
            const sanitizedEspaco = Number(espaco);
            const sanitizedMemoria = Number(memoria_ram_emulador);
            if (!sanitizedNome || !sanitizedCodigo || isNaN(sanitizedEspaco) || sanitizedEspaco <= 0 || isNaN(sanitizedMemoria) || sanitizedMemoria <= 0) {
                res.status(400).json({
                    success: false,
                    message: 'Campos obrigatórios inválidos: nome, codigo_hestiacp, espaco (deve ser > 0), memoria_ram_emulador (deve ser > 0)',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Nota: Permite códigos HestiaCP duplicados, pois diferentes planos
            // podem usar o mesmo package com configurações diferentes (ex: RAM diferente)
            const sql = `
        INSERT INTO plans (
          nome, codigo_hestiacp, espaco, memoria_ram_emulador, status,
          description, price, name, hestia_name, disk_space, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
            const values = [
                sanitizedNome,
                sanitizedCodigo,
                sanitizedEspaco,
                sanitizedMemoria,
                status,
                description || null,
                price || 0,
                sanitizedNome, // name = nome
                sanitizedCodigo, // hestia_name = codigo_hestiacp
                sanitizedEspaco, // disk_space = espaco
                status === 'ativo' ? 1 : 0 // is_active
            ];
            const result = await this.db.query(sql, values);
            const newPlan = await this.db.query('SELECT * FROM plans WHERE id = ?', [result.insertId]);
            // Registrar log de auditoria
            const adminId = req.user?.id || 1;
            await this.logService.logAdminAction(adminId, 'PLAN_CREATED', `Plano "${sanitizedNome}" (${sanitizedCodigo}) criado com sucesso`, newPlan[0].id.toString(), 'medium');
            const response = {
                success: true,
                data: newPlan[0],
                message: 'Plano criado com sucesso',
                timestamp: new Date().toISOString()
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar plano:', error);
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
    async show(req, res) {
        try {
            const { id } = req.params;
            const sql = `
        SELECT
          id,
          nome,
          codigo_hestiacp,
          espaco,
          memoria_ram_emulador,
          status,
          description,
          price,
          created_at,
          updated_at
        FROM plans
        WHERE id = ?
      `;
            const plans = await this.db.query(sql, [id]);
            if (plans.length === 0) {
                res.status(404).json({
                    success: false,
                    message: 'Plano não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const response = {
                success: true,
                data: plans[0],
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
    /**
     * Atualizar plano
     */
    async update(req, res) {
        try {
            const { id } = req.params;
            const { nome, codigo_hestiacp, espaco, memoria_ram_emulador, status, description, price } = req.body;
            // Verificar se plano existe
            const existingPlan = await this.db.query('SELECT id FROM plans WHERE id = ?', [id]);
            if (existingPlan.length === 0) {
                res.status(404).json({
                    success: false,
                    message: 'Plano não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Verificar se código já existe em outro plano
            if (codigo_hestiacp) {
                const codeCheck = await this.db.query('SELECT id FROM plans WHERE codigo_hestiacp = ? AND id != ?', [codigo_hestiacp, id]);
                if (codeCheck.length > 0) {
                    res.status(409).json({
                        success: false,
                        message: 'Já existe outro plano com este código HestiaCP',
                        timestamp: new Date().toISOString()
                    });
                    return;
                }
            }
            // Construir query dinâmica apenas com campos fornecidos
            const updates = [];
            const values = [];
            if (nome !== undefined) {
                updates.push('nome = ?');
                updates.push('name = ?');
                values.push(nome, nome);
            }
            if (codigo_hestiacp !== undefined) {
                updates.push('codigo_hestiacp = ?');
                updates.push('hestia_name = ?');
                values.push(codigo_hestiacp, codigo_hestiacp);
            }
            if (espaco !== undefined) {
                updates.push('espaco = ?');
                updates.push('disk_space = ?');
                values.push(espaco, espaco);
            }
            if (memoria_ram_emulador !== undefined) {
                updates.push('memoria_ram_emulador = ?');
                values.push(memoria_ram_emulador);
            }
            if (status !== undefined) {
                updates.push('status = ?');
                updates.push('is_active = ?');
                values.push(status, status === 'ativo' ? 1 : 0);
            }
            if (description !== undefined) {
                updates.push('description = ?');
                values.push(description);
            }
            if (price !== undefined) {
                updates.push('price = ?');
                values.push(price);
            }
            if (updates.length === 0) {
                res.status(400).json({
                    success: false,
                    message: 'Nenhum campo para atualizar',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            updates.push('updated_at = CURRENT_TIMESTAMP');
            values.push(id);
            const sql = `UPDATE plans SET ${updates.join(', ')} WHERE id = ?`;
            await this.db.query(sql, values);
            // Buscar plano atualizado
            const updatedPlan = await this.db.query('SELECT * FROM plans WHERE id = ?', [id]);
            // Registrar log de auditoria
            const adminId = req.user?.id || 1;
            await this.logService.logAdminAction(adminId, 'PLAN_UPDATED', `Plano "${updatedPlan[0].nome}" (${updatedPlan[0].codigo_hestiacp}) foi atualizado`, updatedPlan[0].id.toString(), 'medium');
            const response = {
                success: true,
                data: updatedPlan[0],
                message: 'Plano atualizado com sucesso',
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar plano:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Excluir plano
     */
    async delete(req, res) {
        try {
            const { id } = req.params;
            // Verificar se plano existe
            const existingPlan = await this.db.query('SELECT id FROM plans WHERE id = ?', [id]);
            if (existingPlan.length === 0) {
                res.status(404).json({
                    success: false,
                    message: 'Plano não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            // Verificar se há servidores usando este plano
            const serversUsingPlan = await this.db.query('SELECT COUNT(*) as count FROM servers WHERE plan_id = ?', [id]);
            if (serversUsingPlan[0].count > 0) {
                res.status(409).json({
                    success: false,
                    message: 'Não é possível excluir o plano pois existem servidores associados a ele',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            await this.db.query('DELETE FROM plans WHERE id = ?', [id]);
            // Registrar log de auditoria
            const adminId = req.user?.id || 1;
            await this.logService.logAdminAction(adminId, 'PLAN_DELETED', `Plano ID ${id} foi excluído`, parseInt(id), undefined);
            const response = {
                success: true,
                message: 'Plano excluído com sucesso',
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao excluir plano:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
}
exports.PlanController = PlanController;
//# sourceMappingURL=PlanController.js.map