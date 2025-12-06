"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const logger_1 = __importDefault(require("../utils/logger"));
exports.default = {
    name: '019_fix_reseller_plans_columns',
    async up(db) {
        logger_1.default.info('🔧 Corrigindo colunas da tabela reseller_plans...');
        try {
            // Verificar estrutura atual
            const [columns] = await db.query('DESCRIBE reseller_plans');
            logger_1.default.info('Colunas atuais em reseller_plans:', columns.map(c => c.Field));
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
                    logger_1.default.info(`Renomeando coluna ${mapping.old} para ${mapping.new}`);
                    await db.query(`ALTER TABLE reseller_plans CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` VARCHAR(255) NOT NULL`);
                }
                else if (hasOldColumn && hasNewColumn) {
                    logger_1.default.info(`Removendo coluna duplicada ${mapping.old}`);
                    await db.query(`ALTER TABLE reseller_plans DROP COLUMN \`${mapping.old}\``);
                }
            }
            logger_1.default.info('✅ Colunas da tabela reseller_plans corrigidas!');
        }
        catch (error) {
            logger_1.default.error('Erro ao corrigir colunas da tabela reseller_plans:', error);
            throw error;
        }
    },
    async down(db) {
        logger_1.default.info('Revertendo correções da tabela reseller_plans...');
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
                const hasOldColumn = columns.some(col => col.Field === mapping.old);
                if (hasOldColumn) {
                    logger_1.default.info(`Revertendo coluna ${mapping.old} para ${mapping.new}`);
                    await db.query(`ALTER TABLE reseller_plans CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` VARCHAR(255) NOT NULL`);
                }
            }
            logger_1.default.info('Correções da tabela reseller_plans revertidas!');
        }
        catch (error) {
            logger_1.default.error('Erro ao reverter correções da tabela reseller_plans:', error);
            throw error;
        }
    }
};
//# sourceMappingURL=019_fix_reseller_plans_columns.js.map