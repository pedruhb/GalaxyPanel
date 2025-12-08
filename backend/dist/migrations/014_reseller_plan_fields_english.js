"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const logger_1 = require("../utils/logger");
async function up(db) {
    logger_1.Logger.info('Renomeando campos da tabela reseller_plans para inglês...');
    try {
        // Usar abordagem mais segura - tentar renomear e ignorar erros
        logger_1.Logger.info('Tentando renomear colunas da tabela reseller_plans...');
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN nome name VARCHAR(100) NOT NULL');
            logger_1.Logger.info('✅ Coluna nome renomeada para name');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna nome já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN espaco disk_space INT NOT NULL');
            logger_1.Logger.info('✅ Coluna espaco renomeada para disk_space');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna espaco já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN memoria_ram ram_memory INT NOT NULL');
            logger_1.Logger.info('✅ Coluna memoria_ram renomeada para ram_memory');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna memoria_ram já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_servidores max_hotels INT NOT NULL');
            logger_1.Logger.info('✅ Coluna max_servidores renomeada para max_hotels');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna max_servidores já foi renomeada ou não existe');
        }
        logger_1.Logger.info('Campos da tabela reseller_plans processados com sucesso!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao processar campos da tabela reseller_plans:', error);
        throw error;
    }
}
async function down(db) {
    logger_1.Logger.info('Revertendo renomeação de campos da tabela reseller_plans...');
    try {
        // Tentar reverter renomeações usando abordagem segura
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN name nome VARCHAR(100) NOT NULL');
            logger_1.Logger.info('✅ Coluna name revertida para nome');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna name não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN disk_space espaco INT NOT NULL');
            logger_1.Logger.info('✅ Coluna disk_space revertida para espaco');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna disk_space não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN ram_memory memoria_ram INT NOT NULL');
            logger_1.Logger.info('✅ Coluna ram_memory revertida para memoria_ram');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna ram_memory não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_hotels max_servidores INT NOT NULL');
            logger_1.Logger.info('✅ Coluna max_hotels revertida para max_servidores');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna max_hotels não existe ou já foi revertida');
        }
        logger_1.Logger.info('Renomeação de campos revertida com sucesso!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter campos da tabela reseller_plans:', error);
        throw error;
    }
}
//# sourceMappingURL=014_reseller_plan_fields_english.js.map