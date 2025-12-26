import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('🔄 Adicionando coluna allowed_plans à tabela cms...')

    // Verificar se a coluna já existe
    const columns = await db.queryPanel(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'cms'
      AND TABLE_SCHEMA = DATABASE()
      AND COLUMN_NAME = 'allowed_plans'
    `) as any[]

    if (!columns || columns.length === 0) {
      // Adicionar coluna allowed_plans como JSON
      await db.queryPanel(`
        ALTER TABLE cms
        ADD COLUMN allowed_plans JSON NULL DEFAULT NULL
        COMMENT 'IDs dos planos que podem usar esta CMS'
      `)

      Logger.info('✅ Coluna allowed_plans adicionada à tabela cms')
    } else {
      Logger.info('ℹ️ Coluna allowed_plans já existe na tabela cms')
    }

  } catch (error) {
    Logger.error('Erro ao adicionar coluna allowed_plans à tabela cms:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('🔄 Removendo coluna allowed_plans da tabela cms...')

    // Verificar se a coluna existe antes de tentar remover
    const columns = await db.queryPanel(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'cms'
      AND TABLE_SCHEMA = DATABASE()
      AND COLUMN_NAME = 'allowed_plans'
    `) as any[]

    if (columns && columns.length > 0) {
      await db.queryPanel('ALTER TABLE cms DROP COLUMN allowed_plans')
      Logger.info('✅ Coluna allowed_plans removida da tabela cms')
    } else {
      Logger.info('ℹ️ Coluna allowed_plans não existe na tabela cms')
    }

  } catch (error) {
    Logger.error('Erro ao remover coluna allowed_plans da tabela cms:', error)
    throw error
  }
}
