import Database from '@/config/database'
import { Logger } from '@/utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()
  
  try {
    Logger.info('🔄 Migration 030: Adicionando coluna reseller_id à tabela servers...')

    // Verificar se a coluna já existe
    const columns = await db.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'servers' 
      AND COLUMN_NAME = 'reseller_id'
    `)

    if (columns.length === 0) {
      // Verificar se a tabela reseller_accounts existe
      const resellerTable = await db.query(`
        SELECT TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'reseller_accounts'
      `)

      if (resellerTable.length === 0) {
        Logger.warn('⚠️ Tabela reseller_accounts não existe. Criando coluna reseller_id sem foreign key.')
        // Adicionar apenas a coluna e o índice, sem foreign key
        await db.query(`
          ALTER TABLE servers
          ADD COLUMN reseller_id INT NULL DEFAULT NULL
        `)
        await db.query(`
          ALTER TABLE servers
          ADD INDEX idx_reseller_id (reseller_id)
        `)
      } else {
        // Adicionar coluna, índice e foreign key
        await db.query(`
          ALTER TABLE servers
          ADD COLUMN reseller_id INT NULL DEFAULT NULL
        `)
        await db.query(`
          ALTER TABLE servers
          ADD INDEX idx_reseller_id (reseller_id)
        `)
        await db.query(`
          ALTER TABLE servers
          ADD CONSTRAINT fk_servers_reseller_id 
            FOREIGN KEY (reseller_id) 
            REFERENCES reseller_accounts(id) 
            ON DELETE SET NULL
        `)
      }
      Logger.info('✅ Coluna reseller_id adicionada à tabela servers')
    } else {
      Logger.info('⚠️ Coluna reseller_id já existe na tabela servers')
      
      // Verificar se a foreign key existe, se não, criar
      const fkExists = await db.query(`
        SELECT CONSTRAINT_NAME 
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'servers' 
        AND CONSTRAINT_NAME = 'fk_servers_reseller_id'
      `)

      if (fkExists.length === 0) {
        const resellerTable = await db.query(`
          SELECT TABLE_NAME 
          FROM INFORMATION_SCHEMA.TABLES 
          WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'reseller_accounts'
        `)

        if (resellerTable.length > 0) {
          await db.query(`
            ALTER TABLE servers
            ADD CONSTRAINT fk_servers_reseller_id 
              FOREIGN KEY (reseller_id) 
              REFERENCES reseller_accounts(id) 
              ON DELETE SET NULL
          `)
          Logger.info('✅ Foreign key fk_servers_reseller_id criada')
        }
      }
    }

    // Verificar se dono_tipo existe e ajustar valores de reseller_id baseado nele
    const donoTipoColumn = await db.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'servers' 
      AND COLUMN_NAME = 'dono_tipo'
    `)

    if (donoTipoColumn.length > 0) {
      // Atualizar reseller_id baseado em dono_tipo (se reseller_id estiver NULL)
      await db.query(`
        UPDATE servers 
        SET reseller_id = NULL 
        WHERE (dono_tipo = 'admin' OR dono_tipo IS NULL) 
        AND reseller_id IS NULL
      `)
      Logger.info('✅ Valores de reseller_id ajustados baseado em dono_tipo')
    }

    Logger.info('✅ Migration 030 concluída com sucesso')
  } catch (error) {
    Logger.error('❌ Erro na migration 030:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()
  
  try {
    Logger.info('🔄 Revertendo migration 030: Removendo coluna reseller_id da tabela servers...')

    // Verificar se a foreign key existe
    const fkExists = await db.query(`
      SELECT CONSTRAINT_NAME 
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'servers' 
      AND CONSTRAINT_NAME = 'fk_servers_reseller_id'
    `)

    if (fkExists.length > 0) {
      await db.query('ALTER TABLE servers DROP FOREIGN KEY fk_servers_reseller_id')
      Logger.info('✅ Foreign key fk_servers_reseller_id removida')
    }

    // Remover índice
    const indexExists = await db.query(`
      SHOW INDEX FROM servers WHERE Key_name = 'idx_reseller_id'
    `)

    if (indexExists.length > 0) {
      await db.query('ALTER TABLE servers DROP INDEX idx_reseller_id')
      Logger.info('✅ Índice idx_reseller_id removido')
    }

    // Remover coluna
    const columns = await db.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'servers' 
      AND COLUMN_NAME = 'reseller_id'
    `)

    if (columns.length > 0) {
      await db.query('ALTER TABLE servers DROP COLUMN reseller_id')
      Logger.info('✅ Coluna reseller_id removida da tabela servers')
    } else {
      Logger.info('⚠️ Coluna reseller_id não existe na tabela servers')
    }

    Logger.info('✅ Reversão da migration 030 concluída')
  } catch (error) {
    Logger.error('❌ Erro ao reverter migration 030:', error)
    throw error
  }
}

