"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
async function up() {
    const db = database_1.default.getInstance();
    try {
        logger_1.Logger.info('🔧 Aplicando correções completas do banco de dados...');
        // === RESELLER_PLANS ===
        logger_1.Logger.info('Corrigindo tabela reseller_plans...');
        try {
            await db.query('ALTER TABLE reseller_plans DROP COLUMN IF EXISTS nome');
            logger_1.Logger.info('✅ Removida coluna duplicada: nome');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna nome não existe ou já foi removida');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN espaco disk_space INT NOT NULL');
            logger_1.Logger.info('✅ Renomeada coluna: espaco -> disk_space');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna espaco já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN memoria_ram ram_memory INT NOT NULL');
            logger_1.Logger.info('✅ Renomeada coluna: memoria_ram -> ram_memory');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna memoria_ram já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_servidores max_hotels INT NOT NULL');
            logger_1.Logger.info('✅ Renomeada coluna: max_servidores -> max_hotels');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna max_servidores já foi renomeada ou não existe');
        }
        // === PLANS ===
        logger_1.Logger.info('Corrigindo tabela plans...');
        try {
            await db.query('ALTER TABLE plans DROP COLUMN IF EXISTS nome');
            logger_1.Logger.info('✅ Removida coluna duplicada: nome (plans)');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna nome (plans) não existe ou já foi removida');
        }
        try {
            await db.query('ALTER TABLE plans DROP COLUMN IF EXISTS espaco');
            logger_1.Logger.info('✅ Removida coluna duplicada: espaco (plans)');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna espaco (plans) não existe ou já foi removida');
        }
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL');
            logger_1.Logger.info('✅ Renomeada coluna: codigo_hestiacp -> hestia_code');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna codigo_hestiacp já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN memoria_ram_emulador emulator_ram INT NOT NULL');
            logger_1.Logger.info('✅ Renomeada coluna: memoria_ram_emulador -> emulator_ram');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna memoria_ram_emulador já foi renomeada ou não existe');
        }
        // === SERVERS ===
        logger_1.Logger.info('Corrigindo tabela servers...');
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN cliente_email client_email VARCHAR(255) NOT NULL');
            logger_1.Logger.info('✅ Renomeada coluna: cliente_email -> client_email');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna cliente_email já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN porta_tcp tcp_port INT NOT NULL');
            logger_1.Logger.info('✅ Renomeada coluna: porta_tcp -> tcp_port');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna porta_tcp já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN porta_mus mus_port INT NOT NULL');
            logger_1.Logger.info('✅ Renomeada coluna: porta_mus -> mus_port');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna porta_mus já foi renomeada ou não existe');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN porta_nitro nitro_port INT NOT NULL');
            logger_1.Logger.info('✅ Renomeada coluna: porta_nitro -> nitro_port');
        }
        catch (error) {
            logger_1.Logger.info('⚠️ Coluna porta_nitro já foi renomeada ou não existe');
        }
        logger_1.Logger.info('✅ Correções completas do banco aplicadas com sucesso!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao aplicar correções completas do banco:', error);
        throw error;
    }
}
async function down() {
    const db = database_1.default.getInstance();
    try {
        logger_1.Logger.info('Revertendo correções completas do banco...');
        // Reverter servers
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN client_email cliente_email VARCHAR(255) NOT NULL');
            logger_1.Logger.info('Revertida coluna: client_email -> cliente_email');
        }
        catch (error) {
            logger_1.Logger.info('Coluna client_email não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN tcp_port porta_tcp INT NOT NULL');
            logger_1.Logger.info('Revertida coluna: tcp_port -> porta_tcp');
        }
        catch (error) {
            logger_1.Logger.info('Coluna tcp_port não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN mus_port porta_mus INT NOT NULL');
            logger_1.Logger.info('Revertida coluna: mus_port -> porta_mus');
        }
        catch (error) {
            logger_1.Logger.info('Coluna mus_port não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE servers CHANGE COLUMN nitro_port porta_nitro INT NOT NULL');
            logger_1.Logger.info('Revertida coluna: nitro_port -> porta_nitro');
        }
        catch (error) {
            logger_1.Logger.info('Coluna nitro_port não existe ou já foi revertida');
        }
        // Reverter plans
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN hestia_code codigo_hestiacp VARCHAR(50) NOT NULL');
            logger_1.Logger.info('Revertida coluna: hestia_code -> codigo_hestiacp');
        }
        catch (error) {
            logger_1.Logger.info('Coluna hestia_code não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE plans CHANGE COLUMN emulator_ram memoria_ram_emulador INT NOT NULL');
            logger_1.Logger.info('Revertida coluna: emulator_ram -> memoria_ram_emulador');
        }
        catch (error) {
            logger_1.Logger.info('Coluna emulator_ram não existe ou já foi revertida');
        }
        // Reverter reseller_plans
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN disk_space espaco INT NOT NULL');
            logger_1.Logger.info('Revertida coluna: disk_space -> espaco');
        }
        catch (error) {
            logger_1.Logger.info('Coluna disk_space não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN ram_memory memoria_ram INT NOT NULL');
            logger_1.Logger.info('Revertida coluna: ram_memory -> memoria_ram');
        }
        catch (error) {
            logger_1.Logger.info('Coluna ram_memory não existe ou já foi revertida');
        }
        try {
            await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_hotels max_servidores INT NOT NULL');
            logger_1.Logger.info('Revertida coluna: max_hotels -> max_servidores');
        }
        catch (error) {
            logger_1.Logger.info('Coluna max_hotels não existe ou já foi revertida');
        }
        logger_1.Logger.info('Correções completas do banco revertidas!');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter correções completas do banco:', error);
        throw error;
    }
}
//# sourceMappingURL=022_complete_database_fix.js.map