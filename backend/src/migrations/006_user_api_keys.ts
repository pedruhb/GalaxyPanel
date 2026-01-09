import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Executando migração: Sistema de API Keys para Usuários')

    // Tabela de API keys dos usuários
    await db.queryPanel(`
      CREATE TABLE IF NOT EXISTS user_api_keys (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NOT NULL,
        name VARCHAR(100) NOT NULL,
        api_key VARCHAR(64) NOT NULL UNIQUE,
        permissions JSON NOT NULL DEFAULT ('["emulator.manage", "badges.upload"]'),
        is_active BOOLEAN DEFAULT TRUE,
        last_used_at TIMESTAMP NULL,
        expires_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        INDEX idx_user_id (user_id),
        INDEX idx_api_key (api_key),
        INDEX idx_is_active (is_active),

        -- Removida foreign key para permitir usuários de diferentes tipos
        -- FOREIGN KEY (user_id) REFERENCES administrators(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)

    // Tabela de logs da API
    await db.queryPanel(`
      CREATE TABLE IF NOT EXISTS api_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        api_key_id INT,
        user_id INT,
        endpoint VARCHAR(255) NOT NULL,
        method VARCHAR(10) NOT NULL,
        ip_address VARCHAR(45),
        user_agent TEXT,
        request_data JSON,
        response_status INT,
        response_data JSON,
        execution_time_ms INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        INDEX idx_api_key_id (api_key_id),
        INDEX idx_user_id (user_id),
        INDEX idx_endpoint (endpoint),
        INDEX idx_created_at (created_at),

        FOREIGN KEY (api_key_id) REFERENCES user_api_keys(id) ON DELETE SET NULL,
        FOREIGN KEY (user_id) REFERENCES administrators(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)

    Logger.info('Migração concluída: Sistema de API Keys para Usuários')
  } catch (error) {
    Logger.error('Erro na migração do sistema de API keys:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Revertendo migração: Sistema de API Keys para Usuários')

    // Remover tabelas
    await db.queryPanel('DROP TABLE IF EXISTS api_logs')
    await db.queryPanel('DROP TABLE IF EXISTS user_api_keys')

    Logger.info('Migração revertida: Sistema de API Keys para Usuários')
  } catch (error) {
    Logger.error('Erro ao reverter migração do sistema de API keys:', error)
    throw error
  }
}
