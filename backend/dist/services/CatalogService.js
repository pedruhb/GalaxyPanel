"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CatalogService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const LogService_1 = require("./LogService");
const FileService_1 = require("./FileService");
class CatalogService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
        this.fileService = new FileService_1.FileService();
        this.iconsDir = process.env.CATALOG_ICONS_DIR || './uploads/catalog_icons';
    }
    /**
     * Inicializar diretório de ícones
     */
    async initialize() {
        try {
            await this.fileService.ensureDirectory(this.iconsDir);
            logger_1.Logger.info(`Diretório de ícones de catálogo inicializado: ${this.iconsDir}`);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao inicializar diretório de ícones de catálogo:', error);
            throw error;
        }
    }
    /**
     * Listar páginas do catálogo
     */
    async findAllPages() {
        try {
            const sql = `
        SELECT id, parent_id, caption, caption_save, icon_color, icon_image, enabled,
               min_rank, club_only, order_num, page_layout, page_headline, page_teaser,
               page_special, page_text_1, page_text_2, page_text_details, page_text_teaser,
               created_at, updated_at
        FROM catalog_pages
        ORDER BY order_num ASC, id ASC
      `;
            const rows = await this.db.query(sql);
            return rows.map(row => ({
                id: row.id,
                parent_id: row.parent_id,
                caption: row.caption,
                caption_save: row.caption_save,
                icon_color: row.icon_color,
                icon_image: row.icon_image,
                enabled: row.enabled === 1,
                min_rank: row.min_rank || 1,
                club_only: row.club_only === 1,
                order_num: row.order_num || 0,
                page_layout: row.page_layout,
                page_headline: row.page_headline,
                page_teaser: row.page_teaser,
                page_special: row.page_special,
                page_text_1: row.page_text_1,
                page_text_2: row.page_text_2,
                page_text_details: row.page_text_details,
                page_text_teaser: row.page_text_teaser,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar páginas do catálogo:', error);
            return [];
        }
    }
    /**
     * Buscar página do catálogo por ID
     */
    async findPageById(id) {
        try {
            const sql = `
        SELECT id, parent_id, caption, caption_save, icon_color, icon_image, enabled,
               min_rank, club_only, order_num, page_layout, page_headline, page_teaser,
               page_special, page_text_1, page_text_2, page_text_details, page_text_teaser,
               created_at, updated_at
        FROM catalog_pages
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                parent_id: row.parent_id,
                caption: row.caption,
                caption_save: row.caption_save,
                icon_color: row.icon_color,
                icon_image: row.icon_image,
                enabled: row.enabled === 1,
                min_rank: row.min_rank || 1,
                club_only: row.club_only === 1,
                order_num: row.order_num || 0,
                page_layout: row.page_layout,
                page_headline: row.page_headline,
                page_teaser: row.page_teaser,
                page_special: row.page_special,
                page_text_1: row.page_text_1,
                page_text_2: row.page_text_2,
                page_text_details: row.page_text_details,
                page_text_teaser: row.page_text_teaser,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar página do catálogo:', error);
            return null;
        }
    }
    /**
     * Criar página do catálogo
     */
    async createPage(request) {
        try {
            const sql = `
        INSERT INTO catalog_pages (
          parent_id, caption, caption_save, icon_color, icon_image, enabled, min_rank,
          club_only, order_num, page_layout, page_headline, page_teaser, page_special,
          page_text_1, page_text_2, page_text_details, page_text_teaser, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                request.parent_id || null,
                request.caption,
                request.caption_save,
                request.icon_color,
                request.icon_image,
                request.enabled ? 1 : 0,
                request.min_rank || 1,
                request.club_only ? 1 : 0,
                request.order_num || 0,
                request.page_layout,
                request.page_headline || null,
                request.page_teaser || null,
                request.page_special || null,
                request.page_text_1 || null,
                request.page_text_2 || null,
                request.page_text_details || null,
                request.page_text_teaser || null
            ]);
            const pageId = result.insertId;
            logger_1.Logger.info(`Página do catálogo criada: ${request.caption} (ID: ${pageId})`);
            // Registrar log
            await this.logService.logAdminAction(0, 'CATALOG_PAGE_CREATED', `Página do catálogo ${request.caption} criada`, undefined);
            return await this.findPageById(pageId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar página do catálogo:', error);
            throw error;
        }
    }
    /**
     * Atualizar página do catálogo
     */
    async updatePage(id, request) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (request.parent_id !== undefined) {
                updateFields.push('parent_id = ?');
                updateValues.push(request.parent_id);
            }
            if (request.caption !== undefined) {
                updateFields.push('caption = ?');
                updateValues.push(request.caption);
            }
            if (request.caption_save !== undefined) {
                updateFields.push('caption_save = ?');
                updateValues.push(request.caption_save);
            }
            if (request.icon_color !== undefined) {
                updateFields.push('icon_color = ?');
                updateValues.push(request.icon_color);
            }
            if (request.icon_image !== undefined) {
                updateFields.push('icon_image = ?');
                updateValues.push(request.icon_image);
            }
            if (request.enabled !== undefined) {
                updateFields.push('enabled = ?');
                updateValues.push(request.enabled ? 1 : 0);
            }
            if (request.min_rank !== undefined) {
                updateFields.push('min_rank = ?');
                updateValues.push(request.min_rank);
            }
            if (request.club_only !== undefined) {
                updateFields.push('club_only = ?');
                updateValues.push(request.club_only ? 1 : 0);
            }
            if (request.order_num !== undefined) {
                updateFields.push('order_num = ?');
                updateValues.push(request.order_num);
            }
            if (request.page_layout !== undefined) {
                updateFields.push('page_layout = ?');
                updateValues.push(request.page_layout);
            }
            if (request.page_headline !== undefined) {
                updateFields.push('page_headline = ?');
                updateValues.push(request.page_headline);
            }
            if (request.page_teaser !== undefined) {
                updateFields.push('page_teaser = ?');
                updateValues.push(request.page_teaser);
            }
            if (request.page_special !== undefined) {
                updateFields.push('page_special = ?');
                updateValues.push(request.page_special);
            }
            if (request.page_text_1 !== undefined) {
                updateFields.push('page_text_1 = ?');
                updateValues.push(request.page_text_1);
            }
            if (request.page_text_2 !== undefined) {
                updateFields.push('page_text_2 = ?');
                updateValues.push(request.page_text_2);
            }
            if (request.page_text_details !== undefined) {
                updateFields.push('page_text_details = ?');
                updateValues.push(request.page_text_details);
            }
            if (request.page_text_teaser !== undefined) {
                updateFields.push('page_text_teaser = ?');
                updateValues.push(request.page_text_teaser);
            }
            if (updateFields.length === 0) {
                return await this.findPageById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE catalog_pages SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            const page = await this.findPageById(id);
            if (page) {
                // Registrar log
                await this.logService.logAdminAction(0, 'CATALOG_PAGE_UPDATED', `Página do catálogo ${page.caption} atualizada`, undefined);
            }
            return page;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar página do catálogo:', error);
            throw error;
        }
    }
    /**
     * Deletar página do catálogo
     */
    async deletePage(id) {
        try {
            const page = await this.findPageById(id);
            if (!page) {
                return false;
            }
            // Verificar se há itens nesta página
            const itemsCount = await this.countItemsByPage(id);
            if (itemsCount > 0) {
                throw new Error('Não é possível deletar página que contém itens');
            }
            const sql = 'DELETE FROM catalog_pages WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Página do catálogo removida: ${page.caption} (ID: ${id})`);
                // Registrar log
                await this.logService.logAdminAction(0, 'CATALOG_PAGE_DELETED', `Página do catálogo ${page.caption} removida`, undefined);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar página do catálogo:', error);
            throw error;
        }
    }
    /**
     * Contar itens por página
     */
    async countItemsByPage(pageId) {
        try {
            const sql = 'SELECT COUNT(*) as count FROM catalog_items WHERE page_id = ?';
            const rows = await this.db.query(sql, [pageId]);
            return rows[0].count || 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao contar itens por página:', error);
            return 0;
        }
    }
    /**
     * Listar itens do catálogo
     */
    async findAllItems(pageId) {
        try {
            let sql = `
        SELECT id, page_id, item_id, catalog_name, cost_credits, cost_points, points_type,
               amount, vip, achievement, song_id, limited_stack, limited_sells, order_number,
               offer_id, club_level, giftable, bundle, created_at, updated_at
        FROM catalog_items
        WHERE 1=1
      `;
            const params = [];
            if (pageId) {
                sql += ' AND page_id = ?';
                params.push(pageId);
            }
            sql += ' ORDER BY order_number ASC, id ASC';
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                page_id: row.page_id,
                item_id: row.item_id,
                catalog_name: row.catalog_name,
                cost_credits: row.cost_credits,
                cost_points: row.cost_points || 0,
                points_type: row.points_type,
                amount: row.amount || 1,
                vip: row.vip === 1,
                achievement: row.achievement,
                song_id: row.song_id,
                limited_stack: row.limited_stack,
                limited_sells: row.limited_sells,
                order_number: row.order_number || 0,
                offer_id: row.offer_id,
                club_level: row.club_level,
                giftable: row.giftable === 1,
                bundle: row.bundle,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar itens do catálogo:', error);
            return [];
        }
    }
    /**
     * Buscar item do catálogo por ID
     */
    async findItemById(id) {
        try {
            const sql = `
        SELECT id, page_id, item_id, catalog_name, cost_credits, cost_points, points_type,
               amount, vip, achievement, song_id, limited_stack, limited_sells, order_number,
               offer_id, club_level, giftable, bundle, created_at, updated_at
        FROM catalog_items
        WHERE id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                page_id: row.page_id,
                item_id: row.item_id,
                catalog_name: row.catalog_name,
                cost_credits: row.cost_credits,
                cost_points: row.cost_points || 0,
                points_type: row.points_type,
                amount: row.amount || 1,
                vip: row.vip === 1,
                achievement: row.achievement,
                song_id: row.song_id,
                limited_stack: row.limited_stack,
                limited_sells: row.limited_sells,
                order_number: row.order_number || 0,
                offer_id: row.offer_id,
                club_level: row.club_level,
                giftable: row.giftable === 1,
                bundle: row.bundle,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar item do catálogo:', error);
            return null;
        }
    }
    /**
     * Criar item do catálogo
     */
    async createItem(request) {
        try {
            // Verificar se a página existe
            const page = await this.findPageById(request.page_id);
            if (!page) {
                throw new Error('Página do catálogo não encontrada');
            }
            const sql = `
        INSERT INTO catalog_items (
          page_id, item_id, catalog_name, cost_credits, cost_points, points_type, amount,
          vip, achievement, song_id, limited_stack, limited_sells, order_number, offer_id,
          club_level, giftable, bundle, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
            const result = await this.db.query(sql, [
                request.page_id,
                request.item_id,
                request.catalog_name,
                request.cost_credits,
                request.cost_points || 0,
                request.points_type || null,
                request.amount || 1,
                request.vip ? 1 : 0,
                request.achievement || null,
                request.song_id || null,
                request.limited_stack || null,
                request.limited_sells || null,
                request.order_number || 0,
                request.offer_id || null,
                request.club_level || null,
                request.giftable ? 1 : 0,
                request.bundle || null
            ]);
            const itemId = result.insertId;
            logger_1.Logger.info(`Item do catálogo criado: ${request.catalog_name} (ID: ${itemId})`);
            // Registrar log
            await this.logService.logAdminAction(0, 'CATALOG_ITEM_CREATED', `Item do catálogo ${request.catalog_name} criado`, undefined);
            return await this.findItemById(itemId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar item do catálogo:', error);
            throw error;
        }
    }
    /**
     * Atualizar item do catálogo
     */
    async updateItem(id, request) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (request.page_id !== undefined) {
                updateFields.push('page_id = ?');
                updateValues.push(request.page_id);
            }
            if (request.item_id !== undefined) {
                updateFields.push('item_id = ?');
                updateValues.push(request.item_id);
            }
            if (request.catalog_name !== undefined) {
                updateFields.push('catalog_name = ?');
                updateValues.push(request.catalog_name);
            }
            if (request.cost_credits !== undefined) {
                updateFields.push('cost_credits = ?');
                updateValues.push(request.cost_credits);
            }
            if (request.cost_points !== undefined) {
                updateFields.push('cost_points = ?');
                updateValues.push(request.cost_points);
            }
            if (request.points_type !== undefined) {
                updateFields.push('points_type = ?');
                updateValues.push(request.points_type);
            }
            if (request.amount !== undefined) {
                updateFields.push('amount = ?');
                updateValues.push(request.amount);
            }
            if (request.vip !== undefined) {
                updateFields.push('vip = ?');
                updateValues.push(request.vip ? 1 : 0);
            }
            if (request.achievement !== undefined) {
                updateFields.push('achievement = ?');
                updateValues.push(request.achievement);
            }
            if (request.song_id !== undefined) {
                updateFields.push('song_id = ?');
                updateValues.push(request.song_id);
            }
            if (request.limited_stack !== undefined) {
                updateFields.push('limited_stack = ?');
                updateValues.push(request.limited_stack);
            }
            if (request.limited_sells !== undefined) {
                updateFields.push('limited_sells = ?');
                updateValues.push(request.limited_sells);
            }
            if (request.order_number !== undefined) {
                updateFields.push('order_number = ?');
                updateValues.push(request.order_number);
            }
            if (request.offer_id !== undefined) {
                updateFields.push('offer_id = ?');
                updateValues.push(request.offer_id);
            }
            if (request.club_level !== undefined) {
                updateFields.push('club_level = ?');
                updateValues.push(request.club_level);
            }
            if (request.giftable !== undefined) {
                updateFields.push('giftable = ?');
                updateValues.push(request.giftable ? 1 : 0);
            }
            if (request.bundle !== undefined) {
                updateFields.push('bundle = ?');
                updateValues.push(request.bundle);
            }
            if (updateFields.length === 0) {
                return await this.findItemById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE catalog_items SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            const item = await this.findItemById(id);
            if (item) {
                // Registrar log
                await this.logService.logAdminAction(0, 'CATALOG_ITEM_UPDATED', `Item do catálogo ${item.catalog_name} atualizado`, undefined);
            }
            return item;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar item do catálogo:', error);
            throw error;
        }
    }
    /**
     * Deletar item do catálogo
     */
    async deleteItem(id) {
        try {
            const item = await this.findItemById(id);
            if (!item) {
                return false;
            }
            const sql = 'DELETE FROM catalog_items WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Item do catálogo removido: ${item.catalog_name} (ID: ${id})`);
                // Registrar log
                await this.logService.logAdminAction(0, 'CATALOG_ITEM_DELETED', `Item do catálogo ${item.catalog_name} removido`, undefined);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar item do catálogo:', error);
            throw error;
        }
    }
    /**
     * Upload de ícone para página
     */
    async uploadPageIcon(pageId, filePath, filename) {
        try {
            const page = await this.findPageById(pageId);
            if (!page) {
                throw new Error('Página do catálogo não encontrada');
            }
            // Gerar nome único para o ícone
            const extension = filename.split('.').pop();
            const iconName = `page_icon_${pageId}_${Date.now()}.${extension}`;
            const iconPath = path.join(this.iconsDir, iconName);
            // Mover arquivo para diretório de ícones
            await this.fileService.copyFile(filePath, iconPath);
            // Atualizar caminho do ícone no banco
            // Note: As páginas do catálogo têm icon_image como ID numérico, não caminho
            // Aqui assumimos que o ícone será referenciado por um ID gerado
            logger_1.Logger.info(`Ícone da página ${page.caption} atualizado`);
            return iconPath;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao fazer upload de ícone da página:', error);
            throw error;
        }
    }
    /**
     * Obter estatísticas do catálogo
     */
    async getCatalogStats() {
        try {
            // Contagens básicas
            const [pagesResult] = await this.db.query('SELECT COUNT(*) as count FROM catalog_pages');
            const [activePagesResult] = await this.db.query('SELECT COUNT(*) as count FROM catalog_pages WHERE enabled = TRUE');
            const [itemsResult] = await this.db.query('SELECT COUNT(*) as count FROM catalog_items');
            const [vipItemsResult] = await this.db.query('SELECT COUNT(*) as count FROM catalog_items WHERE vip = TRUE');
            const [limitedItemsResult] = await this.db.query('SELECT COUNT(*) as count FROM catalog_items WHERE limited_stack IS NOT NULL OR limited_sells IS NOT NULL');
            const [averageResult] = await this.db.query('SELECT AVG(cost_credits) as average FROM catalog_items WHERE cost_credits > 0');
            return {
                total_pages: pagesResult.count || 0,
                active_pages: activePagesResult.count || 0,
                total_items: itemsResult.count || 0,
                vip_items: vipItemsResult.count || 0,
                limited_items: limitedItemsResult.count || 0,
                average_price: parseFloat(averageResult.average || 0)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas do catálogo:', error);
            return {
                total_pages: 0,
                active_pages: 0,
                total_items: 0,
                vip_items: 0,
                limited_items: 0,
                average_price: 0
            };
        }
    }
    /**
     * Buscar itens por página
     */
    async getItemsByPage(pageId) {
        return await this.findAllItems(pageId);
    }
    /**
     * Reordenar páginas
     */
    async reorderPages(pageOrders) {
        try {
            const promises = pageOrders.map(page => this.db.query('UPDATE catalog_pages SET order_num = ?, updated_at = NOW() WHERE id = ?', [page.order_num, page.id]));
            await Promise.all(promises);
            logger_1.Logger.info(`${pageOrders.length} páginas do catálogo reordenadas`);
            // Registrar log
            await this.logService.logAdminAction(0, 'CATALOG_PAGES_REORDERED', `${pageOrders.length} páginas do catálogo reordenadas`, undefined);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao reordenar páginas do catálogo:', error);
            return false;
        }
    }
    /**
     * Reordenar itens
     */
    async reorderItems(itemOrders) {
        try {
            const promises = itemOrders.map(item => this.db.query('UPDATE catalog_items SET order_number = ?, updated_at = NOW() WHERE id = ?', [item.order_number, item.id]));
            await Promise.all(promises);
            logger_1.Logger.info(`${itemOrders.length} itens do catálogo reordenados`);
            // Registrar log
            await this.logService.logAdminAction(0, 'CATALOG_ITEMS_REORDERED', `${itemOrders.length} itens do catálogo reordenados`, undefined);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao reordenar itens do catálogo:', error);
            return false;
        }
    }
}
exports.CatalogService = CatalogService;
//# sourceMappingURL=CatalogService.js.map