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
        logger_1.Logger.info('Executando migração: Sistema de Auditoria');
        // Dropar tabela existente para recriar com estrutura correta
        await db.query('DROP TABLE IF EXISTS audit_logs');
        // Tabela principal de auditoria
        await db.query(`
      CREATE TABLE audit_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NULL,
        user_type ENUM('admin', 'reseller', 'user') NOT NULL,
        user_name VARCHAR(255) NULL,
        action VARCHAR(100) NOT NULL,
        resource_type VARCHAR(50) NOT NULL,
        resource_id VARCHAR(100) NULL,
        resource_name VARCHAR(255) NULL,
        description TEXT NOT NULL,
        old_values JSON NULL,
        new_values JSON NULL,
        ip_address VARCHAR(45) NULL,
        user_agent TEXT NULL,
        session_id VARCHAR(255) NULL,
        reseller_id INT NULL,
        reseller_name VARCHAR(255) NULL,
        severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
        status ENUM('success', 'failed', 'warning') DEFAULT 'success',
        metadata JSON NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        INDEX idx_user_id (user_id),
        INDEX idx_user_type (user_type),
        INDEX idx_action (action),
        INDEX idx_resource_type (resource_type),
        INDEX idx_resource_id (resource_id),
        INDEX idx_reseller_id (reseller_id),
        INDEX idx_severity (severity),
        INDEX idx_status (status),
        INDEX idx_created_at (created_at),
        INDEX idx_ip_address (ip_address),

        FOREIGN KEY (user_id) REFERENCES administrators(id) ON DELETE SET NULL,
        FOREIGN KEY (reseller_id) REFERENCES reseller_accounts(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Tabela de sessões de personificação
        await db.query(`
      CREATE TABLE IF NOT EXISTS impersonation_sessions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        impersonator_id INT NOT NULL,
        impersonator_type ENUM('admin', 'reseller') NOT NULL,
        target_user_id INT NOT NULL,
        target_user_type ENUM('reseller', 'user') NOT NULL,
        session_token VARCHAR(255) NOT NULL UNIQUE,
        started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP NOT NULL,
        ip_address VARCHAR(45) NOT NULL,
        user_agent TEXT NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        actions_performed INT DEFAULT 0,
        ended_at TIMESTAMP NULL,

        INDEX idx_session_token (session_token),
        INDEX idx_impersonator_id (impersonator_id),
        INDEX idx_target_user_id (target_user_id),
        INDEX idx_is_active (is_active),
        INDEX idx_expires_at (expires_at),

        FOREIGN KEY (impersonator_id) REFERENCES administrators(id) ON DELETE CASCADE,
        FOREIGN KEY (target_user_id) REFERENCES administrators(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Tabela de configurações de auditoria
        await db.query(`
      CREATE TABLE IF NOT EXISTS audit_settings (
        id INT PRIMARY KEY AUTO_INCREMENT,
        setting_key VARCHAR(100) NOT NULL UNIQUE,
        setting_value JSON NOT NULL,
        description TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        INDEX idx_setting_key (setting_key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Inserir configurações padrão
        await db.query(`
      INSERT IGNORE INTO audit_settings (setting_key, setting_value, description) VALUES
      ('retention_days', '90', 'Dias para manter logs de auditoria'),
      ('max_logs_per_page', '50', 'Máximo de logs por página'),
      ('enable_detailed_logging', 'true', 'Habilitar logging detalhado'),
      ('alert_on_critical', 'true', 'Alertar em ações críticas'),
      ('enable_impersonation', 'true', 'Habilitar personificação'),
      ('impersonation_timeout', '7200', 'Timeout da personificação em segundos (2 horas)')
    `);
        // Criar trigger para limpeza automática (opcional)
        await db.query(`
      CREATE EVENT IF NOT EXISTS cleanup_audit_logs
      ON SCHEDULE EVERY 1 DAY
      DO
        DELETE FROM audit_logs
        WHERE created_at < DATE_SUB(NOW(), INTERVAL (
          SELECT JSON_UNQUOTE(setting_value) FROM audit_settings
          WHERE setting_key = 'retention_days'
        ) DAY)
    `);
        logger_1.Logger.info('Migração concluída: Sistema de Auditoria');
    }
    catch (error) {
        logger_1.Logger.error('Erro na migração do sistema de auditoria:', error);
        throw error;
    }
}
async function down() {
    const db = database_1.default.getInstance();
    try {
        logger_1.Logger.info('Revertendo migração: Sistema de Auditoria');
        // Remover event
        await db.query('DROP EVENT IF EXISTS cleanup_audit_logs');
        // Remover tabelas
        await db.query('DROP TABLE IF EXISTS audit_settings');
        await db.query('DROP TABLE IF EXISTS impersonation_sessions');
        await db.query('DROP TABLE IF EXISTS audit_logs');
        logger_1.Logger.info('Migração revertida: Sistema de Auditoria');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter migração do sistema de auditoria:', error);
        throw error;
    }
}
//# sourceMappingURL=005_audit_system.js.map