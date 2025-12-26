import Database from '@/config/database'
import { Logger } from '../utils/logger'

export async function up(db: any): Promise<void> {
  Logger.info('🔧 Adicionando coluna vcores à tabela plans...')

  try {
    // Verificar se a coluna já existe
    const columns = await db.queryPanel(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'plans'
        AND COLUMN_NAME = 'vcores'
    `)

    if (!columns || columns.length === 0) {
      // Adicionar coluna vcores após emulator_ram
      await db.queryPanel(`
        ALTER TABLE plans
        ADD COLUMN vcores INT NOT NULL DEFAULT 1
        AFTER emulator_ram
      `)
      Logger.info('✅ Coluna vcores adicionada à tabela plans!')
    } else {
      Logger.info('⚠️ Coluna vcores já existe na tabela plans')
    }

    // Atualizar valores existentes para garantir que não sejam NULL
    await db.queryPanel(`
      UPDATE plans
      SET vcores = 1
      WHERE vcores IS NULL OR vcores = 0
    `)

    Logger.info('✅ Migration 029 concluída com sucesso!')
  } catch (error: any) {
    Logger.error('❌ Erro ao adicionar coluna vcores:', error)
    throw error
  }
}

export async function down(db: any): Promise<void> {
  Logger.info('Revertendo migration 029: Removendo coluna vcores da tabela plans...')

  try {
    // Verificar se a coluna existe antes de remover
    const columns = await db.queryPanel(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'plans'
        AND COLUMN_NAME = 'vcores'
    `)

    if (columns && columns.length > 0) {
      await db.queryPanel('ALTER TABLE plans DROP COLUMN vcores')
      Logger.info('✅ Coluna vcores removida da tabela plans!')
    } else {
      Logger.info('⚠️ Coluna vcores não existe na tabela plans')
    }
  } catch (error: any) {
    Logger.error('❌ Erro ao remover coluna vcores:', error)
    throw error
  }
}

