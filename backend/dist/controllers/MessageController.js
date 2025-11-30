"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageController = void 0;
const MessageService_1 = require("@/services/MessageService");
const logger_1 = require("@/utils/logger");
class MessageController {
    constructor() {
        this.messageService = new MessageService_1.MessageService();
    }
    /**
     * Listar mensagens para administradores
     */
    async index(req, res) {
        try {
            const page = req.query.page ? parseInt(req.query.page) : 1;
            const limit = req.query.limit ? parseInt(req.query.limit) : 25;
            const target = req.query.target;
            const messages = await this.messageService.getMessages(page, limit, target);
            const response = {
                success: true,
                data: {
                    messages: messages.messages,
                    pagination: messages.pagination
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar mensagens:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Criar nova mensagem
     */
    async create(req, res) {
        try {
            const { title, content, target, active } = req.body;
            const adminId = req.user.id;
            // Validações
            if (!title?.trim() || !content?.trim() || !target) {
                res.status(400).json({
                    success: false,
                    message: 'Título, conteúdo e destinatário são obrigatórios'
                });
                return;
            }
            const message = await this.messageService.createMessage({
                title: title.trim(),
                content: content.trim(),
                target,
                active: active !== false,
                created_by: adminId
            });
            const response = {
                success: true,
                message: 'Mensagem criada com sucesso',
                data: { message }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar mensagem:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualizar mensagem
     */
    async update(req, res) {
        try {
            const messageId = parseInt(req.params.id);
            const { title, content, target, active } = req.body;
            if (isNaN(messageId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da mensagem inválido'
                });
                return;
            }
            const message = await this.messageService.updateMessage(messageId, {
                title: title?.trim(),
                content: content?.trim(),
                target,
                active
            });
            if (!message) {
                res.status(404).json({
                    success: false,
                    message: 'Mensagem não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Mensagem atualizada com sucesso',
                data: { message }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar mensagem:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Excluir mensagem
     */
    async delete(req, res) {
        try {
            const messageId = parseInt(req.params.id);
            if (isNaN(messageId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da mensagem inválido'
                });
                return;
            }
            const deleted = await this.messageService.deleteMessage(messageId);
            if (!deleted) {
                res.status(404).json({
                    success: false,
                    message: 'Mensagem não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Mensagem excluída com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao excluir mensagem:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Ativar/desativar mensagem
     */
    async toggleActive(req, res) {
        try {
            const messageId = parseInt(req.params.id);
            if (isNaN(messageId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da mensagem inválido'
                });
                return;
            }
            const message = await this.messageService.toggleMessageActive(messageId);
            if (!message) {
                res.status(404).json({
                    success: false,
                    message: 'Mensagem não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                message: `Mensagem ${message.active ? 'ativada' : 'desativada'} com sucesso`,
                data: { message }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao alterar status da mensagem:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
}
exports.MessageController = MessageController;
//# sourceMappingURL=MessageController.js.map