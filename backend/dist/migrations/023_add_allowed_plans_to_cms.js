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
        logger_1.Logger.info('🔄 Adicionando coluna allowed_plans à tabela cms...');
        // Verificar se a coluna já existe
        const columns = await db.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'cms'
      AND TABLE_SCHEMA = DATABASE()
      AND COLUMN_NAME = 'allowed_plans'
    `);
        if (!columns || columns.length === 0) {
            // Adicionar coluna allowed_plans como JSON
            await db.query(`
        ALTER TABLE cms
        ADD COLUMN allowed_plans JSON NULL DEFAULT NULL
        COMMENT 'IDs dos planos que podem usar esta CMS'
      `);
            logger_1.Logger.info('✅ Coluna allowed_plans adicionada à tabela cms');
        }
        else {
            logger_1.Logger.info('ℹ️ Coluna allowed_plans já existe na tabela cms');
        }
    }
    catch (error) {
        logger_1.Logger.error('Erro ao adicionar coluna allowed_plans à tabela cms:', error);
        throw error;
    }
}
async function down() {
    const db = database_1.default.getInstance();
    try {
        logger_1.Logger.info('🔄 Removendo coluna allowed_plans da tabela cms...');
        // Verificar se a coluna existe antes de tentar remover
        const columns = await db.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'cms'
      AND TABLE_SCHEMA = DATABASE()
      AND COLUMN_NAME = 'allowed_plans'
    `);
        if (columns && columns.length > 0) {
            await db.query('ALTER TABLE cms DROP COLUMN allowed_plans');
            logger_1.Logger.info('✅ Coluna allowed_plans removida da tabela cms');
        }
        else {
            logger_1.Logger.info('ℹ️ Coluna allowed_plans não existe na tabela cms');
        }
    }
    catch (error) {
        logger_1.Logger.error('Erro ao remover coluna allowed_plans da tabela cms:', error);
        throw error;
    }
}
//# sourceMappingURL=023_add_allowed_plans_to_cms.js.map