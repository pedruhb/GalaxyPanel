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
    logger_1.Logger.info('Executando migração 009: Atualizando campos da tabela badges');
    try {
        // Adicionar campos necessários para o sistema de badges
        await db.query(`
      ALTER TABLE badges
      ADD COLUMN IF NOT EXISTS image_path VARCHAR(255) DEFAULT NULL COMMENT 'Caminho da imagem do emblema',
      ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE COMMENT 'Se o emblema está ativo',
      ADD COLUMN IF NOT EXISTS created_by INT DEFAULT NULL COMMENT 'ID do administrador que criou',
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Data de atualização'
    `);
        logger_1.Logger.info('Campos adicionados com sucesso à tabela badges');
        // Atualizar registros existentes para ter created_by baseado em user_id
        await db.query(`
      UPDATE badges SET created_by = user_id WHERE created_by IS NULL
    `);
        logger_1.Logger.info('Registros existentes atualizados');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao executar migração 009:', error);
        throw error;
    }
}
async function down() {
    const db = database_1.default.getInstance();
    logger_1.Logger.info('Revertendo migração 009: Removendo campos da tabela badges');
    try {
        await db.query(`
      ALTER TABLE badges
      DROP COLUMN IF EXISTS image_path,
      DROP COLUMN IF EXISTS is_active,
      DROP COLUMN IF EXISTS created_by,
      DROP COLUMN IF EXISTS updated_at
    `);
        logger_1.Logger.info('Campos removidos com sucesso da tabela badges');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter migração 009:', error);
        throw error;
    }
}
//# sourceMappingURL=009_badge_fields_update.js.map