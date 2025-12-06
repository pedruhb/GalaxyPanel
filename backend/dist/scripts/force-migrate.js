#!/usr/bin/env node
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = __importDefault(require("../config/database"));
const logger_1 = __importDefault(require("../utils/logger"));
// Importar migrations que precisam ser executadas
const _013_plan_fields_english_1 = __importDefault(require("../migrations/013_plan_fields_english"));
const _014_reseller_plan_fields_english_1 = __importDefault(require("../migrations/014_reseller_plan_fields_english"));
const _017_servers_fields_english_1 = __importDefault(require("../migrations/017_servers_fields_english"));
async function forceMigrate() {
    const db = database_1.default.getInstance();
    try {
        logger_1.default.info('🔄 FORÇANDO EXECUÇÃO DAS MIGRATIONS DE PADRONIZAÇÃO...');
        await db.connect(require('../config/database').databaseConfig);
        // Executar migrations na ordem correta
        logger_1.default.info('📋 Executando migration 013 (plans)...');
        await _013_plan_fields_english_1.default.up(db);
        logger_1.default.info('📋 Executando migration 014 (reseller_plans)...');
        await _014_reseller_plan_fields_english_1.default.up(db);
        logger_1.default.info('📋 Executando migration 017 (servers)...');
        await _017_servers_fields_english_1.default.up(db);
        logger_1.default.info('✅ TODAS AS MIGRATIONS EXECUTADAS COM SUCESSO!');
        // Verificar resultado
        logger_1.default.info('🔍 Verificando colunas após migração...');
        const [resellerPlans] = await db.query('DESCRIBE reseller_plans');
        logger_1.default.info('RESELLER_PLANS columns:', resellerPlans.map(c => c.Field));
        const [plans] = await db.query('DESCRIBE plans');
        logger_1.default.info('PLANS columns:', plans.map(c => c.Field));
        const [servers] = await db.query('DESCRIBE servers');
        logger_1.default.info('SERVERS columns:', servers.map(c => c.Field));
    }
    catch (error) {
        logger_1.default.error('❌ ERRO NA MIGRAÇÃO FORÇADA:', error);
        process.exit(1);
    }
    finally {
        await db.disconnect();
        process.exit(0);
    }
}
forceMigrate();
//# sourceMappingURL=force-migrate.js.map