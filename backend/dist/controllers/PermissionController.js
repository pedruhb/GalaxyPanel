"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionController = void 0;
const PermissionService_1 = require("../services/PermissionService");
const logger_1 = require("../utils/logger");
class PermissionController {
    constructor() {
        this.permissionService = new PermissionService_1.PermissionService();
    }
    /**
     * Lista todas as permissões disponíveis
     */
    async index(req, res) {
        try {
            const permissions = this.permissionService.getAllPermissions();
            const groupedPermissions = this.permissionService.groupPermissionsByCategory();
            const response = {
                success: true,
                data: {
                    all: permissions,
                    grouped: groupedPermissions
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar permissões:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Busca permissões de um plano
     */
    async show(req, res) {
        try {
            const { planId } = req.params;
            const planIdNum = parseInt(planId);
            if (isNaN(planIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano inválido'
                });
                return;
            }
            const permissions = await this.permissionService.findByPlanId(planIdNum);
            if (!permissions) {
                res.status(404).json({
                    success: false,
                    message: 'Permissões do plano não encontradas'
                });
                return;
            }
            const response = {
                success: true,
                data: permissions
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar permissões do plano:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualiza permissões de um plano
     */
    async update(req, res) {
        try {
            const { planId } = req.params;
            const planIdNum = parseInt(planId);
            if (isNaN(planIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano inválido'
                });
                return;
            }
            const data = req.body;
            // Validar permissões
            const errors = {};
            Object.keys(data).forEach(permission => {
                if (!this.permissionService.isValidPermission(permission)) {
                    errors[permission] = `Permissão '${permission}' não é válida`;
                }
            });
            if (Object.keys(errors).length > 0) {
                res.status(400).json({
                    success: false,
                    message: 'Permissões inválidas encontradas',
                    errors
                });
                return;
            }
            const permissions = await this.permissionService.updatePlanPermissions(planIdNum, data);
            if (!permissions) {
                res.status(404).json({
                    success: false,
                    message: 'Plano não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Permissões atualizadas com sucesso',
                data: permissions
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar permissões:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Cria permissões padrão para um plano
     */
    async create(req, res) {
        try {
            const { planId } = req.params;
            const planIdNum = parseInt(planId);
            if (isNaN(planIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano inválido'
                });
                return;
            }
            const permissions = await this.permissionService.createDefaultPermissions(planIdNum);
            const response = {
                success: true,
                message: 'Permissões padrão criadas com sucesso',
                data: permissions
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar permissões padrão:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Copia permissões de um plano para outro
     */
    async copy(req, res) {
        try {
            const { fromPlanId, toPlanId } = req.params;
            const fromPlanIdNum = parseInt(fromPlanId);
            const toPlanIdNum = parseInt(toPlanId);
            if (isNaN(fromPlanIdNum) || isNaN(toPlanIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'IDs dos planos inválidos'
                });
                return;
            }
            const success = await this.permissionService.copyPermissions(fromPlanIdNum, toPlanIdNum);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Plano de origem não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: `Permissões copiadas do plano ${fromPlanIdNum} para ${toPlanIdNum}`
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao copiar permissões:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Reseta permissões de um plano
     */
    async reset(req, res) {
        try {
            const { planId } = req.params;
            const planIdNum = parseInt(planId);
            if (isNaN(planIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano inválido'
                });
                return;
            }
            const permissions = await this.permissionService.resetPlanPermissions(planIdNum);
            if (!permissions) {
                res.status(404).json({
                    success: false,
                    message: 'Plano não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Permissões resetadas com sucesso',
                data: permissions
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao resetar permissões:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Exporta permissões de um plano
     */
    async export(req, res) {
        try {
            const { planId } = req.params;
            const planIdNum = parseInt(planId);
            if (isNaN(planIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano inválido'
                });
                return;
            }
            const permissions = await this.permissionService.exportPlanPermissions(planIdNum);
            if (!permissions) {
                res.status(404).json({
                    success: false,
                    message: 'Plano não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                data: permissions
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao exportar permissões:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Importa permissões para um plano
     */
    async import(req, res) {
        try {
            const { planId } = req.params;
            const planIdNum = parseInt(planId);
            const { permissions } = req.body;
            if (isNaN(planIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano inválido'
                });
                return;
            }
            if (!permissions || typeof permissions !== 'object') {
                res.status(400).json({
                    success: false,
                    message: 'Permissões são obrigatórias',
                    errors: { permissions: 'Permissões devem ser um objeto' }
                });
                return;
            }
            // Validar permissões
            const errors = {};
            Object.keys(permissions).forEach(permission => {
                if (!this.permissionService.isValidPermission(permission)) {
                    errors[permission] = `Permissão '${permission}' não é válida`;
                }
            });
            if (Object.keys(errors).length > 0) {
                res.status(400).json({
                    success: false,
                    message: 'Permissões inválidas encontradas',
                    errors
                });
                return;
            }
            const updatedPermissions = await this.permissionService.importPlanPermissions(planIdNum, permissions);
            if (!updatedPermissions) {
                res.status(404).json({
                    success: false,
                    message: 'Plano não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Permissões importadas com sucesso',
                data: updatedPermissions
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao importar permissões:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Conta planos com uma permissão específica
     */
    async countByPermission(req, res) {
        try {
            const { permission } = req.params;
            if (!permission) {
                res.status(400).json({
                    success: false,
                    message: 'Permissão é obrigatória'
                });
                return;
            }
            if (!this.permissionService.isValidPermission(permission)) {
                res.status(400).json({
                    success: false,
                    message: 'Permissão inválida',
                    errors: { permission: `Permissão '${permission}' não é válida` }
                });
                return;
            }
            const count = await this.permissionService.countPlansWithPermission(permission);
            const response = {
                success: true,
                data: { permission, count }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao contar planos com permissão:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
}
exports.PermissionController = PermissionController;
//# sourceMappingURL=PermissionController.js.map