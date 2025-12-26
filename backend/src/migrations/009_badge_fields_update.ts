import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()

  Logger.info('Executando migração 009: Atualizando campos da tabela badges')

  try {
    // Adicionar campos necessários para o sistema de badges
    await db.queryPanel(`
      ALTER TABLE badges
      ADD COLUMN IF NOT EXISTS image_path VARCHAR(255) DEFAULT NULL COMMENT 'Caminho da imagem do emblema',
      ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE COMMENT 'Se o emblema está ativo',
      ADD COLUMN IF NOT EXISTS created_by INT DEFAULT NULL COMMENT 'ID do administrador que criou',
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Data de atualização'
    `)

    Logger.info('Campos adicionados com sucesso à tabela badges')

    // Atualizar registros existentes para ter created_by baseado em user_id
    await db.queryPanel(`
      UPDATE badges SET created_by = user_id WHERE created_by IS NULL
    `)

    Logger.info('Registros existentes atualizados')

  } catch (error) {
    Logger.error('Erro ao executar migração 009:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()

  Logger.info('Revertendo migração 009: Removendo campos da tabela badges')

  try {
    await db.queryPanel(`
      ALTER TABLE badges
      DROP COLUMN IF EXISTS image_path,
      DROP COLUMN IF EXISTS is_active,
      DROP COLUMN IF EXISTS created_by,
      DROP COLUMN IF EXISTS updated_at
    `)

    Logger.info('Campos removidos com sucesso da tabela badges')

  } catch (error) {
    Logger.error('Erro ao reverter migração 009:', error)
    throw error
  }
}
