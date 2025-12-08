"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const logger_1 = require("../utils/logger");
async function up(db) {
    logger_1.Logger.info('Renomeando campos da tabela plans para inglês...');
    try {
        // Usar abordagem mais segura como na migration 022 - tentar renomear e ignorar erros
        logger_1.Logger.info('Tentando renomear colunas da tabela plans...');
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN nome name VARCHAR(100) NOT NULL');
            logger_1.Logger.info('✅ Coluna nome renomeada para name');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna nome já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL');
            logger_1.Logger.info('✅ Coluna codigo_hestiacp renomeada para hestia_code');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna codigo_hestiacp já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN espaco disk_space INT NOT NULL');
            logger_1.Logger.info('✅ Coluna espaco renomeada para disk_space');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna espaco já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN memoria_ram_emulador emulator_ram INT NOT NULL');
            logger_1.Logger.info('✅ Coluna memoria_ram_emulador renomeada para emulator_ram');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna memoria_ram_emulador já foi renomeada ou não existe');
        }
        logger_1.Logger.info('Campos da tabela plans processados com sucesso!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao processar campos da tabela plans:', error);
        throw error;
    }
}
async function down(db) {
    logger_1.Logger.info('Revertendo renomeação de campos da tabela plans...');
    try {
        // Tentar reverter renomeações usando abordagem segura
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN name nome VARCHAR(100) NOT NULL');
            logger_1.Logger.info('✅ Coluna name revertida para nome');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna name não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN hestia_code codigo_hestiacp VARCHAR(50) NOT NULL');
            logger_1.Logger.info('✅ Coluna hestia_code revertida para codigo_hestiacp');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna hestia_code não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN disk_space espaco INT NOT NULL');
            logger_1.Logger.info('✅ Coluna disk_space revertida para espaco');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna disk_space não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN emulator_ram memoria_ram_emulador INT NOT NULL');
            logger_1.Logger.info('✅ Coluna emulator_ram revertida para memoria_ram_emulador');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna emulator_ram não existe ou já foi revertida');
        }
        logger_1.Logger.info('Renomeação de campos revertida com sucesso!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter campos da tabela plans:', error);
        throw error;
    }
}
//# sourceMappingURL=013_plan_fields_english.js.map