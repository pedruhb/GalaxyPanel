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
    logger_1.Logger.info('Executando migração 008: Adicionando controle de RAM para revendedores');
    try {
        // Adicionar campo used_memory à tabela reseller_accounts
        await db.query(`
      ALTER TABLE reseller_accounts
      ADD COLUMN IF NOT EXISTS used_memory INT NOT NULL DEFAULT 0 COMMENT 'RAM utilizada pelos servidores em MB'
    `);
        logger_1.Logger.info('Campo used_memory adicionado com sucesso à tabela reseller_accounts');
        // Calcular RAM usada atual baseada nos servidores existentes
        // Nota: Por enquanto, vamos definir used_memory = 0 para todos
        // A RAM será controlada quando servidores forem criados/suspensos/ativados
        await db.query(`
      UPDATE reseller_accounts SET used_memory = 0
    `);
        logger_1.Logger.info('RAM usada calculada e atualizada para revendedores existentes');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao executar migração 008:', error);
        throw error;
    }
}
async function down() {
    const db = database_1.default.getInstance();
    logger_1.Logger.info('Revertendo migração 008: Removendo controle de RAM para revendedores');
    try {
        await db.query(`
      ALTER TABLE reseller_accounts
      DROP COLUMN used_memory
    `);
        logger_1.Logger.info('Campo used_memory removido com sucesso da tabela reseller_accounts');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter migração 008:', error);
        throw error;
    }
}
//# sourceMappingURL=008_reseller_memory_limits.js.map