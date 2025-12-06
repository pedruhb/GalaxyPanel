"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CatalogController = void 0;
const CatalogService_1 = require("../services/CatalogService");
const logger_1 = require("../utils/logger");
const multer_1 = __importDefault(require("multer"));
const path = __importStar(require("path"));
class CatalogController {
    constructor() {
        this.catalogService = new CatalogService_1.CatalogService();
        // Configurar multer para upload de ícones
        const storage = multer_1.default.diskStorage({
            destination: (req, file, cb) => {
                cb(null, process.env.CATALOG_ICONS_DIR || './uploads/catalog_icons');
            },
            filename: (req, file, cb) => {
                const uniqueName = `temp_${Date.now()}_${file.originalname}`;
                cb(null, uniqueName);
            }
        });
        const fileFilter = (req, file, cb) => {
            const allowedExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.svg'];
            const ext = path.extname(file.originalname).toLowerCase();
            if (allowedExtensions.includes(ext)) {
                cb(null, true);
            }
            else {
                cb(new Error(`Tipo de arquivo não permitido. Apenas ${allowedExtensions.join(', ')} são aceitos.`));
            }
        };
        this.upload = (0, multer_1.default)({
            storage,
            fileFilter,
            limits: {
                fileSize: parseInt(process.env.MAX_CATALOG_ICON_SIZE || '2097152') // 2MB default
            }
        });
    }
    /**
     * Listar páginas do catálogo
     */
    async indexPages(req, res) {
        try {
            const pages = await this.catalogService.findAllPages();
            const response = {
                success: true,
                data: pages
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar páginas do catálogo:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar página do catálogo por ID
     */
    async showPage(req, res) {
        try {
            const { id } = req.params;
            const pageId = parseInt(id);
            if (isNaN(pageId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da página inválido'
                });
                return;
            }
            const page = await this.catalogService.findPageById(pageId);
            if (!page) {
                res.status(404).json({
                    success: false,
                    message: 'Página do catálogo não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                data: page
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar página do catálogo:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Criar página do catálogo
     */
    async createPage(req, res) {
        try {
            const { parent_id, caption, caption_save, icon_color, icon_image, enabled, min_rank, club_only, order_num, page_layout, page_headline, page_teaser, page_special, page_text_1, page_text_2, page_text_details, page_text_teaser } = req.body;
            // Validações
            if (!caption?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Caption é obrigatório',
                    errors: { caption: 'Caption é obrigatório' }
                });
                return;
            }
            if (!caption_save?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Caption save é obrigatório',
                    errors: { caption_save: 'Caption save é obrigatório' }
                });
                return;
            }
            if (!page_layout?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Page layout é obrigatório',
                    errors: { page_layout: 'Page layout é obrigatório' }
                });
                return;
            }
            const iconColorNum = parseInt(icon_color);
            const iconImageNum = parseInt(icon_image);
            if (isNaN(iconColorNum)) {
                res.status(400).json({
                    success: false,
                    message: 'Icon color deve ser um número',
                    errors: { icon_color: 'Icon color deve ser um número' }
                });
                return;
            }
            if (isNaN(iconImageNum)) {
                res.status(400).json({
                    success: false,
                    message: 'Icon image deve ser um número',
                    errors: { icon_image: 'Icon image deve ser um número' }
                });
                return;
            }
            const request = {
                parent_id: parent_id ? parseInt(parent_id) : undefined,
                caption: caption.trim(),
                caption_save: caption_save.trim(),
                icon_color: iconColorNum,
                icon_image: iconImageNum,
                enabled: enabled !== false,
                min_rank: min_rank ? parseInt(min_rank) : 1,
                club_only: club_only === true,
                order_num: order_num ? parseInt(order_num) : 0,
                page_layout: page_layout.trim(),
                page_headline: page_headline?.trim(),
                page_teaser: page_teaser?.trim(),
                page_special: page_special?.trim(),
                page_text_1: page_text_1?.trim(),
                page_text_2: page_text_2?.trim(),
                page_text_details: page_text_details?.trim(),
                page_text_teaser: page_text_teaser?.trim()
            };
            const page = await this.catalogService.createPage(request);
            const response = {
                success: true,
                message: 'Página do catálogo criada com sucesso',
                data: page
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar página do catálogo:', error);
            if (error.message === 'Página pai não encontrada') {
                res.status(400).json({
                    success: false,
                    message: error.message,
                    errors: { parent_id: 'Página pai não encontrada' }
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualizar página do catálogo
     */
    async updatePage(req, res) {
        try {
            const { id } = req.params;
            const pageId = parseInt(id);
            if (isNaN(pageId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da página inválido'
                });
                return;
            }
            const { parent_id, caption, caption_save, icon_color, icon_image, enabled, min_rank, club_only, order_num, page_layout, page_headline, page_teaser, page_special, page_text_1, page_text_2, page_text_details, page_text_teaser } = req.body;
            const updateRequest = {};
            if (parent_id !== undefined)
                updateRequest.parent_id = parent_id ? parseInt(parent_id) : undefined;
            if (caption !== undefined)
                updateRequest.caption = caption?.trim();
            if (caption_save !== undefined)
                updateRequest.caption_save = caption_save?.trim();
            if (icon_color !== undefined)
                updateRequest.icon_color = parseInt(icon_color);
            if (icon_image !== undefined)
                updateRequest.icon_image = parseInt(icon_image);
            if (enabled !== undefined)
                updateRequest.enabled = Boolean(enabled);
            if (min_rank !== undefined)
                updateRequest.min_rank = parseInt(min_rank);
            if (club_only !== undefined)
                updateRequest.club_only = Boolean(club_only);
            if (order_num !== undefined)
                updateRequest.order_num = parseInt(order_num);
            if (page_layout !== undefined)
                updateRequest.page_layout = page_layout?.trim();
            if (page_headline !== undefined)
                updateRequest.page_headline = page_headline?.trim();
            if (page_teaser !== undefined)
                updateRequest.page_teaser = page_teaser?.trim();
            if (page_special !== undefined)
                updateRequest.page_special = page_special?.trim();
            if (page_text_1 !== undefined)
                updateRequest.page_text_1 = page_text_1?.trim();
            if (page_text_2 !== undefined)
                updateRequest.page_text_2 = page_text_2?.trim();
            if (page_text_details !== undefined)
                updateRequest.page_text_details = page_text_details?.trim();
            if (page_text_teaser !== undefined)
                updateRequest.page_text_teaser = page_text_teaser?.trim();
            const page = await this.catalogService.updatePage(pageId, updateRequest);
            if (!page) {
                res.status(404).json({
                    success: false,
                    message: 'Página do catálogo não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Página do catálogo atualizada com sucesso',
                data: page
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar página do catálogo:', error);
            if (error.message === 'Página pai não encontrada') {
                res.status(400).json({
                    success: false,
                    message: error.message,
                    errors: { parent_id: 'Página pai não encontrada' }
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Deletar página do catálogo
     */
    async deletePage(req, res) {
        try {
            const { id } = req.params;
            const pageId = parseInt(id);
            if (isNaN(pageId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da página inválido'
                });
                return;
            }
            const success = await this.catalogService.deletePage(pageId);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Página do catálogo não encontrada'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Página do catálogo removida com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar página do catálogo:', error);
            if (error.message === 'Não é possível deletar página que contém itens') {
                res.status(400).json({
                    success: false,
                    message: error.message
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Listar itens do catálogo
     */
    async indexItems(req, res) {
        try {
            const pageId = req.query.page_id ? parseInt(req.query.page_id) : undefined;
            const items = await this.catalogService.findAllItems(pageId);
            const response = {
                success: true,
                data: items
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar itens do catálogo:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar item do catálogo por ID
     */
    async showItem(req, res) {
        try {
            const { id } = req.params;
            const itemId = parseInt(id);
            if (isNaN(itemId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do item inválido'
                });
                return;
            }
            const item = await this.catalogService.findItemById(itemId);
            if (!item) {
                res.status(404).json({
                    success: false,
                    message: 'Item do catálogo não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                data: item
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar item do catálogo:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Criar item do catálogo
     */
    async createItem(req, res) {
        try {
            const { page_id, item_id, catalog_name, cost_credits, cost_points, points_type, amount, vip, achievement, song_id, limited_stack, limited_sells, order_number, offer_id, club_level, giftable, bundle } = req.body;
            // Validações
            if (!page_id) {
                res.status(400).json({
                    success: false,
                    message: 'ID da página é obrigatório',
                    errors: { page_id: 'ID da página é obrigatório' }
                });
                return;
            }
            if (!item_id) {
                res.status(400).json({
                    success: false,
                    message: 'ID do item é obrigatório',
                    errors: { item_id: 'ID do item é obrigatório' }
                });
                return;
            }
            if (!catalog_name?.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Nome do catálogo é obrigatório',
                    errors: { catalog_name: 'Nome do catálogo é obrigatório' }
                });
                return;
            }
            const pageIdNum = parseInt(page_id);
            const itemIdNum = parseInt(item_id);
            const costCreditsNum = parseInt(cost_credits);
            if (isNaN(pageIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da página deve ser um número',
                    errors: { page_id: 'ID da página deve ser um número' }
                });
                return;
            }
            if (isNaN(itemIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do item deve ser um número',
                    errors: { item_id: 'ID do item deve ser um número' }
                });
                return;
            }
            if (isNaN(costCreditsNum) || costCreditsNum < 0) {
                res.status(400).json({
                    success: false,
                    message: 'Custo em créditos deve ser um número positivo',
                    errors: { cost_credits: 'Custo em créditos deve ser um número positivo' }
                });
                return;
            }
            const request = {
                page_id: pageIdNum,
                item_id: itemIdNum,
                catalog_name: catalog_name.trim(),
                cost_credits: costCreditsNum,
                cost_points: cost_points ? parseInt(cost_points) : undefined,
                points_type: points_type ? parseInt(points_type) : undefined,
                amount: amount ? parseInt(amount) : 1,
                vip: vip === true,
                achievement: achievement ? parseInt(achievement) : undefined,
                song_id: song_id ? parseInt(song_id) : undefined,
                limited_stack: limited_stack ? parseInt(limited_stack) : undefined,
                limited_sells: limited_sells ? parseInt(limited_sells) : undefined,
                order_number: order_number ? parseInt(order_number) : 0,
                offer_id: offer_id ? parseInt(offer_id) : undefined,
                club_level: club_level ? parseInt(club_level) : undefined,
                giftable: giftable !== false,
                bundle: bundle?.trim()
            };
            const item = await this.catalogService.createItem(request);
            const response = {
                success: true,
                message: 'Item do catálogo criado com sucesso',
                data: item
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar item do catálogo:', error);
            if (error.message === 'Página do catálogo não encontrada') {
                res.status(400).json({
                    success: false,
                    message: error.message,
                    errors: { page_id: 'Página do catálogo não encontrada' }
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualizar item do catálogo
     */
    async updateItem(req, res) {
        try {
            const { id } = req.params;
            const itemId = parseInt(id);
            if (isNaN(itemId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do item inválido'
                });
                return;
            }
            const { page_id, item_id, catalog_name, cost_credits, cost_points, points_type, amount, vip, achievement, song_id, limited_stack, limited_sells, order_number, offer_id, club_level, giftable, bundle } = req.body;
            const updateRequest = {};
            if (page_id !== undefined)
                updateRequest.page_id = parseInt(page_id);
            if (item_id !== undefined)
                updateRequest.item_id = parseInt(item_id);
            if (catalog_name !== undefined)
                updateRequest.catalog_name = catalog_name?.trim();
            if (cost_credits !== undefined)
                updateRequest.cost_credits = parseInt(cost_credits);
            if (cost_points !== undefined)
                updateRequest.cost_points = parseInt(cost_points);
            if (points_type !== undefined)
                updateRequest.points_type = parseInt(points_type);
            if (amount !== undefined)
                updateRequest.amount = parseInt(amount);
            if (vip !== undefined)
                updateRequest.vip = Boolean(vip);
            if (achievement !== undefined)
                updateRequest.achievement = parseInt(achievement);
            if (song_id !== undefined)
                updateRequest.song_id = parseInt(song_id);
            if (limited_stack !== undefined)
                updateRequest.limited_stack = parseInt(limited_stack);
            if (limited_sells !== undefined)
                updateRequest.limited_sells = parseInt(limited_sells);
            if (order_number !== undefined)
                updateRequest.order_number = parseInt(order_number);
            if (offer_id !== undefined)
                updateRequest.offer_id = parseInt(offer_id);
            if (club_level !== undefined)
                updateRequest.club_level = parseInt(club_level);
            if (giftable !== undefined)
                updateRequest.giftable = Boolean(giftable);
            if (bundle !== undefined)
                updateRequest.bundle = bundle?.trim();
            const item = await this.catalogService.updateItem(itemId, updateRequest);
            if (!item) {
                res.status(404).json({
                    success: false,
                    message: 'Item do catálogo não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Item do catálogo atualizado com sucesso',
                data: item
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar item do catálogo:', error);
            if (error.message === 'Página do catálogo não encontrada') {
                res.status(400).json({
                    success: false,
                    message: error.message,
                    errors: { page_id: 'Página do catálogo não encontrada' }
                });
                return;
            }
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Deletar item do catálogo
     */
    async deleteItem(req, res) {
        try {
            const { id } = req.params;
            const itemId = parseInt(id);
            if (isNaN(itemId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do item inválido'
                });
                return;
            }
            const success = await this.catalogService.deleteItem(itemId);
            if (!success) {
                res.status(404).json({
                    success: false,
                    message: 'Item do catálogo não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Item do catálogo removido com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar item do catálogo:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Upload de ícone para página
     */
    async uploadIcon(req, res) {
        try {
            const uploadSingle = this.upload.single('icon');
            uploadSingle(req, res, async (error) => {
                if (error) {
                    if (error instanceof multer_1.default.MulterError) {
                        if (error.code === 'LIMIT_FILE_SIZE') {
                            res.status(400).json({
                                success: false,
                                message: 'Arquivo muito grande. Tamanho máximo: 2MB'
                            });
                            return;
                        }
                    }
                    res.status(400).json({
                        success: false,
                        message: error.message || 'Erro no upload'
                    });
                    return;
                }
                if (!req.file) {
                    res.status(400).json({
                        success: false,
                        message: 'Nenhum arquivo enviado'
                    });
                    return;
                }
                try {
                    const { pageId } = req.params;
                    const pageIdNum = parseInt(pageId);
                    if (isNaN(pageIdNum)) {
                        res.status(400).json({
                            success: false,
                            message: 'ID da página inválido'
                        });
                        return;
                    }
                    const iconPath = await this.catalogService.uploadPageIcon(pageIdNum, req.file.path, req.file.originalname);
                    const response = {
                        success: true,
                        message: 'Ícone da página atualizado com sucesso',
                        data: { icon_path: iconPath }
                    };
                    res.json(response);
                }
                catch (uploadError) {
                    logger_1.Logger.error('Erro ao fazer upload de ícone:', uploadError);
                    res.status(500).json({
                        success: false,
                        message: uploadError.message || 'Erro ao fazer upload do ícone'
                    });
                }
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro no upload de ícone:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Buscar itens por página
     */
    async getItemsByPage(req, res) {
        try {
            const { pageId } = req.params;
            const pageIdNum = parseInt(pageId);
            if (isNaN(pageIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID da página inválido'
                });
                return;
            }
            const items = await this.catalogService.getItemsByPage(pageIdNum);
            const response = {
                success: true,
                data: items
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar itens por página:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Reordenar páginas
     */
    async reorderPages(req, res) {
        try {
            const { pageOrders } = req.body;
            if (!Array.isArray(pageOrders)) {
                res.status(400).json({
                    success: false,
                    message: 'pageOrders deve ser um array',
                    errors: { pageOrders: 'pageOrders deve ser um array' }
                });
                return;
            }
            const success = await this.catalogService.reorderPages(pageOrders);
            if (!success) {
                res.status(400).json({
                    success: false,
                    message: 'Erro ao reordenar páginas'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Páginas reordenadas com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao reordenar páginas:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Reordenar itens
     */
    async reorderItems(req, res) {
        try {
            const { itemOrders } = req.body;
            if (!Array.isArray(itemOrders)) {
                res.status(400).json({
                    success: false,
                    message: 'itemOrders deve ser um array',
                    errors: { itemOrders: 'itemOrders deve ser um array' }
                });
                return;
            }
            const success = await this.catalogService.reorderItems(itemOrders);
            if (!success) {
                res.status(400).json({
                    success: false,
                    message: 'Erro ao reordenar itens'
                });
                return;
            }
            const response = {
                success: true,
                message: 'Itens reordenados com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao reordenar itens:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Estatísticas do catálogo
     */
    async stats(req, res) {
        try {
            const stats = await this.catalogService.getCatalogStats();
            const response = {
                success: true,
                data: stats
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas do catálogo:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
}
exports.CatalogController = CatalogController;
//# sourceMappingURL=CatalogController.js.map