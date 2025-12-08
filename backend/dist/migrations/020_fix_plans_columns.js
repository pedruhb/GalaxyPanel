"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const logger_1 = require("../utils/logger");
async function up(db) {
    logger_1.Logger.info('🔧 Corrigindo colunas da tabela plans...');
    try {
        // Verificar estrutura atual
        const [columns] = await db.query('DESCRIBE plans');
        logger_1.Logger.info('Colunas atuais em plans:', columns.map(c => c.Field));
        // Renomear colunas em português para inglês
        const columnMappings = [
            { old: 'nome', new: 'name' },
            { old: 'codigo_hestiacp', new: 'hestia_code' },
            { old: 'espaco', new: 'disk_space' },
            { old: 'memoria_ram_emulador', new: 'emulator_ram' }
        ];
        for (const mapping of columnMappings) {
            const hasOldColumn = columns.some(col => col.Field === mapping.old);
            const hasNewColumn = columns.some(col => col.Field === mapping.new);
            if (hasOldColumn && !hasNewColumn) {
                logger_1.Logger.info(`Renomeando coluna ${mapping.old} para ${mapping.new}`);
                const type = mapping.new === 'disk_space' || mapping.new === 'emulator_ram' ? 'INT NOT NULL' : 'VARCHAR(255) NOT NULL';
                await db.query(`ALTER TABLE plans CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` ${type}`);
            }
            else if (hasOldColumn && hasNewColumn) {
                logger_1.Logger.info(`Removendo coluna duplicada ${mapping.old}`);
                await db.query(`ALTER TABLE plans DROP COLUMN \`${mapping.old}\``);
            }
        }
        logger_1.Logger.info('✅ Colunas da tabela plans corrigidas!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao corrigir colunas da tabela plans:', error);
        throw error;
    }
}
async function down(db) {
    logger_1.Logger.info('Revertendo correções da tabela plans...');
    try {
        // Reverter renomeações (se necessário)
        const [columns] = await db.query('DESCRIBE plans');
        const reverseMappings = [
            { old: 'name', new: 'nome' },
            { old: 'hestia_code', new: 'codigo_hestiacp' },
            { old: 'disk_space', new: 'espaco' },
            { old: 'emulator_ram', new: 'memoria_ram_emulador' }
        ];
        for (const mapping of reverseMappings) {
            if (columns.some((col) => col.Field === mapping.old)) {
                const type = mapping.new === 'espaco' || mapping.new === 'memoria_ram_emulador' ? 'INT NOT NULL' : 'VARCHAR(255) NOT NULL';
                await db.query(`ALTER TABLE plans CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` ${type}`);
            }
        }
        logger_1.Logger.info('Correções da tabela plans revertidas!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter correções da tabela plans:', error);
        throw error;
    }
}
//# sourceMappingURL=020_fix_plans_columns.js.map