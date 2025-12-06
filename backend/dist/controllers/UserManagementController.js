"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserManagementController = void 0;
const UserManagementService_1 = require("../services/UserManagementService");
const logger_1 = require("../utils/logger");
class UserManagementController {
    constructor() {
        this.userService = new UserManagementService_1.UserManagementService();
    }
    /**
     * Buscar usuário
     */
    async findUser(req, res) {
        try {
            const { identifier } = req.params;
            if (!identifier || identifier.trim().length === 0) {
                res.status(400).json({
                    success: false,
                    message: 'Identificador do usuário é obrigatório',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const user = await this.userService.findUser(identifier.trim());
            if (!user) {
                res.status(404).json({
                    success: false,
                    message: 'Usuário não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const response = {
                success: true,
                data: user,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar usuário:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Listar usuários
     */
    async listUsers(req, res) {
        try {
            const filters = {
                online: req.query.online === 'true' ? true : req.query.online === 'false' ? false : undefined,
                rank_min: req.query.rank_min ? parseInt(req.query.rank_min) : undefined,
                rank_max: req.query.rank_max ? parseInt(req.query.rank_max) : undefined,
                credits_min: req.query.credits_min ? parseInt(req.query.credits_min) : undefined,
                credits_max: req.query.credits_max ? parseInt(req.query.credits_max) : undefined,
                search: req.query.search,
                page: parseInt(req.query.page) || 1,
                limit: parseInt(req.query.limit) || 50
            };
            const result = await this.userService.listUsers(filters);
            const response = {
                success: true,
                data: result.users,
                pagination: {
                    page: result.page,
                    limit: filters.limit || 50,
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
            logger_1.Logger.error('Erro ao listar usuários:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Atualizar usuário
     */
    async updateUser(req, res) {
        try {
            const { userId } = req.params;
            const { motto, credits, diamonds, duckets, rank, home_room } = req.body;
            if (!userId || isNaN(parseInt(userId))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const updates = {};
            if (motto !== undefined) {
                if (typeof motto !== 'string' || motto.length > 100) {
                    res.status(400).json({
                        success: false,
                        message: 'Motto deve ser uma string com no máximo 100 caracteres',
                        errors: { motto: 'Motto inválido' },
                        timestamp: new Date().toISOString()
                    });
                    return;
                }
                updates.motto = motto.trim();
            }
            if (credits !== undefined) {
                if (isNaN(parseInt(credits)) || parseInt(credits) < 0) {
                    res.status(400).json({
                        success: false,
                        message: 'Créditos devem ser um número não negativo',
                        errors: { credits: 'Valor inválido' },
                        timestamp: new Date().toISOString()
                    });
                    return;
                }
                updates.credits = parseInt(credits);
            }
            if (diamonds !== undefined) {
                if (isNaN(parseInt(diamonds)) || parseInt(diamonds) < 0) {
                    res.status(400).json({
                        success: false,
                        message: 'Diamantes devem ser um número não negativo',
                        errors: { diamonds: 'Valor inválido' },
                        timestamp: new Date().toISOString()
                    });
                    return;
                }
                updates.diamonds = parseInt(diamonds);
            }
            if (duckets !== undefined) {
                if (isNaN(parseInt(duckets)) || parseInt(duckets) < 0) {
                    res.status(400).json({
                        success: false,
                        message: 'Duckets devem ser um número não negativo',
                        errors: { duckets: 'Valor inválido' },
                        timestamp: new Date().toISOString()
                    });
                    return;
                }
                updates.duckets = parseInt(duckets);
            }
            if (rank !== undefined) {
                if (isNaN(parseInt(rank)) || parseInt(rank) < 1) {
                    res.status(400).json({
                        success: false,
                        message: 'Rank deve ser um número maior que 0',
                        errors: { rank: 'Valor inválido' },
                        timestamp: new Date().toISOString()
                    });
                    return;
                }
                updates.rank = parseInt(rank);
            }
            if (home_room !== undefined) {
                if (home_room !== null && (isNaN(parseInt(home_room)) || parseInt(home_room) < 1)) {
                    res.status(400).json({
                        success: false,
                        message: 'Quarto inicial deve ser um número maior que 0 ou null',
                        errors: { home_room: 'Valor inválido' },
                        timestamp: new Date().toISOString()
                    });
                    return;
                }
                updates.home_room = home_room ? parseInt(home_room) : undefined;
            }
            const user = await this.userService.updateUser(parseInt(userId), updates);
            if (!user) {
                res.status(404).json({
                    success: false,
                    message: 'Usuário não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const response = {
                success: true,
                message: 'Usuário atualizado com sucesso',
                data: user,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar usuário:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Obter inventário do usuário
     */
    async getUserInventory(req, res) {
        try {
            const { userId } = req.params;
            const type = req.query.type;
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 50;
            if (!userId || isNaN(parseInt(userId))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (type && !['furni', 'badge', 'pet', 'bot'].includes(type)) {
                res.status(400).json({
                    success: false,
                    message: 'Tipo deve ser: furni, badge, pet ou bot',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const result = await this.userService.getUserInventory(parseInt(userId), type, page, limit);
            const response = {
                success: true,
                data: result.items,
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
            logger_1.Logger.error('Erro ao obter inventário do usuário:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Dar item ao usuário
     */
    async giveItem(req, res) {
        try {
            const { userId } = req.params;
            const { item_id, item_name, type, amount } = req.body;
            if (!userId || isNaN(parseInt(userId))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!item_id || isNaN(parseInt(item_id))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do item é obrigatório e deve ser numérico',
                    errors: { item_id: 'ID do item obrigatório' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!item_name || typeof item_name !== 'string' || item_name.trim().length === 0) {
                res.status(400).json({
                    success: false,
                    message: 'Nome do item é obrigatório',
                    errors: { item_name: 'Nome do item obrigatório' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!['furni', 'badge', 'pet', 'bot'].includes(type)) {
                res.status(400).json({
                    success: false,
                    message: 'Tipo deve ser: furni, badge, pet ou bot',
                    errors: { type: 'Tipo inválido' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const itemAmount = amount ? parseInt(amount) : 1;
            if (itemAmount < 1) {
                res.status(400).json({
                    success: false,
                    message: 'Quantidade deve ser maior que 0',
                    errors: { amount: 'Quantidade inválida' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            await this.userService.giveItemToUser(parseInt(userId), parseInt(item_id), item_name.trim(), type, itemAmount);
            const response = {
                success: true,
                message: `Item ${item_name} x${itemAmount} dado ao usuário com sucesso`,
                timestamp: new Date().toISOString()
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao dar item ao usuário:', error);
            if (error.message.includes('já possui')) {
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
     * Remover item do usuário
     */
    async removeItem(req, res) {
        try {
            const { userId } = req.params;
            const { item_id, type, amount } = req.body;
            if (!userId || isNaN(parseInt(userId))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!item_id || isNaN(parseInt(item_id))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do item é obrigatório e deve ser numérico',
                    errors: { item_id: 'ID do item obrigatório' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!['furni', 'badge', 'pet', 'bot'].includes(type)) {
                res.status(400).json({
                    success: false,
                    message: 'Tipo deve ser: furni, badge, pet ou bot',
                    errors: { type: 'Tipo inválido' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const itemAmount = amount ? parseInt(amount) : undefined;
            await this.userService.removeItemFromUser(parseInt(userId), parseInt(item_id), type, itemAmount);
            const response = {
                success: true,
                message: 'Item removido do usuário com sucesso',
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover item do usuário:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Listar staff
     */
    async getStaff(req, res) {
        try {
            const onlineOnly = req.query.online_only === 'true';
            const staff = await this.userService.getStaff(onlineOnly);
            const response = {
                success: true,
                data: staff,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar staff:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Listar quartos
     */
    async getRooms(req, res) {
        try {
            const filters = {
                owner_id: req.query.owner_id ? parseInt(req.query.owner_id) : undefined,
                category: req.query.category ? parseInt(req.query.category) : undefined,
                search: req.query.search,
                page: parseInt(req.query.page) || 1,
                limit: parseInt(req.query.limit) || 50
            };
            const result = await this.userService.getRooms(filters);
            const response = {
                success: true,
                data: result.rooms,
                pagination: {
                    page: result.page,
                    limit: filters.limit || 50,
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
            logger_1.Logger.error('Erro ao listar quartos:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Atualizar quarto
     */
    async updateRoom(req, res) {
        try {
            const { roomId } = req.params;
            const { name, description, users_max, password, allow_pets, allow_pets_eat, allow_walkthrough, allow_hide_walls, chat_mode, chat_speed } = req.body;
            if (!roomId || isNaN(parseInt(roomId))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do quarto é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const updates = {};
            if (name !== undefined)
                updates.name = name?.trim();
            if (description !== undefined)
                updates.description = description?.trim();
            if (users_max !== undefined)
                updates.users_max = parseInt(users_max);
            if (password !== undefined)
                updates.password = password?.trim();
            if (allow_pets !== undefined)
                updates.allow_pets = allow_pets === true;
            if (allow_pets_eat !== undefined)
                updates.allow_pets_eat = allow_pets_eat === true;
            if (allow_walkthrough !== undefined)
                updates.allow_walkthrough = allow_walkthrough === true;
            if (allow_hide_walls !== undefined)
                updates.allow_hide_walls = allow_hide_walls === true;
            if (chat_mode !== undefined)
                updates.chat_mode = parseInt(chat_mode);
            if (chat_speed !== undefined)
                updates.chat_speed = parseInt(chat_speed);
            const room = await this.userService.updateRoom(parseInt(roomId), updates);
            if (!room) {
                res.status(404).json({
                    success: false,
                    message: 'Quarto não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const response = {
                success: true,
                message: 'Quarto atualizado com sucesso',
                data: room,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar quarto:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Estatísticas dos usuários
     */
    async getUserStats(req, res) {
        try {
            const stats = await this.userService.getUserStats();
            const response = {
                success: true,
                data: stats,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos usuários:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Kick usuário do quarto
     */
    async kickUserFromRoom(req, res) {
        try {
            const { userId, roomId } = req.params;
            const { reason } = req.body;
            if (!userId || isNaN(parseInt(userId))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!roomId || isNaN(parseInt(roomId))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do quarto é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            await this.userService.kickUserFromRoom(parseInt(userId), parseInt(roomId), reason?.trim());
            const response = {
                success: true,
                message: 'Usuário kickado do quarto com sucesso',
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao kickar usuário do quarto:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Banir usuário do quarto
     */
    async banUserFromRoom(req, res) {
        try {
            const { userId, roomId } = req.params;
            const { reason } = req.body;
            if (!userId || isNaN(parseInt(userId))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do usuário é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!roomId || isNaN(parseInt(roomId))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do quarto é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            await this.userService.banUserFromRoom(parseInt(userId), parseInt(roomId), reason?.trim());
            const response = {
                success: true,
                message: 'Usuário banido do quarto com sucesso',
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao banir usuário do quarto:', error);
            if (error.message.includes('já está banido')) {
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
}
exports.UserManagementController = UserManagementController;
//# sourceMappingURL=UserManagementController.js.map