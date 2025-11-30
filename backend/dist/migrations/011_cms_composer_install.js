"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.down = exports.up = void 0;
const logger_1 = require("../utils/logger");
const up = async (db) => {
    try {
        logger_1.Logger.info('Adicionando campo run_composer_install à tabela cms...');
        await db.query(`
      ALTER TABLE cms
      ADD COLUMN run_composer_install BOOLEAN DEFAULT FALSE AFTER config_content
    `);
        logger_1.Logger.info('Campo run_composer_install adicionado com sucesso!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao adicionar campo run_composer_install:', error);
        throw error;
    }
};
exports.up = up;
const down = async (db) => {
    try {
        logger_1.Logger.info('Removendo campo run_composer_install da tabela cms...');
        await db.query(`
      ALTER TABLE cms
      DROP COLUMN run_composer_install
    `);
        logger_1.Logger.info('Campo run_composer_install removido com sucesso!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao remover campo run_composer_install:', error);
        throw error;
    }
};
exports.down = down;
//# sourceMappingURL=011_cms_composer_install.js.map