"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
async function up() {
    const db = database_1.default.getInstance();
    try {
        logger_1.Logger.info('Executando migração 015: Adicionando cms_id aos servidores');
        // Adicionar coluna cms_id
        await db.query(`
      ALTER TABLE servers
      ADD COLUMN cms_id INT NULL DEFAULT NULL,
      ADD CONSTRAINT fk_servers_cms_id FOREIGN KEY (cms_id) REFERENCES cms(id) ON DELETE SET NULL
    `);
        // Migrar dados existentes: definir cms_id baseado no cms_type
        // Para servidores com cms_type = 'cosmic', buscar o primeiro CMS com name LIKE '%cosmic%'
        // Para servidores com cms_type = 'brain', buscar o primeiro CMS com name LIKE '%brain%'
        // Primeiro, buscar CMS disponíveis
        const [cmsList] = await db.query('SELECT id, name FROM cms WHERE is_active = TRUE ORDER BY id ASC');
        // Para cada tipo de CMS, definir o cms_id
        for (const cms of cmsList) {
            if (cms.name.toLowerCase().includes('cosmic')) {
                await db.query('UPDATE servers SET cms_id = ? WHERE cms_type = "cosmic" AND cms_id IS NULL', [cms.id]);
            }
            else if (cms.name.toLowerCase().includes('brain')) {
                await db.query('UPDATE servers SET cms_id = ? WHERE cms_type = "brain" AND cms_id IS NULL', [cms.id]);
            }
        }
        // Para servidores sem cms_type definido, definir como cosmic (primeiro CMS cosmic encontrado)
        const [cosmicCms] = await db.query('SELECT id FROM cms WHERE name LIKE "%cosmic%" AND is_active = TRUE ORDER BY id ASC LIMIT 1');
        if (cosmicCms.length > 0) {
            await db.query('UPDATE servers SET cms_id = ? WHERE (cms_type IS NULL OR cms_type = "") AND cms_id IS NULL', [cosmicCms[0].id]);
        }
        logger_1.Logger.info('Migração 015 concluída com sucesso');
    }
    catch (error) {
        logger_1.Logger.error('Erro na migração 015:', error);
        throw error;
    }
}
async function down() {
    const db = database_1.default.getInstance();
    try {
        logger_1.Logger.info('Revertendo migração 015: Removendo cms_id dos servidores');
        // Remover a foreign key e coluna
        await db.query('ALTER TABLE servers DROP FOREIGN KEY fk_servers_cms_id');
        await db.query('ALTER TABLE servers DROP COLUMN cms_id');
        logger_1.Logger.info('Migração 015 revertida com sucesso');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter migração 015:', error);
        throw error;
    }
}
//# sourceMappingURL=015_add_cms_id_to_servers.js.map