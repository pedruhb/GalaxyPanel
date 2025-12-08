"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const logger_1 = require("../utils/logger");
async function up(db) {
    logger_1.Logger.info('Renaming server table fields to English...');
    try {
        // Usar abordagem mais segura - tentar renomear e ignorar erros
        logger_1.Logger.info('Tentando renomear colunas da tabela servers...');
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN cliente_email client_email VARCHAR(255) NOT NULL');
            logger_1.Logger.info('✅ Coluna cliente_email renomeada para client_email');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna cliente_email já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN porta_tcp tcp_port INT NOT NULL');
            logger_1.Logger.info('✅ Coluna porta_tcp renomeada para tcp_port');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna porta_tcp já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN porta_mus mus_port INT NOT NULL');
            logger_1.Logger.info('✅ Coluna porta_mus renomeada para mus_port');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna porta_mus já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN porta_nitro nitro_port INT NOT NULL');
            logger_1.Logger.info('✅ Coluna porta_nitro renomeada para nitro_port');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna porta_nitro já foi renomeada ou não existe');
        }
        logger_1.Logger.info('Server table fields processed successfully!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao processar campos da tabela servers:', error);
        throw error;
    }
}
async function down(db) {
    logger_1.Logger.info('Reverting server table field renames...');
    try {
        // Tentar reverter renomeações usando abordagem segura
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN client_email cliente_email VARCHAR(255) NOT NULL');
            logger_1.Logger.info('✅ Column client_email reverted to cliente_email');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Column client_email does not exist or already reverted');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN tcp_port porta_tcp INT NOT NULL');
            logger_1.Logger.info('✅ Column tcp_port reverted to porta_tcp');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Column tcp_port does not exist or already reverted');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN mus_port porta_mus INT NOT NULL');
            logger_1.Logger.info('✅ Column mus_port reverted to porta_mus');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Column mus_port does not exist or already reverted');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN nitro_port porta_nitro INT NOT NULL');
            logger_1.Logger.info('✅ Column nitro_port reverted to porta_nitro');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Column nitro_port does not exist or already reverted');
        }
        logger_1.Logger.info('Server field renames reverted successfully!');
    }
    catch (error) {
        logger_1.Logger.error('Error reverting server table fields:', error);
        throw error;
    }
}
//# sourceMappingURL=017_servers_fields_english.js.map