"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("fs/promises"));
const path = __importStar(require("path"));
const database_1 = __importDefault(require("../config/database"));
const config_1 = require("../config");
const logger_1 = require("../utils/logger");
class MigrationRunner {
    constructor() {
        this.db = database_1.default.getInstance();
        this.migrationsPath = path.join(__dirname, '..', 'migrations');
    }
    /**
     * Verifica se há migrations que precisam ser re-executadas
     */
    async checkMigrationsNeedReexecution(availableMigrations, executedMigrations) {
        const reexecuteMigrations = [];
        // Migrations específicas que podem precisar ser re-executadas
        const migrationsToCheck = ['013_plan_fields_english', '014_reseller_plan_fields_english', '017_servers_fields_english'];
        for (const migrationName of migrationsToCheck) {
            const migration = availableMigrations.find(m => m.id === migrationName);
            if (migration && executedMigrations.includes(migration.id)) {
                // Verificar se a migration realmente fez efeito
                const needsReexecution = await this.checkMigrationEffect(migration.id);
                if (needsReexecution) {
                    logger_1.Logger.info(`Migration ${migration.id} pode precisar ser re-executada`);
                    reexecuteMigrations.push(migration);
                }
            }
        }
        return reexecuteMigrations;
    }
    /**
     * Verifica se uma migration teve efeito completo
     */
    async checkMigrationEffect(migrationId) {
        try {
            switch (migrationId) {
                case '013_plan_fields_english':
                    // Verificar se colunas em português ainda existem
                    const [plansColumns] = await this.db.query('DESCRIBE plans');
                    const hasPortugueseColumns = plansColumns.some((col) => ['nome', 'codigo_hestiacp', 'espaco', 'memoria_ram_emulador'].includes(col.Field));
                    return hasPortugueseColumns;
                case '014_reseller_plan_fields_english':
                    // Verificar se colunas em português ainda existem
                    const [resellerColumns] = await this.db.query('DESCRIBE reseller_plans');
                    const hasPortugueseColumnsReseller = resellerColumns.some((col) => ['nome', 'espaco', 'memoria_ram', 'max_servidores'].includes(col.Field));
                    return hasPortugueseColumnsReseller;
                case '017_servers_fields_english':
                    // Verificar se colunas em português ainda existem
                    const [serverColumns] = await this.db.query('DESCRIBE servers');
                    const hasPortugueseColumnsServer = serverColumns.some((col) => ['cliente_email', 'porta_tcp', 'porta_mus', 'porta_nitro'].includes(col.Field));
                    return hasPortugueseColumnsServer;
                default:
                    return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao verificar efeito da migration ${migrationId}:`, error);
            return false;
        }
    }
    /**
     * Executa todas as migrations pendentes
     */
    async migrate() {
        logger_1.Logger.info('Iniciando migrations...');
        // Conectar ao banco de dados
        logger_1.Logger.info('Conectando ao banco de dados...');
        await this.db.connect(config_1.databaseConfig);
        logger_1.Logger.info('Conexão estabelecida!');
        await this.createMigrationsTable();
        const executedMigrations = await this.getExecutedMigrations();
        const availableMigrations = await this.getAvailableMigrations();
        const pendingMigrations = availableMigrations.filter(migration => !executedMigrations.includes(migration.id));
        if (pendingMigrations.length === 0) {
            logger_1.Logger.info('Nenhuma migration pendente encontrada.');
            // Verificar se há migrations que precisam ser re-executadas por falha anterior
            logger_1.Logger.info('Verificando se há migrations que precisam ser re-executadas...');
            const reexecuteMigrations = await this.checkMigrationsNeedReexecution(availableMigrations, executedMigrations);
            if (reexecuteMigrations.length > 0) {
                logger_1.Logger.info(`Re-executando ${reexecuteMigrations.length} migration(s) que podem ter falhado...`);
                for (const migration of reexecuteMigrations) {
                    try {
                        logger_1.Logger.info(`Re-executando migration: ${migration.name}`);
                        await migration.up(this.db);
                        await this.recordMigration(migration.id);
                        logger_1.Logger.info(`Migration re-executada com sucesso: ${migration.name}`);
                    }
                    catch (error) {
                        logger_1.Logger.error(`Erro ao re-executar migration ${migration.name}:`, error);
                        throw error;
                    }
                }
            }
            return;
        }
        logger_1.Logger.info(`Executando ${pendingMigrations.length} migration(s)...`);
        for (const migration of pendingMigrations) {
            try {
                logger_1.Logger.info(`Executando migration: ${migration.name}`);
                await migration.up(this.db);
                await this.recordMigration(migration.id);
                logger_1.Logger.info(`Migration executada com sucesso: ${migration.name}`);
            }
            catch (error) {
                logger_1.Logger.error(`Erro ao executar migration ${migration.name}:`, error);
                throw error;
            }
        }
        logger_1.Logger.info('Todas as migrations foram executadas com sucesso!');
    }
    /**
     * Reverte a última migration
     */
    async rollback(steps = 1) {
        logger_1.Logger.info(`Revertendo ${steps} migration(s)...`);
        // Conectar ao banco de dados
        await this.db.connect(config_1.databaseConfig);
        const executedMigrations = await this.getExecutedMigrations();
        if (executedMigrations.length === 0) {
            logger_1.Logger.info('Nenhuma migration para reverter.');
            return;
        }
        const migrationsToRollback = executedMigrations.slice(-steps);
        const availableMigrations = await this.getAvailableMigrations();
        for (const migrationId of migrationsToRollback.reverse()) {
            const migration = availableMigrations.find(m => m.id === migrationId);
            if (migration) {
                try {
                    logger_1.Logger.info(`Revertendo migration: ${migration.name}`);
                    await migration.down(this.db);
                    await this.removeMigration(migration.id);
                    logger_1.Logger.info(`Migration revertida com sucesso: ${migration.name}`);
                }
                catch (error) {
                    logger_1.Logger.error(`Erro ao reverter migration ${migration.name}:`, error);
                    throw error;
                }
            }
        }
        logger_1.Logger.info('Migrations revertidas com sucesso!');
    }
    /**
     * Cria tabela de migrations se não existir
     */
    async createMigrationsTable() {
        const sql = `
      CREATE TABLE IF NOT EXISTS migrations (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `;
        await this.db.query(sql);
    }
    /**
     * Obtém lista de migrations executadas
     */
    async getExecutedMigrations() {
        const sql = 'SELECT id FROM migrations ORDER BY executed_at ASC';
        const rows = await this.db.query(sql);
        return rows.map(row => row.id);
    }
    /**
     * Registra migration como executada
     */
    async recordMigration(id) {
        const sql = 'INSERT INTO migrations (id, name) VALUES (?, ?)';
        const migrationName = id.split('_').slice(1).join('_');
        await this.db.query(sql, [id, migrationName]);
    }
    /**
     * Remove registro de migration
     */
    async removeMigration(id) {
        const sql = 'DELETE FROM migrations WHERE id = ?';
        await this.db.query(sql, [id]);
    }
    /**
     * Carrega migrations disponíveis
     */
    async getAvailableMigrations() {
        const files = await fs.readdir(this.migrationsPath);
        const migrationFiles = files
            .filter(file => file.endsWith('.ts') && !file.includes('.d.ts'))
            .sort();
        const migrations = [];
        for (const file of migrationFiles) {
            const filePath = path.join(this.migrationsPath, file);
            const migrationModule = await Promise.resolve(`${filePath}`).then(s => __importStar(require(s)));
            if (migrationModule.up && migrationModule.down) {
                const id = file.replace('.ts', '');
                const name = id.split('_').slice(1).join('_');
                migrations.push({
                    id,
                    name,
                    up: migrationModule.up,
                    down: migrationModule.down
                });
            }
        }
        return migrations;
    }
    /**
     * Lista status das migrations
     */
    async status() {
        // Conectar ao banco de dados
        await this.db.connect(config_1.databaseConfig);
        const executedMigrations = await this.getExecutedMigrations();
        const availableMigrations = await this.getAvailableMigrations();
        logger_1.Logger.info('=== Status das Migrations ===');
        logger_1.Logger.info(`Executadas: ${executedMigrations.length}`);
        logger_1.Logger.info(`Disponíveis: ${availableMigrations.length}`);
        console.table(availableMigrations.map(migration => ({
            ID: migration.id,
            Name: migration.name,
            Status: executedMigrations.includes(migration.id) ? '✅ Executada' : '⏳ Pendente'
        })));
    }
}
// Função principal
async function main() {
    const args = process.argv.slice(2);
    const command = args[0] || 'migrate';
    const steps = parseInt(args[1]) || 1;
    const runner = new MigrationRunner();
    try {
        switch (command) {
            case 'migrate':
                await runner.migrate();
                break;
            case 'rollback':
                await runner.rollback(steps);
                break;
            case 'status':
                await runner.status();
                break;
            default:
                console.log('Uso: npm run migrate [migrate|rollback|status] [steps]');
                process.exit(1);
        }
    }
    catch (error) {
        logger_1.Logger.error('Erro durante execução das migrations:', error);
        process.exit(1);
    }
}
// Executar se chamado diretamente
if (require.main === module) {
    main();
}
exports.default = MigrationRunner;
//# sourceMappingURL=migrate.js.map