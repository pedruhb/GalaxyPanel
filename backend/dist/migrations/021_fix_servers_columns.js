"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const logger_1 = require("../utils/logger");
async function up(db) {
    logger_1.Logger.info('🔧 Corrigindo colunas da tabela servers...');
    try {
        // Verificar estrutura atual
        const [columns] = await db.query('DESCRIBE servers');
        logger_1.Logger.info('Colunas atuais em servers:', columns.map(c => c.Field));
        // Renomear colunas em português para inglês
        const columnMappings = [
            { old: 'cliente_email', new: 'client_email' },
            { old: 'porta_tcp', new: 'tcp_port' },
            { old: 'porta_mus', new: 'mus_port' },
            { old: 'porta_nitro', new: 'nitro_port' }
        ];
        for (const mapping of columnMappings) {
            const hasOldColumn = columns.some(col => col.Field === mapping.old);
            const hasNewColumn = columns.some(col => col.Field === mapping.new);
            if (hasOldColumn && !hasNewColumn) {
                logger_1.Logger.info(`Renomeando coluna ${mapping.old} para ${mapping.new}`);
                const type = mapping.new.includes('port') ? 'INT NOT NULL' : 'VARCHAR(255) NOT NULL';
                await db.query(`ALTER TABLE servers CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` ${type}`);
            }
            else if (hasOldColumn && hasNewColumn) {
                logger_1.Logger.info(`Removendo coluna duplicada ${mapping.old}`);
                await db.query(`ALTER TABLE servers DROP COLUMN \`${mapping.old}\``);
            }
        }
        logger_1.Logger.info('✅ Colunas da tabela servers corrigidas!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao corrigir colunas da tabela servers:', error);
        throw error;
    }
}
async function down(db) {
    logger_1.Logger.info('Revertendo correções da tabela servers...');
    try {
        // Reverter renomeações (se necessário)
        const [columns] = await db.query('DESCRIBE servers');
        const reverseMappings = [
            { old: 'client_email', new: 'cliente_email' },
            { old: 'tcp_port', new: 'porta_tcp' },
            { old: 'mus_port', new: 'porta_mus' },
            { old: 'nitro_port', new: 'porta_nitro' }
        ];
        for (const mapping of reverseMappings) {
            if (columns.some((col) => col.Field === mapping.old)) {
                const type = mapping.new.includes('porta_') ? 'INT NOT NULL' : 'VARCHAR(255) NOT NULL';
                await db.query(`ALTER TABLE servers CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` ${type}`);
            }
        }
        logger_1.Logger.info('Correções da tabela servers revertidas!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter correções da tabela servers:', error);
        throw error;
    }
}
//# sourceMappingURL=021_fix_servers_columns.js.map