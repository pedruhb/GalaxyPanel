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
        logger_1.Logger.info('Executando migration: Sistema de Revendedores');
        // Criar tabela de planos de revendedor
        await db.query(`
      CREATE TABLE IF NOT EXISTS reseller_plans (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        max_hotels INT NOT NULL DEFAULT 1,
        max_disk_space INT NOT NULL DEFAULT 1024, -- MB
        price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        INDEX idx_active (is_active),
        INDEX idx_name (name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Criar tabela de contas de revendedor
        await db.query(`
      CREATE TABLE IF NOT EXISTS reseller_accounts (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(50) NOT NULL UNIQUE,
        email VARCHAR(255) NOT NULL,
        password VARCHAR(255) NOT NULL,
        plan_id INT NOT NULL,
        used_hotels INT NOT NULL DEFAULT 0,
        used_disk_space INT NOT NULL DEFAULT 0, -- MB
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_by INT NOT NULL, -- ID do admin que criou
        last_login TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        FOREIGN KEY (plan_id) REFERENCES reseller_plans(id) ON DELETE CASCADE,
        INDEX idx_username (username),
        INDEX idx_email (email),
        INDEX idx_plan (plan_id),
        INDEX idx_active (is_active),
        INDEX idx_created_by (created_by)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Inserir alguns planos padrão
        await db.query(`
      INSERT IGNORE INTO reseller_plans (name, description, max_hotels, max_disk_space, price) VALUES
      ('Starter', 'Plano básico para revendedores iniciantes', 2, 2048, 9.99),
      ('Professional', 'Plano profissional com mais recursos', 5, 5120, 19.99),
      ('Enterprise', 'Plano empresarial completo', 10, 10240, 39.99)
    `);
        logger_1.Logger.info('Migration concluída: Sistema de Revendedores');
    }
    catch (error) {
        logger_1.Logger.error('Erro na migration:', error);
        throw error;
    }
}
async function down() {
    const db = database_1.default.getInstance();
    try {
        logger_1.Logger.info('Revertendo migration: Sistema de Revendedores');
        // Remover tabelas (a ordem importa por causa das foreign keys)
        await db.query('DROP TABLE IF EXISTS reseller_accounts');
        await db.query('DROP TABLE IF EXISTS reseller_plans');
        logger_1.Logger.info('Migration revertida: Sistema de Revendedores');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter migration:', error);
        throw error;
    }
}
//# sourceMappingURL=003_reseller_system.js.map