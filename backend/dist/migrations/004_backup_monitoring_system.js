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
        logger_1.Logger.info('Executando migration: Sistema de Backup e Monitoramento');
        // Tabela para histórico de backups
        await db.query(`
      CREATE TABLE IF NOT EXISTS backup_history (
        id INT PRIMARY KEY AUTO_INCREMENT,
        backup_id VARCHAR(100) NOT NULL UNIQUE,
        type ENUM('manual', 'scheduled', 'emergency') NOT NULL,
        status ENUM('success', 'failed', 'in_progress') NOT NULL,
        start_time TIMESTAMP NOT NULL,
        end_time TIMESTAMP NULL,
        duration_ms INT NULL,
        size_bytes BIGINT NULL,
        file_path VARCHAR(500) NULL,
        error_message TEXT NULL,
        tables_backed_up JSON NULL,
        records_count INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        INDEX idx_backup_id (backup_id),
        INDEX idx_type (type),
        INDEX idx_status (status),
        INDEX idx_start_time (start_time)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Tabela para métricas do sistema
        await db.query(`
      CREATE TABLE IF NOT EXISTS system_metrics (
        id INT PRIMARY KEY AUTO_INCREMENT,
        timestamp TIMESTAMP NOT NULL,
        cpu_usage DECIMAL(5,2) NOT NULL,
        cpu_cores INT NOT NULL,
        memory_total BIGINT NOT NULL,
        memory_used BIGINT NOT NULL,
        memory_free BIGINT NOT NULL,
        disk_total BIGINT NOT NULL,
        disk_used BIGINT NOT NULL,
        disk_free BIGINT NOT NULL,
        network_connections INT NOT NULL,
        process_uptime INT NOT NULL,
        process_memory DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        INDEX idx_timestamp (timestamp)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Tabela para métricas da aplicação
        await db.query(`
      CREATE TABLE IF NOT EXISTS application_metrics (
        id INT PRIMARY KEY AUTO_INCREMENT,
        timestamp TIMESTAMP NOT NULL,
        requests_total INT NOT NULL DEFAULT 0,
        requests_errors INT NOT NULL DEFAULT 0,
        response_time_avg DECIMAL(10,2) NOT NULL DEFAULT 0,
        db_connections_active INT NOT NULL DEFAULT 0,
        db_connections_idle INT NOT NULL DEFAULT 0,
        db_connections_total INT NOT NULL DEFAULT 0,
        db_queries_per_second DECIMAL(10,2) NOT NULL DEFAULT 0,
        cache_hits INT NOT NULL DEFAULT 0,
        cache_misses INT NOT NULL DEFAULT 0,
        cache_hit_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
        active_sessions INT NOT NULL DEFAULT 0,
        total_users INT NOT NULL DEFAULT 0,
        online_users INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        INDEX idx_timestamp (timestamp)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Tabela para sessões ativas de usuário (para métricas)
        await db.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        session_token VARCHAR(255) NOT NULL UNIQUE,
        ip_address VARCHAR(45) NULL,
        user_agent TEXT NULL,
        last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        INDEX idx_user_id (user_id),
        INDEX idx_session_token (session_token),
        INDEX idx_last_activity (last_activity),
        FOREIGN KEY (user_id) REFERENCES administrators(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Tabela para logs de auditoria detalhados
        await db.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NULL,
        action VARCHAR(100) NOT NULL,
        resource_type VARCHAR(50) NULL,
        resource_id VARCHAR(100) NULL,
        description TEXT NULL,
        ip_address VARCHAR(45) NULL,
        user_agent TEXT NULL,
        metadata JSON NULL,
        severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'low',
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        INDEX idx_user_id (user_id),
        INDEX idx_action (action),
        INDEX idx_resource_type (resource_type),
        INDEX idx_timestamp (timestamp),
        INDEX idx_severity (severity)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Tabela para configurações do sistema
        await db.query(`
      CREATE TABLE IF NOT EXISTS system_config (
        id INT PRIMARY KEY AUTO_INCREMENT,
        config_key VARCHAR(100) NOT NULL UNIQUE,
        config_value JSON NULL,
        description TEXT NULL,
        is_system BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        INDEX idx_config_key (config_key),
        INDEX idx_is_system (is_system)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        // Inserir configurações padrão
        await db.query(`
      INSERT IGNORE INTO system_config (config_key, config_value, description, is_system) VALUES
      ('backup.enabled', 'true', 'Habilitar sistema de backup automático', true),
      ('backup.schedule.daily', 'true', 'Executar backup diário', true),
      ('backup.schedule.weekly', 'true', 'Executar backup semanal', true),
      ('backup.schedule.monthly', 'true', 'Executar backup mensal', true),
      ('backup.retention.daily', '7', 'Reter backups diários por X dias', true),
      ('backup.retention.weekly', '4', 'Reter backups semanais por X semanas', true),
      ('backup.retention.monthly', '12', 'Reter backups mensais por X meses', true),
      ('backup.compression', 'true', 'Comprimir arquivos de backup', true),
      ('monitoring.enabled', 'true', 'Habilitar monitoramento do sistema', true),
      ('monitoring.metrics_interval', '60', 'Intervalo de coleta de métricas (segundos)', true),
      ('security.rate_limit.enabled', 'true', 'Habilitar rate limiting', true),
      ('security.max_login_attempts', '5', 'Máximo de tentativas de login', true),
      ('cache.enabled', 'true', 'Habilitar sistema de cache', true),
      ('cache.ttl.default', '300', 'TTL padrão do cache (segundos)', true)
    `);
        logger_1.Logger.info('Migration concluída: Sistema de Backup e Monitoramento');
    }
    catch (error) {
        logger_1.Logger.error('Erro na migration:', error);
        throw error;
    }
}
async function down() {
    const db = database_1.default.getInstance();
    try {
        logger_1.Logger.info('Revertendo migration: Sistema de Backup e Monitoramento');
        // Remover tabelas (ordem importa por causa das foreign keys)
        await db.query('DROP TABLE IF EXISTS audit_logs');
        await db.query('DROP TABLE IF EXISTS user_sessions');
        await db.query('DROP TABLE IF EXISTS application_metrics');
        await db.query('DROP TABLE IF EXISTS system_metrics');
        await db.query('DROP TABLE IF EXISTS backup_history');
        await db.query('DROP TABLE IF EXISTS system_config');
        logger_1.Logger.info('Migration revertida: Sistema de Backup e Monitoramento');
    }
    catch (error) {
        logger_1.Logger.error('Erro ao reverter migration:', error);
        throw error;
    }
}
//# sourceMappingURL=004_backup_monitoring_system.js.map