import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Executando migration: Sistema de Revendedores')

    // Criar tabela de planos de revendedor
    await db.queryPanel(`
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
    `)

    // Criar tabela de contas de revendedor
    await db.queryPanel(`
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
    `)

    // Inserir alguns planos padrão
    await db.queryPanel(`
      INSERT IGNORE INTO reseller_plans (name, description, max_hotels, max_disk_space, price) VALUES
      ('Starter', 'Plano básico para revendedores iniciantes', 2, 2048, 9.99),
      ('Professional', 'Plano profissional com mais recursos', 5, 5120, 19.99),
      ('Enterprise', 'Plano empresarial completo', 10, 10240, 39.99)
    `)

    Logger.info('Migration concluída: Sistema de Revendedores')
  } catch (error) {
    Logger.error('Erro na migration:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Revertendo migration: Sistema de Revendedores')

    // Remover tabelas (a ordem importa por causa das foreign keys)
    await db.queryPanel('DROP TABLE IF EXISTS reseller_accounts')
    await db.queryPanel('DROP TABLE IF EXISTS reseller_plans')

    Logger.info('Migration revertida: Sistema de Revendedores')
  } catch (error) {
    Logger.error('Erro ao reverter migration:', error)
    throw error
  }
}
