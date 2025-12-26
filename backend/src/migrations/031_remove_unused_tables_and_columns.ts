import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(db: Database): Promise<void> {
  Logger.info('Executando migration 031: Removendo tabelas e colunas não utilizadas')

  try {
    // 1. Remover tabelas rares e vip_users
    Logger.info('Removendo tabela rares...')
    await db.queryPanel('DROP TABLE IF EXISTS rares')

    Logger.info('Removendo tabela vip_users...')
    await db.queryPanel('DROP TABLE IF EXISTS vip_users')

    // 2. Verificar e remover tabela configurations (não está sendo usada)
    Logger.info('Removendo tabela configurations...')
    await db.queryPanel('DROP TABLE IF EXISTS configurations')

    // 3. Remover coluna price da tabela resellers_plans
    Logger.info('Removendo coluna price da tabela resellers_plans...')
    try {
      await db.queryPanel('ALTER TABLE reseller_plans DROP COLUMN IF EXISTS price')
    } catch (error: any) {
      if (!error.message?.includes("doesn't exist")) {
        Logger.warn('Erro ao remover coluna price de reseller_plans:', error.message)
      }
    }

    // 4. Remover colunas image_path, is_active e created_by da tabela badges
    Logger.info('Removendo colunas da tabela badges...')
    try {
      await db.queryPanel('ALTER TABLE badges DROP COLUMN IF EXISTS image_path')
    } catch (error: any) {
      if (!error.message?.includes("doesn't exist")) {
        Logger.warn('Erro ao remover coluna image_path de badges:', error.message)
      }
    }

    try {
      await db.queryPanel('ALTER TABLE badges DROP COLUMN IF EXISTS is_active')
    } catch (error: any) {
      if (!error.message?.includes("doesn't exist")) {
        Logger.warn('Erro ao remover coluna is_active de badges:', error.message)
      }
    }

    try {
      await db.queryPanel('ALTER TABLE badges DROP COLUMN IF EXISTS created_by')
    } catch (error: any) {
      if (!error.message?.includes("doesn't exist")) {
        Logger.warn('Erro ao remover coluna created_by de badges:', error.message)
      }
    }

    // 5. Remover colunas price, max_databases e max_domains da tabela plans
    Logger.info('Removendo colunas da tabela plans...')
    try {
      await db.queryPanel('ALTER TABLE plans DROP COLUMN IF EXISTS price')
    } catch (error: any) {
      if (!error.message?.includes("doesn't exist")) {
        Logger.warn('Erro ao remover coluna price de plans:', error.message)
      }
    }

    try {
      await db.queryPanel('ALTER TABLE plans DROP COLUMN IF EXISTS max_databases')
    } catch (error: any) {
      if (!error.message?.includes("doesn't exist")) {
        Logger.warn('Erro ao remover coluna max_databases de plans:', error.message)
      }
    }

    try {
      await db.queryPanel('ALTER TABLE plans DROP COLUMN IF EXISTS max_domains')
    } catch (error: any) {
      if (!error.message?.includes("doesn't exist")) {
        Logger.warn('Erro ao remover coluna max_domains de plans:', error.message)
      }
    }

    // 6. Remover colunas type e min_plan_id da tabela cms
    Logger.info('Removendo colunas da tabela cms...')
    try {
      await db.queryPanel('ALTER TABLE cms DROP COLUMN IF EXISTS type')
    } catch (error: any) {
      if (!error.message?.includes("doesn't exist")) {
        Logger.warn('Erro ao remover coluna type de cms:', error.message)
      }
    }

    try {
      await db.queryPanel('ALTER TABLE cms DROP COLUMN IF EXISTS min_plan_id')
    } catch (error: any) {
      if (!error.message?.includes("doesn't exist")) {
        Logger.warn('Erro ao remover coluna min_plan_id de cms:', error.message)
      }
    }

    // Remover índices relacionados se existirem
    try {
      await db.queryPanel('DROP INDEX IF EXISTS idx_type ON cms')
    } catch (error: any) {
      // Ignorar erro se índice não existir
    }

    try {
      await db.queryPanel('DROP INDEX IF EXISTS idx_min_plan ON cms')
    } catch (error: any) {
      // Ignorar erro se índice não existir
    }

    try {
      await db.queryPanel('DROP INDEX IF EXISTS idx_min_plan_id ON cms')
    } catch (error: any) {
      // Ignorar erro se índice não existir
    }

    Logger.info('Migration 031 concluída com sucesso')
  } catch (error) {
    Logger.error('Erro ao executar migration 031:', error)
    throw error
  }
}

export async function down(db: Database): Promise<void> {
  Logger.info('Revertendo migration 031: Restaurando tabelas e colunas removidas')

  try {
    // Nota: Esta reversão não restaura os dados, apenas a estrutura
    // As tabelas rares, vip_users e configurations não serão recriadas
    // pois não há dados importantes para preservar

    // Restaurar coluna price em reseller_plans
    try {
      await db.queryPanel('ALTER TABLE reseller_plans ADD COLUMN price DECIMAL(10,2) DEFAULT 0.00')
    } catch (error: any) {
      Logger.warn('Erro ao restaurar coluna price em reseller_plans:', error.message)
    }

    // Restaurar colunas em badges
    try {
      await db.queryPanel('ALTER TABLE badges ADD COLUMN image_path VARCHAR(255) DEFAULT NULL')
      await db.queryPanel('ALTER TABLE badges ADD COLUMN is_active BOOLEAN DEFAULT TRUE')
      await db.queryPanel('ALTER TABLE badges ADD COLUMN created_by INT DEFAULT NULL')
    } catch (error: any) {
      Logger.warn('Erro ao restaurar colunas em badges:', error.message)
    }

    // Restaurar colunas em plans
    try {
      await db.queryPanel('ALTER TABLE plans ADD COLUMN price DECIMAL(10,2) DEFAULT 0.00')
      await db.queryPanel('ALTER TABLE plans ADD COLUMN max_databases INT DEFAULT 1')
      await db.queryPanel('ALTER TABLE plans ADD COLUMN max_domains INT DEFAULT 1')
    } catch (error: any) {
      Logger.warn('Erro ao restaurar colunas em plans:', error.message)
    }

    // Restaurar colunas em cms
    try {
      await db.queryPanel('ALTER TABLE cms ADD COLUMN type ENUM(\'cosmic\', \'brain\') DEFAULT \'cosmic\'')
      await db.queryPanel('ALTER TABLE cms ADD COLUMN min_plan_id INT DEFAULT 1')
      await db.queryPanel('CREATE INDEX IF NOT EXISTS idx_type ON cms (type)')
      await db.queryPanel('CREATE INDEX IF NOT EXISTS idx_min_plan_id ON cms (min_plan_id)')
    } catch (error: any) {
      Logger.warn('Erro ao restaurar colunas em cms:', error.message)
    }

    Logger.info('Migration 031 revertida')
  } catch (error) {
    Logger.error('Erro ao reverter migration 031:', error)
    throw error
  }
}

