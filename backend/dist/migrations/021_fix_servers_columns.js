"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const logger_1 = __importDefault(require("../utils/logger"));
exports.default = {
    name: '021_fix_servers_columns',
    async up(db) {
        logger_1.default.info('🔧 Corrigindo colunas da tabela servers...');
        try {
            // Verificar estrutura atual
            const [columns] = await db.query('DESCRIBE servers');
            logger_1.default.info('Colunas atuais em servers:', columns.map(c => c.Field));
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
                    logger_1.default.info(`Renomeando coluna ${mapping.old} para ${mapping.new}`);
                    const type = mapping.new.includes('port') ? 'INT NOT NULL' : 'VARCHAR(255) NOT NULL';
                    await db.query(`ALTER TABLE servers CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` ${type}`);
                }
                else if (hasOldColumn && hasNewColumn) {
                    logger_1.default.info(`Removendo coluna duplicada ${mapping.old}`);
                    await db.query(`ALTER TABLE servers DROP COLUMN \`${mapping.old}\``);
                }
            }
            logger_1.default.info('✅ Colunas da tabela servers corrigidas!');
        }
        catch (error) {
            logger_1.default.error('Erro ao corrigir colunas da tabela servers:', error);
            throw error;
        }
    },
    async down(db) {
        logger_1.default.info('Revertendo correções da tabela servers...');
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
                const hasOldColumn = columns.some(col => col.Field === mapping.old);
                if (hasOldColumn) {
                    logger_1.default.info(`Revertendo coluna ${mapping.old} para ${mapping.new}`);
                    const type = mapping.new.includes('porta_') ? 'INT NOT NULL' : 'VARCHAR(255) NOT NULL';
                    await db.query(`ALTER TABLE servers CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` ${type}`);
                }
            }
            logger_1.default.info('Correções da tabela servers revertidas!');
        }
        catch (error) {
            logger_1.default.error('Erro ao reverter correções da tabela servers:', error);
            throw error;
        }
    }
};
//# sourceMappingURL=021_fix_servers_columns.js.map