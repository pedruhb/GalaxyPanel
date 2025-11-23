"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MobisService = void 0;
const database_1 = __importDefault(require("@/config/database"));
const logger_1 = require("@/utils/logger");
const LogService_1 = require("./LogService");
class MobisService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.logService = new LogService_1.LogService();
    }
    /**
     * Listar mobis
     */
    async findAll(filters = {}) {
        try {
            const page = Math.max(1, filters.page || 1);
            const limit = Math.min(100, Math.max(10, filters.limit || 50));
            const offset = (page - 1) * limit;
            let conditions = [];
            let params = [];
            if (filters.type) {
                conditions.push('type = ?');
                params.push(filters.type);
            }
            if (filters.rare !== undefined) {
                conditions.push('rare = ?');
                params.push(filters.rare ? 1 : 0);
            }
            if (filters.search && filters.search.trim()) {
                conditions.push('(item_name LIKE ? OR public_name LIKE ?)');
                const searchPattern = `%${filters.search.trim()}%`;
                params.push(searchPattern, searchPattern);
            }
            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
            // Contar total
            const countSql = `SELECT COUNT(*) as total FROM furniture ${whereClause}`;
            const countRows = await this.db.query(countSql, params);
            const total = countRows[0].total;
            // Buscar itens
            const sql = `
        SELECT id, item_id, item_name, public_name, sprite_id, width, height, length,
               stack_height, allow_stack, allow_sit, allow_lay, allow_walk, allow_gift,
               allow_trade, allow_recycle, allow_marketplace, allow_inventory_stack,
               type, interaction_type, interaction_modes_count, vending_ids, multiheight,
               customparams, effect_id_male, effect_id_female, clothing_on_walk,
               rare, can_stand_on, created_at, updated_at
        FROM furniture
        ${whereClause}
        ORDER BY item_id ASC
        LIMIT ? OFFSET ?
      `;
            params.push(limit, offset);
            const rows = await this.db.query(sql, params);
            const items = rows.map(row => ({
                id: row.id,
                item_id: row.item_id,
                item_name: row.item_name,
                public_name: row.public_name,
                sprite_id: row.sprite_id,
                width: row.width,
                height: row.height,
                length: row.length,
                stack_height: row.stack_height,
                allow_stack: row.allow_stack === 1,
                allow_sit: row.allow_sit === 1,
                allow_lay: row.allow_lay === 1,
                allow_walk: row.allow_walk === 1,
                allow_gift: row.allow_gift === 1,
                allow_trade: row.allow_trade === 1,
                allow_recycle: row.allow_recycle === 1,
                allow_marketplace: row.allow_marketplace === 1,
                allow_inventory_stack: row.allow_inventory_stack === 1,
                type: row.type,
                interaction_type: row.interaction_type,
                interaction_modes_count: row.interaction_modes_count,
                vending_ids: row.vending_ids,
                multiheight: row.multiheight,
                customparams: row.customparams,
                effect_id_male: row.effect_id_male,
                effect_id_female: row.effect_id_female,
                clothing_on_walk: row.clothing_on_walk,
                rare: row.rare === 1,
                can_stand_on: row.can_stand_on === 1,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
            return {
                items,
                total,
                page,
                pages: Math.ceil(total / limit)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar mobis:', error);
            return { items: [], total: 0, page: 1, pages: 0 };
        }
    }
    /**
     * Buscar mobi por ID ou item_id
     */
    async findById(identifier) {
        try {
            const isNumeric = typeof identifier === 'number' || /^\d+$/.test(identifier.toString());
            let sql;
            let params;
            if (isNumeric) {
                sql = `
          SELECT id, item_id, item_name, public_name, sprite_id, width, height, length,
                 stack_height, allow_stack, allow_sit, allow_lay, allow_walk, allow_gift,
                 allow_trade, allow_recycle, allow_marketplace, allow_inventory_stack,
                 type, interaction_type, interaction_modes_count, vending_ids, multiheight,
                 customparams, effect_id_male, effect_id_female, clothing_on_walk,
                 rare, can_stand_on, created_at, updated_at
          FROM furniture
          WHERE id = ?
        `;
                params = [parseInt(identifier.toString())];
            }
            else {
                sql = `
          SELECT id, item_id, item_name, public_name, sprite_id, width, height, length,
                 stack_height, allow_stack, allow_sit, allow_lay, allow_walk, allow_gift,
                 allow_trade, allow_recycle, allow_marketplace, allow_inventory_stack,
                 type, interaction_type, interaction_modes_count, vending_ids, multiheight,
                 customparams, effect_id_male, effect_id_female, clothing_on_walk,
                 rare, can_stand_on, created_at, updated_at
          FROM furniture
          WHERE item_name = ?
        `;
                params = [identifier.toString()];
            }
            const rows = await this.db.query(sql, params);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                item_id: row.item_id,
                item_name: row.item_name,
                public_name: row.public_name,
                sprite_id: row.sprite_id,
                width: row.width,
                height: row.height,
                length: row.length,
                stack_height: row.stack_height,
                allow_stack: row.allow_stack === 1,
                allow_sit: row.allow_sit === 1,
                allow_lay: row.allow_lay === 1,
                allow_walk: row.allow_walk === 1,
                allow_gift: row.allow_gift === 1,
                allow_trade: row.allow_trade === 1,
                allow_recycle: row.allow_recycle === 1,
                allow_marketplace: row.allow_marketplace === 1,
                allow_inventory_stack: row.allow_inventory_stack === 1,
                type: row.type,
                interaction_type: row.interaction_type,
                interaction_modes_count: row.interaction_modes_count,
                vending_ids: row.vending_ids,
                multiheight: row.multiheight,
                customparams: row.customparams,
                effect_id_male: row.effect_id_male,
                effect_id_female: row.effect_id_female,
                clothing_on_walk: row.clothing_on_walk,
                rare: row.rare === 1,
                can_stand_on: row.can_stand_on === 1,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar mobi:', error);
            return null;
        }
    }
    /**
     * Criar mobi
     */
    async create(request) {
        try {
            // Verificar se item_id já existe
            const existing = await this.findById(request.item_id);
            if (existing) {
                throw new Error('Já existe um mobi com este item_id');
            }
            // Validar dados obrigatórios
            if (!request.item_name || request.item_name.trim().length === 0) {
                throw new Error('Nome do item é obrigatório');
            }
            if (!request.public_name || request.public_name.trim().length === 0) {
                throw new Error('Nome público é obrigatório');
            }
            if (!['s', 'i', 'e', 'h', 'v', 'b', 'r'].includes(request.type)) {
                throw new Error('Tipo deve ser: s, i, e, h, v, b ou r');
            }
            const sql = `
        INSERT INTO furniture (
          item_id, item_name, public_name, sprite_id, width, height, length,
          stack_height, allow_stack, allow_sit, allow_lay, allow_walk, allow_gift,
          allow_trade, allow_recycle, allow_marketplace, allow_inventory_stack,
          type, interaction_type, interaction_modes_count, vending_ids, multiheight,
          customparams, effect_id_male, effect_id_female, clothing_on_walk,
          rare, can_stand_on, created_at, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW()
        )
      `;
            const params = [
                request.item_id,
                request.item_name.trim(),
                request.public_name.trim(),
                request.sprite_id,
                request.width || 1,
                request.height || 1,
                request.length || 1,
                request.stack_height || 1,
                request.allow_stack ? 1 : 0,
                request.allow_sit ? 1 : 0,
                request.allow_lay ? 1 : 0,
                request.allow_walk ? 1 : 0,
                request.allow_gift ? 1 : 0,
                request.allow_trade ? 1 : 0,
                request.allow_recycle ? 1 : 0,
                request.allow_marketplace ? 1 : 0,
                request.allow_inventory_stack ? 1 : 0,
                request.type,
                request.interaction_type || 'default',
                request.interaction_modes_count || 1,
                request.vending_ids || '',
                request.multiheight || '0',
                request.customparams || '',
                request.effect_id_male || null,
                request.effect_id_female || null,
                request.clothing_on_walk || '',
                request.rare ? 1 : 0,
                request.can_stand_on ? 1 : 0
            ];
            const result = await this.db.query(sql, params);
            const itemId = result.insertId;
            logger_1.Logger.info(`Mobi criado: ${request.item_name} (ID: ${itemId})`);
            // Registrar log
            await this.logService.logAdminAction(0, 'MOBIS_CREATED', `Mobi criado: ${request.item_name} (item_id: ${request.item_id})`, undefined);
            const item = await this.findById(itemId);
            if (!item) {
                throw new Error('Erro ao recuperar mobi criado');
            }
            return item;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar mobi:', error);
            throw error;
        }
    }
    /**
     * Atualizar mobi
     */
    async update(id, updates) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (updates.item_name !== undefined) {
                if (!updates.item_name.trim()) {
                    throw new Error('Nome do item é obrigatório');
                }
                updateFields.push('item_name = ?');
                updateValues.push(updates.item_name.trim());
            }
            if (updates.public_name !== undefined) {
                if (!updates.public_name.trim()) {
                    throw new Error('Nome público é obrigatório');
                }
                updateFields.push('public_name = ?');
                updateValues.push(updates.public_name.trim());
            }
            if (updates.sprite_id !== undefined) {
                updateFields.push('sprite_id = ?');
                updateValues.push(updates.sprite_id);
            }
            if (updates.width !== undefined) {
                updateFields.push('width = ?');
                updateValues.push(Math.max(1, updates.width));
            }
            if (updates.height !== undefined) {
                updateFields.push('height = ?');
                updateValues.push(Math.max(1, updates.height));
            }
            if (updates.length !== undefined) {
                updateFields.push('length = ?');
                updateValues.push(Math.max(1, updates.length));
            }
            if (updates.stack_height !== undefined) {
                updateFields.push('stack_height = ?');
                updateValues.push(Math.max(0, updates.stack_height));
            }
            // Campos booleanos
            const booleanFields = [
                'allow_stack', 'allow_sit', 'allow_lay', 'allow_walk', 'allow_gift',
                'allow_trade', 'allow_recycle', 'allow_marketplace', 'allow_inventory_stack',
                'rare', 'can_stand_on'
            ];
            booleanFields.forEach(field => {
                if (updates[field] !== undefined) {
                    updateFields.push(`${field} = ?`);
                    updateValues.push(updates[field] ? 1 : 0);
                }
            });
            if (updates.type !== undefined) {
                if (!['s', 'i', 'e', 'h', 'v', 'b', 'r'].includes(updates.type)) {
                    throw new Error('Tipo deve ser: s, i, e, h, v, b ou r');
                }
                updateFields.push('type = ?');
                updateValues.push(updates.type);
            }
            if (updates.interaction_type !== undefined) {
                updateFields.push('interaction_type = ?');
                updateValues.push(updates.interaction_type.trim() || 'default');
            }
            if (updates.interaction_modes_count !== undefined) {
                updateFields.push('interaction_modes_count = ?');
                updateValues.push(Math.max(1, updates.interaction_modes_count));
            }
            if (updates.vending_ids !== undefined) {
                updateFields.push('vending_ids = ?');
                updateValues.push(updates.vending_ids || '');
            }
            if (updates.multiheight !== undefined) {
                updateFields.push('multiheight = ?');
                updateValues.push(updates.multiheight || '0');
            }
            if (updates.customparams !== undefined) {
                updateFields.push('customparams = ?');
                updateValues.push(updates.customparams || '');
            }
            if (updates.effect_id_male !== undefined) {
                updateFields.push('effect_id_male = ?');
                updateValues.push(updates.effect_id_male);
            }
            if (updates.effect_id_female !== undefined) {
                updateFields.push('effect_id_female = ?');
                updateValues.push(updates.effect_id_female);
            }
            if (updates.clothing_on_walk !== undefined) {
                updateFields.push('clothing_on_walk = ?');
                updateValues.push(updates.clothing_on_walk || '');
            }
            if (updateFields.length === 0) {
                return await this.findById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE furniture SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            const item = await this.findById(id);
            if (item) {
                logger_1.Logger.info(`Mobi atualizado: ${item.item_name} (ID: ${id})`);
                // Registrar log
                await this.logService.logAdminAction(0, 'MOBIS_UPDATED', `Mobi atualizado: ${item.item_name}`, undefined);
            }
            return item;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar mobi:', error);
            throw error;
        }
    }
    /**
     * Deletar mobi
     */
    async delete(id) {
        try {
            const item = await this.findById(id);
            if (!item) {
                return false;
            }
            const sql = 'DELETE FROM furniture WHERE id = ?';
            const result = await this.db.query(sql, [id]);
            if (result.affectedRows > 0) {
                logger_1.Logger.info(`Mobi removido: ${item.item_name} (ID: ${id})`);
                // Registrar log
                await this.logService.logAdminAction(0, 'MOBIS_DELETED', `Mobi removido: ${item.item_name}`, undefined);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao deletar mobi:', error);
            return false;
        }
    }
    /**
     * Importar mobis de arquivo
     */
    async importMobis(items) {
        try {
            let importedCount = 0;
            for (const item of items) {
                try {
                    const existing = await this.findById(item.item_id);
                    if (existing) {
                        // Atualizar existente
                        await this.update(existing.id, item);
                    }
                    else {
                        // Criar novo
                        await this.create(item);
                    }
                    importedCount++;
                }
                catch (error) {
                    logger_1.Logger.warn(`Erro ao importar mobi ${item.item_name}:`, error);
                }
            }
            logger_1.Logger.info(`${importedCount} mobis importados`);
            // Registrar log
            await this.logService.logAdminAction(0, 'MOBIS_IMPORTED', `${importedCount} mobis importados`, undefined);
            return importedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao importar mobis:', error);
            throw error;
        }
    }
    /**
     * Exportar mobis
     */
    async exportMobis(type, rare) {
        try {
            const result = await this.findAll({ type, rare, limit: 10000 });
            return result.items;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao exportar mobis:', error);
            return [];
        }
    }
    /**
     * Obter estatísticas dos mobis
     */
    async getMobisStats() {
        try {
            // Estatísticas gerais
            const generalStats = await this.db.query(`
        SELECT
          COUNT(*) as total_items,
          SUM(CASE WHEN rare = 1 THEN 1 ELSE 0 END) as rare_items,
          SUM(CASE WHEN allow_stack = 1 THEN 1 ELSE 0 END) as stackable_items,
          SUM(CASE WHEN allow_trade = 1 THEN 1 ELSE 0 END) as tradeable_items,
          SUM(CASE WHEN allow_marketplace = 1 THEN 1 ELSE 0 END) as marketplace_items
        FROM furniture
      `);
            // Itens por tipo
            const typeStats = await this.db.query(`
        SELECT type, COUNT(*) as count
        FROM furniture
        GROUP BY type
        ORDER BY count DESC
      `);
            const itemsByType = {};
            typeStats.forEach(row => {
                itemsByType[row.type] = row.count;
            });
            // Top tipos
            const topTypes = Object.entries(itemsByType)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 5)
                .map(([type]) => type);
            return {
                total_items: generalStats[0].total_items || 0,
                rare_items: generalStats[0].rare_items || 0,
                items_by_type: itemsByType,
                stackable_items: generalStats[0].stackable_items || 0,
                tradeable_items: generalStats[0].tradeable_items || 0,
                marketplace_items: generalStats[0].marketplace_items || 0,
                top_types
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas dos mobis:', error);
            return {
                total_items: 0,
                rare_items: 0,
                items_by_type: {},
                stackable_items: 0,
                tradeable_items: 0,
                marketplace_items: 0,
                top_types: []
            };
        }
    }
    /**
     * Buscar mobis similares por sprite_id
     */
    async findSimilarBySprite(spriteId, excludeId) {
        try {
            let sql = `
        SELECT id, item_id, item_name, public_name, sprite_id, width, height, length,
               stack_height, allow_stack, allow_sit, allow_lay, allow_walk, allow_gift,
               allow_trade, allow_recycle, allow_marketplace, allow_inventory_stack,
               type, interaction_type, interaction_modes_count, vending_ids, multiheight,
               customparams, effect_id_male, effect_id_female, clothing_on_walk,
               rare, can_stand_on, created_at, updated_at
        FROM furniture
        WHERE sprite_id = ?
      `;
            const params = [spriteId];
            if (excludeId) {
                sql += ' AND id != ?';
                params.push(excludeId);
            }
            sql += ' ORDER BY item_id ASC LIMIT 10';
            const rows = await this.db.query(sql, params);
            return rows.map(row => ({
                id: row.id,
                item_id: row.item_id,
                item_name: row.item_name,
                public_name: row.public_name,
                sprite_id: row.sprite_id,
                width: row.width,
                height: row.height,
                length: row.length,
                stack_height: row.stack_height,
                allow_stack: row.allow_stack === 1,
                allow_sit: row.allow_sit === 1,
                allow_lay: row.allow_lay === 1,
                allow_walk: row.allow_walk === 1,
                allow_gift: row.allow_gift === 1,
                allow_trade: row.allow_trade === 1,
                allow_recycle: row.allow_recycle === 1,
                allow_marketplace: row.allow_marketplace === 1,
                allow_inventory_stack: row.allow_inventory_stack === 1,
                type: row.type,
                interaction_type: row.interaction_type,
                interaction_modes_count: row.interaction_modes_count,
                vending_ids: row.vending_ids,
                multiheight: row.multiheight,
                customparams: row.customparams,
                effect_id_male: row.effect_id_male,
                effect_id_female: row.effect_id_female,
                clothing_on_walk: row.clothing_on_walk,
                rare: row.rare === 1,
                can_stand_on: row.can_stand_on === 1,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar mobis similares:', error);
            return [];
        }
    }
    /**
     * Limpar mobis não utilizados
     */
    async cleanUnusedMobis() {
        try {
            // Encontrar mobis que não estão em nenhum inventário há mais de 30 dias
            const sql = `
        DELETE FROM furniture
        WHERE id NOT IN (
          SELECT DISTINCT item_id
          FROM user_inventory
          WHERE type = 'furni'
        )
        AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
      `;
            const result = await this.db.query(sql);
            const deletedCount = result.affectedRows || 0;
            if (deletedCount > 0) {
                logger_1.Logger.info(`${deletedCount} mobis não utilizados removidos`);
                // Registrar log
                await this.logService.logSystemAction('UNUSED_MOBIS_CLEANED', `${deletedCount} mobis não utilizados removidos`);
            }
            return deletedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar mobis não utilizados:', error);
            return 0;
        }
    }
}
exports.MobisService = MobisService;
//# sourceMappingURL=MobisService.js.map