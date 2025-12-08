"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const logger_1 = require("../utils/logger");
async function up(db) {
    logger_1.Logger.info('Renaming server table fields to English...');
    try {
        // Verificar e renomear colunas apenas se ainda estiverem em português
        const [columns] = await db.query('DESCRIBE servers');
        // Renomear colunas em português para inglês
        if (columns.some((col) => col.Field === 'cliente_email')) {
            await db.query('ALTER TABLE servers CHANGE COLUMN cliente_email client_email VARCHAR(255) NOT NULL');
            logger_1.Logger.info('Coluna cliente_email renomeada para client_email');
        }
        if (columns.some((col) => col.Field === 'porta_tcp')) {
            await db.query('ALTER TABLE servers CHANGE COLUMN porta_tcp tcp_port INT NOT NULL');
            logger_1.Logger.info('Coluna porta_tcp renomeada para tcp_port');
        }
        if (columns.some((col) => col.Field === 'porta_mus')) {
            await db.query('ALTER TABLE servers CHANGE COLUMN porta_mus mus_port INT NOT NULL');
            logger_1.Logger.info('Coluna porta_mus renomeada para mus_port');
        }
        if (columns.some((col) => col.Field === 'porta_nitro')) {
            await db.query('ALTER TABLE servers CHANGE COLUMN porta_nitro nitro_port INT NOT NULL');
            logger_1.Logger.info('Coluna porta_nitro renomeada para nitro_port');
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
        // Revert only if English columns exist
        const [columns] = await db.query('DESCRIBE servers');
        if (columns.some((col) => col.Field === 'client_email')) {
            await db.query('ALTER TABLE servers CHANGE COLUMN client_email cliente_email VARCHAR(255) NOT NULL');
        }
        if (columns.some((col) => col.Field === 'tcp_port')) {
            await db.query('ALTER TABLE servers CHANGE COLUMN tcp_port porta_tcp INT NOT NULL');
        }
        if (columns.some((col) => col.Field === 'mus_port')) {
            await db.query('ALTER TABLE servers CHANGE COLUMN mus_port porta_mus INT NOT NULL');
        }
        if (columns.some((col) => col.Field === 'nitro_port')) {
            await db.query('ALTER TABLE servers CHANGE COLUMN nitro_port porta_nitro INT NOT NULL');
        }
        logger_1.Logger.info('Server field renames reverted successfully!');
    }
    catch (error) {
        logger_1.Logger.error('Error reverting server table fields:', error);
        throw error;
    }
}
//# sourceMappingURL=017_servers_fields_english.js.map