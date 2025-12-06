"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const logger_1 = __importDefault(require("../utils/logger"));
exports.default = {
    name: '022_complete_database_fix',
    async up(db) {
        logger_1.default.info('🔧 Aplicando correções completas do banco de dados...');
        try {
            // === RESELLER_PLANS ===
            logger_1.default.info('Corrigindo tabela reseller_plans...');
            const [resellerColumns] = await db.query('DESCRIBE reseller_plans');
            // Remover colunas duplicadas em português
            if (resellerColumns.some(col => col.Field === 'nome')) {
                await db.query('ALTER TABLE reseller_plans DROP COLUMN nome');
                logger_1.default.info('Removida coluna duplicada: nome');
            }
            // Renomear colunas em português
            if (resellerColumns.some(col => col.Field === 'espaco')) {
                await db.query('ALTER TABLE reseller_plans CHANGE COLUMN espaco disk_space INT NOT NULL');
                logger_1.default.info('Renomeada coluna: espaco -> disk_space');
            }
            if (resellerColumns.some(col => col.Field === 'memoria_ram')) {
                await db.query('ALTER TABLE reseller_plans CHANGE COLUMN memoria_ram ram_memory INT NOT NULL');
                logger_1.default.info('Renomeada coluna: memoria_ram -> ram_memory');
            }
            if (resellerColumns.some(col => col.Field === 'max_servidores')) {
                await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_servidores max_hotels INT NOT NULL');
                logger_1.default.info('Renomeada coluna: max_servidores -> max_hotels');
            }
            // === PLANS ===
            logger_1.default.info('Corrigindo tabela plans...');
            const [plansColumns] = await db.query('DESCRIBE plans');
            // Remover colunas duplicadas em português
            if (plansColumns.some(col => col.Field === 'nome')) {
                await db.query('ALTER TABLE plans DROP COLUMN nome');
                logger_1.default.info('Removida coluna duplicada: nome (plans)');
            }
            if (plansColumns.some(col => col.Field === 'espaco')) {
                await db.query('ALTER TABLE plans DROP COLUMN espaco');
                logger_1.default.info('Removida coluna duplicada: espaco (plans)');
            }
            // Renomear colunas em português
            if (plansColumns.some(col => col.Field === 'codigo_hestiacp')) {
                await db.query('ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL');
                logger_1.default.info('Renomeada coluna: codigo_hestiacp -> hestia_code');
            }
            if (plansColumns.some(col => col.Field === 'memoria_ram_emulador')) {
                await db.query('ALTER TABLE plans CHANGE COLUMN memoria_ram_emulador emulator_ram INT NOT NULL');
                logger_1.default.info('Renomeada coluna: memoria_ram_emulador -> emulator_ram');
            }
            // === SERVERS ===
            logger_1.default.info('Corrigindo tabela servers...');
            const [serversColumns] = await db.query('DESCRIBE servers');
            // Renomear colunas em português
            if (serversColumns.some(col => col.Field === 'cliente_email')) {
                await db.query('ALTER TABLE servers CHANGE COLUMN cliente_email client_email VARCHAR(255) NOT NULL');
                logger_1.default.info('Renomeada coluna: cliente_email -> client_email');
            }
            if (serversColumns.some(col => col.Field === 'porta_tcp')) {
                await db.query('ALTER TABLE servers CHANGE COLUMN porta_tcp tcp_port INT NOT NULL');
                logger_1.default.info('Renomeada coluna: porta_tcp -> tcp_port');
            }
            if (serversColumns.some(col => col.Field === 'porta_mus')) {
                await db.query('ALTER TABLE servers CHANGE COLUMN porta_mus mus_port INT NOT NULL');
                logger_1.default.info('Renomeada coluna: porta_mus -> mus_port');
            }
            if (serversColumns.some(col => col.Field === 'porta_nitro')) {
                await db.query('ALTER TABLE servers CHANGE COLUMN porta_nitro nitro_port INT NOT NULL');
                logger_1.default.info('Renomeada coluna: porta_nitro -> nitro_port');
            }
            logger_1.default.info('✅ Correções completas do banco aplicadas com sucesso!');
            // Verificar resultado final
            const [finalReseller] = await db.query('DESCRIBE reseller_plans');
            const [finalPlans] = await db.query('DESCRIBE plans');
            const [finalServers] = await db.query('DESCRIBE servers');
            logger_1.default.info('Resultado final:');
            logger_1.default.info('RESELLER_PLANS:', finalReseller.map(c => c.Field));
            logger_1.default.info('PLANS:', finalPlans.map(c => c.Field));
            logger_1.default.info('SERVERS:', finalServers.map(c => c.Field));
        }
        catch (error) {
            logger_1.default.error('Erro ao aplicar correções completas do banco:', error);
            throw error;
        }
    },
    async down(db) {
        logger_1.default.info('Revertendo correções completas do banco...');
        try {
            // Reverter servers
            const [serversColumns] = await db.query('DESCRIBE servers');
            if (serversColumns.some(col => col.Field === 'client_email')) {
                await db.query('ALTER TABLE servers CHANGE COLUMN client_email cliente_email VARCHAR(255) NOT NULL');
            }
            if (serversColumns.some(col => col.Field === 'tcp_port')) {
                await db.query('ALTER TABLE servers CHANGE COLUMN tcp_port porta_tcp INT NOT NULL');
            }
            if (serversColumns.some(col => col.Field === 'mus_port')) {
                await db.query('ALTER TABLE servers CHANGE COLUMN mus_port porta_mus INT NOT NULL');
            }
            if (serversColumns.some(col => col.Field === 'nitro_port')) {
                await db.query('ALTER TABLE servers CHANGE COLUMN nitro_port porta_nitro INT NOT NULL');
            }
            // Reverter plans
            const [plansColumns] = await db.query('DESCRIBE plans');
            if (plansColumns.some(col => col.Field === 'hestia_code')) {
                await db.query('ALTER TABLE plans CHANGE COLUMN hestia_code codigo_hestiacp VARCHAR(50) NOT NULL');
            }
            if (plansColumns.some(col => col.Field === 'emulator_ram')) {
                await db.query('ALTER TABLE plans CHANGE COLUMN emulator_ram memoria_ram_emulador INT NOT NULL');
            }
            // Reverter reseller_plans
            const [resellerColumns] = await db.query('DESCRIBE reseller_plans');
            if (resellerColumns.some(col => col.Field === 'disk_space')) {
                await db.query('ALTER TABLE reseller_plans CHANGE COLUMN disk_space espaco INT NOT NULL');
            }
            if (resellerColumns.some(col => col.Field === 'ram_memory')) {
                await db.query('ALTER TABLE reseller_plans CHANGE COLUMN ram_memory memoria_ram INT NOT NULL');
            }
            if (resellerColumns.some(col => col.Field === 'max_hotels')) {
                await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_hotels max_servidores INT NOT NULL');
            }
            logger_1.default.info('Correções completas do banco revertidas!');
        }
        catch (error) {
            logger_1.default.error('Erro ao reverter correções completas do banco:', error);
            throw error;
        }
    }
};
//# sourceMappingURL=022_complete_database_fix.js.map