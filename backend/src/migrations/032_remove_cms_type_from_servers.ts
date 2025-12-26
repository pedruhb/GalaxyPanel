import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Executando migração 032: Removendo coluna cms_type da tabela servers')

    // Verificar se a coluna cms_type existe
    const [columns] = await db.queryPanel(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'servers'
        AND COLUMN_NAME = 'cms_type'
    `)

    if (columns.length > 0) {
      Logger.info('Removendo coluna cms_type da tabela servers...')
      await db.queryPanel('ALTER TABLE servers DROP COLUMN cms_type')
      Logger.info('Coluna cms_type removida com sucesso')
    } else {
      Logger.info('Coluna cms_type não existe, pulando remoção...')
    }

    Logger.info('Migração 032 concluída com sucesso')
  } catch (error) {
    Logger.error('Erro na migração 032:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Revertendo migração 032: Restaurando coluna cms_type na tabela servers')

    // Verificar se a coluna cms_type não existe
    const [columns] = await db.queryPanel(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'servers'
        AND COLUMN_NAME = 'cms_type'
    `)

    if (columns.length === 0) {
      Logger.info('Restaurando coluna cms_type na tabela servers...')
      await db.queryPanel(`
        ALTER TABLE servers
        ADD COLUMN cms_type ENUM('cosmic', 'brain') DEFAULT 'cosmic'
      `)
      Logger.info('Coluna cms_type restaurada com sucesso')
    } else {
      Logger.info('Coluna cms_type já existe, pulando restauração...')
    }

    Logger.info('Migração 032 revertida com sucesso')
  } catch (error) {
    Logger.error('Erro ao reverter migração 032:', error)
    throw error
  }
}

