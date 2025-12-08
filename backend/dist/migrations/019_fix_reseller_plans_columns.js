"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const logger_1 = require("../utils/logger");
async function up(db) {
    logger_1.Logger.info('🔧 Corrigindo colunas da tabela reseller_plans...');
    try {
        // Verificar estrutura atual
        const [columns] = await db.query('DESCRIBE reseller_plans');
        logger_1.Logger.info('Colunas atuais em reseller_plans:', columns.map(c => c.Field));
        // Renomear colunas em português para inglês
        const columnMappings = [
            { old: 'nome', new: 'name' },
            { old: 'espaco', new: 'disk_space' },
            { old: 'memoria_ram', new: 'ram_memory' },
            { old: 'max_servidores', new: 'max_hotels' }
        ];
        for (const mapping of columnMappings) {
            const hasOldColumn = columns.some(col => col.Field === mapping.old);
            const hasNewColumn = columns.some(col => col.Field === mapping.new);
            if (hasOldColumn && !hasNewColumn) {
                logger_1.Logger.info(`Renomeando coluna ${mapping.old} para ${mapping.new}`);
                await db.query(`ALTER TABLE reseller_plans CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` VARCHAR(255) NOT NULL`);
            }
            else if (hasOldColumn && hasNewColumn) {
                logger_1.Logger.info(`Removendo coluna duplicada ${mapping.old}`);
                await db.query(`ALTER TABLE reseller_plans DROP COLUMN \`${mapping.old}\``);
            }
        }
        logger_1.Logger.info('✅ Colunas da tabela reseller_plans corrigidas!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao corrigir colunas da tabela reseller_plans:', error);
        throw error;
    }
}
async function down(db) {
    logger_1.Logger.info('Revertendo correções da tabela reseller_plans...');
    try {
        // Reverter renomeações (se necessário)
        const [columns] = await db.query('DESCRIBE reseller_plans');
        const reverseMappings = [
            { old: 'name', new: 'nome' },
            { old: 'disk_space', new: 'espaco' },
            { old: 'ram_memory', new: 'memoria_ram' },
            { old: 'max_hotels', new: 'max_servidores' }
        ];
        for (const mapping of reverseMappings) {
            if (columns.some((col) => col.Field === mapping.old)) {
                await db.query(`ALTER TABLE reseller_plans CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` INT NOT NULL`);
            }
        }
        logger_1.Logger.info('Correções da tabela reseller_plans revertidas com sucesso!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter correções da tabela reseller_plans:', error);
        throw error;
    }
}
//# sourceMappingURL=019_fix_reseller_plans_columns.js.map