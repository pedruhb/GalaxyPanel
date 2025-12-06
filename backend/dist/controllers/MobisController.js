"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MobisController = void 0;
const MobisService_1 = require("../services/MobisService");
const logger_1 = require("../utils/logger");
class MobisController {
    constructor() {
        this.mobisService = new MobisService_1.MobisService();
    }
    /**
     * Listar mobis
     */
    async index(req, res) {
        try {
            const filters = {
                type: req.query.type,
                rare: req.query.rare === 'true' ? true : req.query.rare === 'false' ? false : undefined,
                search: req.query.search,
                page: parseInt(req.query.page) || 1,
                limit: parseInt(req.query.limit) || 50
            };
            const result = await this.mobisService.findAll(filters);
            const response = {
                success: true,
                data: result.items,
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
            logger_1.Logger.error('Erro ao listar mobis:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Buscar mobi por ID
     */
    async show(req, res) {
        try {
            const { id } = req.params;
            if (!id) {
                res.status(400).json({
                    success: false,
                    message: 'ID do mobi é obrigatório',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const item = await this.mobisService.findById(id);
            if (!item) {
                res.status(404).json({
                    success: false,
                    message: 'Mobi não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const response = {
                success: true,
                data: item,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar mobi:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Criar mobi
     */
    async create(req, res) {
        try {
            const { item_id, item_name, public_name, sprite_id, width, height, length, stack_height, allow_stack, allow_sit, allow_lay, allow_walk, allow_gift, allow_trade, allow_recycle, allow_marketplace, allow_inventory_stack, type, interaction_type, interaction_modes_count, vending_ids, multiheight, customparams, effect_id_male, effect_id_female, clothing_on_walk, rare, can_stand_on } = req.body;
            // Validações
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
            if (!public_name || typeof public_name !== 'string' || public_name.trim().length === 0) {
                res.status(400).json({
                    success: false,
                    message: 'Nome público é obrigatório',
                    errors: { public_name: 'Nome público obrigatório' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!sprite_id || isNaN(parseInt(sprite_id))) {
                res.status(400).json({
                    success: false,
                    message: 'Sprite ID é obrigatório e deve ser numérico',
                    errors: { sprite_id: 'Sprite ID obrigatório' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            if (!type || !['s', 'i', 'e', 'h', 'v', 'b', 'r'].includes(type)) {
                res.status(400).json({
                    success: false,
                    message: 'Tipo deve ser: s, i, e, h, v, b ou r',
                    errors: { type: 'Tipo inválido' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const request = {
                item_id: parseInt(item_id),
                item_name: item_name.trim(),
                public_name: public_name.trim(),
                sprite_id: parseInt(sprite_id),
                width: width ? parseInt(width) : 1,
                height: height ? parseInt(height) : 1,
                length: length ? parseInt(length) : 1,
                stack_height: stack_height ? parseInt(stack_height) : 1,
                allow_stack: allow_stack === true,
                allow_sit: allow_sit === true,
                allow_lay: allow_lay === true,
                allow_walk: allow_walk === true,
                allow_gift: allow_gift === true,
                allow_trade: allow_trade === true,
                allow_recycle: allow_recycle === true,
                allow_marketplace: allow_marketplace === true,
                allow_inventory_stack: allow_inventory_stack === true,
                type,
                interaction_type: interaction_type?.trim(),
                interaction_modes_count: interaction_modes_count ? parseInt(interaction_modes_count) : 1,
                vending_ids: vending_ids?.trim(),
                multiheight: multiheight?.trim(),
                customparams: customparams?.trim(),
                effect_id_male: effect_id_male ? parseInt(effect_id_male) : undefined,
                effect_id_female: effect_id_female ? parseInt(effect_id_female) : undefined,
                clothing_on_walk: clothing_on_walk?.trim(),
                rare: rare === true,
                can_stand_on: can_stand_on === true
            };
            const item = await this.mobisService.create(request);
            const response = {
                success: true,
                message: 'Mobi criado com sucesso',
                data: item,
                timestamp: new Date().toISOString()
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar mobi:', error);
            if (error.message.includes('já existe')) {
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
     * Atualizar mobi
     */
    async update(req, res) {
        try {
            const { id } = req.params;
            const { item_name, public_name, sprite_id, width, height, length, stack_height, allow_stack, allow_sit, allow_lay, allow_walk, allow_gift, allow_trade, allow_recycle, allow_marketplace, allow_inventory_stack, type, interaction_type, interaction_modes_count, vending_ids, multiheight, customparams, effect_id_male, effect_id_female, clothing_on_walk, rare, can_stand_on } = req.body;
            if (!id || isNaN(parseInt(id))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do mobi é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const updates = {};
            if (item_name !== undefined)
                updates.item_name = item_name?.trim();
            if (public_name !== undefined)
                updates.public_name = public_name?.trim();
            if (sprite_id !== undefined)
                updates.sprite_id = parseInt(sprite_id);
            if (width !== undefined)
                updates.width = parseInt(width);
            if (height !== undefined)
                updates.height = parseInt(height);
            if (length !== undefined)
                updates.length = parseInt(length);
            if (stack_height !== undefined)
                updates.stack_height = parseInt(stack_height);
            // Campos booleanos
            const booleanFields = [
                'allow_stack', 'allow_sit', 'allow_lay', 'allow_walk', 'allow_gift',
                'allow_trade', 'allow_recycle', 'allow_marketplace', 'allow_inventory_stack',
                'rare', 'can_stand_on'
            ];
            booleanFields.forEach(field => {
                if (req.body[field] !== undefined) {
                    updates[field] = req.body[field] === true;
                }
            });
            if (type !== undefined)
                updates.type = type;
            if (interaction_type !== undefined)
                updates.interaction_type = interaction_type?.trim();
            if (interaction_modes_count !== undefined)
                updates.interaction_modes_count = parseInt(interaction_modes_count);
            if (vending_ids !== undefined)
                updates.vending_ids = vending_ids?.trim();
            if (multiheight !== undefined)
                updates.multiheight = multiheight?.trim();
            if (customparams !== undefined)
                updates.customparams = customparams?.trim();
            if (effect_id_male !== undefined)
                updates.effect_id_male = effect_id_male ? parseInt(effect_id_male) : undefined;
            if (effect_id_female !== undefined)
                updates.effect_id_female = effect_id_female ? parseInt(effect_id_female) : undefined;
            if (clothing_on_walk !== undefined)
                updates.clothing_on_walk = clothing_on_walk?.trim();
            const item = await this.mobisService.update(parseInt(id), updates);
            if (!item) {
                res.status(404).json({
                    success: false,
                    message: 'Mobi não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const response = {
                success: true,
                message: 'Mobi atualizado com sucesso',
                data: item,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar mobi:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Deletar mobi
     */
    async destroy(req, res) {
        try {
            const { id } = req.params;
            if (!id || isNaN(parseInt(id))) {
                res.status(400).json({
                    success: false,
                    message: 'ID do mobi é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const success = await this.mobisService.delete(parseInt(id));
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Mobi não encontrado',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const response = {
                success: true,
                message: 'Mobi removido com sucesso',
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar mobi:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Buscar mobis similares
     */
    async findSimilar(req, res) {
        try {
            const { spriteId } = req.params;
            const { excludeId } = req.query;
            if (!spriteId || isNaN(parseInt(spriteId))) {
                res.status(400).json({
                    success: false,
                    message: 'Sprite ID é obrigatório e deve ser numérico',
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const items = await this.mobisService.findSimilarBySprite(parseInt(spriteId), excludeId ? parseInt(excludeId) : undefined);
            const response = {
                success: true,
                data: items,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar mobis similares:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Exportar mobis
     */
    async export(req, res) {
        try {
            const type = req.query.type;
            const rare = req.query.rare === 'true' ? true : req.query.rare === 'false' ? false : undefined;
            const items = await this.mobisService.exportMobis(type, rare);
            const response = {
                success: true,
                data: items,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao exportar mobis:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Importar mobis
     */
    async import(req, res) {
        try {
            const { items } = req.body;
            if (!items || !Array.isArray(items)) {
                res.status(400).json({
                    success: false,
                    message: 'Lista de mobis é obrigatória',
                    errors: { items: 'Lista de mobis deve ser um array' },
                    timestamp: new Date().toISOString()
                });
                return;
            }
            const importedCount = await this.mobisService.importMobis(items);
            const response = {
                success: true,
                message: `${importedCount} mobis importados com sucesso`,
                data: { imported_count: importedCount },
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao importar mobis:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Estatísticas dos mobis
     */
    async stats(req, res) {
        try {
            const stats = await this.mobisService.getMobisStats();
            const response = {
                success: true,
                data: stats,
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos mobis:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
    /**
     * Limpar mobis não utilizados
     */
    async cleanUnused(req, res) {
        try {
            const cleanedCount = await this.mobisService.cleanUnusedMobis();
            const response = {
                success: true,
                message: `${cleanedCount} mobis não utilizados removidos`,
                data: { cleaned_count: cleanedCount },
                timestamp: new Date().toISOString()
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar mobis não utilizados:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor',
                timestamp: new Date().toISOString()
            });
        }
    }
}
exports.MobisController = MobisController;
//# sourceMappingURL=MobisController.js.map