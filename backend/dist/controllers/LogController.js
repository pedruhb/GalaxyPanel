"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LogController = void 0;
const LogService_1 = require("../services/LogService");
const logger_1 = require("../utils/logger");
class LogController {
    constructor() {
        this.logService = new LogService_1.LogService();
    }
    /**
     * Listar logs
     */
    async index(req, res) {
        try {
            const filters = {
                server_id: req.query.server_id ? parseInt(req.query.server_id) : undefined,
                user_id: req.query.user_id ? parseInt(req.query.user_id) : undefined,
                action: req.query.action,
                ip_address: req.query.ip_address,
                date_from: req.query.date_from ? new Date(req.query.date_from) : undefined,
                date_to: req.query.date_to ? new Date(req.query.date_to) : undefined,
                limit: req.query.limit ? parseInt(req.query.limit) : 50,
                offset: req.query.offset ? parseInt(req.query.offset) : 0
            };
            const [logs, total] = await Promise.all([
                this.logService.findLogs(filters),
                this.logService.countLogs(filters)
            ]);
            const response = {
                success: true,
                data: {
                    logs,
                    total,
                    filters,
                    pagination: {
                        limit: filters.limit,
                        offset: filters.offset,
                        has_more: (filters.offset + filters.limit) < total
                    }
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar logs:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Listar logs de admin
     */
    async adminLogs(req, res) {
        try {
            const filters = {
                admin_id: req.query.admin_id ? parseInt(req.query.admin_id) : undefined,
                server_id: req.query.server_id ? parseInt(req.query.server_id) : undefined,
                action: req.query.action,
                ip_address: req.query.ip_address,
                date_from: req.query.date_from ? new Date(req.query.date_from) : undefined,
                date_to: req.query.date_to ? new Date(req.query.date_to) : undefined,
                limit: req.query.limit ? parseInt(req.query.limit) : 50,
                offset: req.query.offset ? parseInt(req.query.offset) : 0
            };
            const [logs, total] = await Promise.all([
                this.logService.findAdminLogs(filters),
                this.logService.countAdminLogs(filters)
            ]);
            const response = {
                success: true,
                data: {
                    logs,
                    total,
                    filters,
                    pagination: {
                        limit: filters.limit,
                        offset: filters.offset,
                        has_more: (filters.offset + filters.limit) < total
                    }
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar logs de admin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Obter estatísticas de logs
     */
    async stats(req, res) {
        try {
            const stats = await this.logService.getLogStats();
            const response = {
                success: true,
                data: stats
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas de logs:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Exportar logs para CSV
     */
    async export(req, res) {
        try {
            const filters = {
                server_id: req.query.server_id ? parseInt(req.query.server_id) : undefined,
                user_id: req.query.user_id ? parseInt(req.query.user_id) : undefined,
                action: req.query.action,
                ip_address: req.query.ip_address,
                date_from: req.query.date_from ? new Date(req.query.date_from) : undefined,
                date_to: req.query.date_to ? new Date(req.query.date_to) : undefined
            };
            const csv = await this.logService.exportLogsToCSV(filters);
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename="logs.csv"');
            res.send(csv);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao exportar logs:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Criar log manualmente
     */
    async create(req, res) {
        try {
            const { server_id, user_id, action, details, ip_address, user_agent } = req.body;
            // Validações
            if (!action?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Ação é obrigatória',
                    errors: { action: 'Ação é obrigatória' }
                });
                return;
            }
            const logData = {
                server_id: server_id ? parseInt(server_id) : undefined,
                user_id: user_id ? parseInt(user_id) : undefined,
                action: action.trim(),
                details: details?.trim(),
                ip_address: ip_address?.trim(),
                user_agent: user_agent?.trim()
            };
            const logId = await this.logService.create(logData);
            const response = {
                success: true,
                message: 'Log criado com sucesso',
                data: { id: logId }
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar log:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Criar log de admin
     */
    async createAdminLog(req, res) {
        try {
            const { admin_id, server_id, action, details, ip_address } = req.body;
            const currentUser = req.user;
            // Se não especificou admin_id, usa o usuário atual
            const finalAdminId = admin_id ? parseInt(admin_id) : currentUser?.id;
            // Validações
            if (!action?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Ação é obrigatória',
                    errors: { action: 'Ação é obrigatória' }
                });
                return;
            }
            const logData = {
                admin_id: finalAdminId,
                server_id: server_id ? parseInt(server_id) : undefined,
                action: action.trim(),
                details: details?.trim(),
                ip_address: ip_address?.trim() || req.ip
            };
            const logId = await this.logService.createAdminLog(logData);
            const response = {
                success: true,
                message: 'Log de admin criado com sucesso',
                data: { id: logId }
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar log de admin:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Limpar logs antigos
     */
    async cleanOldLogs(req, res) {
        try {
            const daysToKeep = req.body.days_to_keep ? parseInt(req.body.days_to_keep) : 90;
            if (daysToKeep < 1 || daysToKeep > 365) {
                res.status(400).json({
                    success: false,
                    message: 'Dias para manter deve ser entre 1 e 365',
                    errors: { days_to_keep: 'Valor deve estar entre 1 e 365' }
                });
                return;
            }
            const deletedCount = await this.logService.cleanOldLogs(daysToKeep);
            const response = {
                success: true,
                message: `${deletedCount} logs antigos removidos`,
                data: { deleted_count: deletedCount }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar logs antigos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar logs por servidor
     */
    async getServerLogs(req, res) {
        try {
            const { serverId } = req.params;
            const serverIdNum = parseInt(serverId);
            if (isNaN(serverIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            const filters = {
                server_id: serverIdNum,
                limit: req.query.limit ? parseInt(req.query.limit) : 100,
                offset: req.query.offset ? parseInt(req.query.offset) : 0
            };
            const [logs, total] = await Promise.all([
                this.logService.findLogs(filters),
                this.logService.countLogs(filters)
            ]);
            const response = {
                success: true,
                data: {
                    server_id: serverIdNum,
                    logs,
                    total
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs do servidor:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar logs por usuário
     */
    async getUserLogs(req, res) {
        try {
            const { userId } = req.params;
            const userIdNum = parseInt(userId);
            if (isNaN(userIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário inválido'
                });
                return;
            }
            const filters = {
                user_id: userIdNum,
                limit: req.query.limit ? parseInt(req.query.limit) : 50,
                offset: req.query.offset ? parseInt(req.query.offset) : 0
            };
            const [logs, total] = await Promise.all([
                this.logService.findLogs(filters),
                this.logService.countLogs(filters)
            ]);
            const response = {
                success: true,
                data: {
                    user_id: userIdNum,
                    logs,
                    total
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs do usuário:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar logs de conversa
     */
    async getConversationLogs(req, res) {
        try {
            const filters = {
                action: 'chat',
                limit: req.query.limit ? parseInt(req.query.limit) : 100,
                offset: req.query.offset ? parseInt(req.query.offset) : 0,
                date_from: req.query.date_from ? new Date(req.query.date_from) : undefined,
                date_to: req.query.date_to ? new Date(req.query.date_to) : undefined
            };
            const [logs, total] = await Promise.all([
                this.logService.findLogs(filters),
                this.logService.countLogs(filters)
            ]);
            const response = {
                success: true,
                data: {
                    logs,
                    total,
                    type: 'conversation'
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs de conversa:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar logs de console
     */
    async getConsoleLogs(req, res) {
        try {
            const filters = {
                action: 'console',
                limit: req.query.limit ? parseInt(req.query.limit) : 200,
                offset: req.query.offset ? parseInt(req.query.offset) : 0,
                date_from: req.query.date_from ? new Date(req.query.date_from) : undefined,
                date_to: req.query.date_to ? new Date(req.query.date_to) : undefined
            };
            const [logs, total] = await Promise.all([
                this.logService.findLogs(filters),
                this.logService.countLogs(filters)
            ]);
            const response = {
                success: true,
                data: {
                    logs,
                    total,
                    type: 'console'
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar logs de console:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
}
exports.LogController = LogController;
//# sourceMappingURL=LogController.js.map