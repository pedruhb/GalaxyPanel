"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const LogService_1 = require("./LogService");
class MessageService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
    }
    /**
     * Buscar mensagens com paginação
     */
    async getMessages(page = 1, limit = 25, target) {
        try {
            const offset = (page - 1) * limit;
            // Construir query base
            let whereClause = '';
            let params = [];
            if (target && target !== 'all') {
                whereClause = 'WHERE target = ?';
                params.push(target);
            }
            // Contar total
            const countResult = await this.db.query(`SELECT COUNT(*) as total FROM admin_messages ${whereClause}`, params);
            const total = countResult[0]?.total || 0;
            // Buscar mensagens
            const messages = await this.db.query(`SELECT * FROM admin_messages ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
            console.log('DEBUG: Messages found:', messages.length);
            const totalPages = Math.ceil(total / limit);
            return {
                messages: messages.map(msg => ({
                    id: msg.id,
                    title: msg.title,
                    content: msg.content,
                    target: msg.target,
                    active: Boolean(msg.active),
                    created_by: msg.created_by,
                    created_at: new Date(msg.created_at),
                    updated_at: new Date(msg.updated_at)
                })),
                pagination: {
                    page,
                    limit,
                    total,
                    pages: totalPages,
                    has_next: page < totalPages,
                    has_prev: page > 1
                }
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar mensagens:', error);
            return {
                messages: [],
                pagination: {
                    page,
                    limit,
                    total: 0,
                    pages: 0,
                    has_next: false,
                    has_prev: false
                }
            };
        }
    }
    /**
     * Criar nova mensagem
     */
    async createMessage(data) {
        try {
            const result = await this.db.query(`INSERT INTO admin_messages (title, content, target, active, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, NOW(), NOW())`, [data.title, data.content, data.target, data.active, data.created_by]);
            const insertId = result.insertId;
            // Buscar a mensagem criada
            const messages = await this.db.query('SELECT * FROM admin_messages WHERE id = ?', [insertId]);
            const message = messages[0];
            logger_1.Logger.info(`Mensagem criada: ${message.title} (ID: ${message.id})`);
            return {
                id: message.id,
                title: message.title,
                content: message.content,
                target: message.target,
                active: Boolean(message.active),
                created_by: message.created_by,
                created_at: new Date(message.created_at),
                updated_at: new Date(message.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar mensagem:', error);
            throw error;
        }
    }
    /**
     * Atualizar mensagem
     */
    async updateMessage(id, data) {
        try {
            const updates = [];
            const values = [];
            if (data.title !== undefined) {
                updates.push('title = ?');
                values.push(data.title);
            }
            if (data.content !== undefined) {
                updates.push('content = ?');
                values.push(data.content);
            }
            if (data.target !== undefined) {
                updates.push('target = ?');
                values.push(data.target);
            }
            if (data.active !== undefined) {
                updates.push('active = ?');
                values.push(data.active);
            }
            if (updates.length === 0) {
                throw new Error('Nenhum campo para atualizar');
            }
            updates.push('updated_at = NOW()');
            values.push(id);
            await this.db.query(`UPDATE admin_messages SET ${updates.join(', ')} WHERE id = ?`, values);
            // Buscar mensagem atualizada
            const messages = await this.db.query('SELECT * FROM admin_messages WHERE id = ?', [id]);
            if (messages.length === 0) {
                return null;
            }
            const message = messages[0];
            logger_1.Logger.info(`Mensagem atualizada: ${message.title} (ID: ${message.id})`);
            return {
                id: message.id,
                title: message.title,
                content: message.content,
                target: message.target,
                active: Boolean(message.active),
                created_by: message.created_by,
                created_at: new Date(message.created_at),
                updated_at: new Date(message.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar mensagem:', error);
            throw error;
        }
    }
    /**
     * Excluir mensagem
     */
    async deleteMessage(id) {
        try {
            const result = await this.db.query('DELETE FROM admin_messages WHERE id = ?', [id]);
            const affectedRows = result.affectedRows;
            if (affectedRows > 0) {
                logger_1.Logger.info(`Mensagem excluída (ID: ${id})`);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao excluir mensagem:', error);
            throw error;
        }
    }
    /**
     * Ativar/desativar mensagem
     */
    async toggleMessageActive(id) {
        try {
            // Primeiro buscar o status atual
            const messages = await this.db.query('SELECT active FROM admin_messages WHERE id = ?', [id]);
            if (messages.length === 0) {
                return null;
            }
            const currentActive = Boolean(messages[0].active);
            const newActive = !currentActive;
            // Atualizar status
            await this.db.query('UPDATE admin_messages SET active = ?, updated_at = NOW() WHERE id = ?', [newActive, id]);
            // Buscar mensagem atualizada
            const updatedMessages = await this.db.query('SELECT * FROM admin_messages WHERE id = ?', [id]);
            const message = updatedMessages[0];
            logger_1.Logger.info(`Mensagem ${newActive ? 'ativada' : 'desativada'}: ${message.title} (ID: ${message.id})`);
            // Registrar log de auditoria
            await this.logService.logAdminAction(message.created_by, // admin que criou a mensagem
            newActive ? 'MESSAGE_ACTIVATED' : 'MESSAGE_DEACTIVATED', `Mensagem "${message.title}" foi ${newActive ? 'ativada' : 'desativada'}`, message.id.toString(), 'medium');
            return {
                id: message.id,
                title: message.title,
                content: message.content,
                target: message.target,
                active: Boolean(message.active),
                created_by: message.created_by,
                created_at: new Date(message.created_at),
                updated_at: new Date(message.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao alterar status da mensagem:', error);
            throw error;
        }
    }
    /**
     * Buscar mensagem por ID
     */
    async getMessageById(id) {
        try {
            const messages = await this.db.query('SELECT * FROM admin_messages WHERE id = ?', [id]);
            if (messages.length === 0) {
                return null;
            }
            const message = messages[0];
            return {
                id: message.id,
                title: message.title,
                content: message.content,
                target: message.target,
                active: Boolean(message.active),
                created_by: message.created_by,
                created_at: new Date(message.created_at),
                updated_at: new Date(message.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar mensagem por ID:', error);
            return null;
        }
    }
}
exports.MessageService = MessageService;
//# sourceMappingURL=MessageService.js.map