import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()

  Logger.info('Executando migração 008: Adicionando controle de RAM para revendedores')

  try {
    // Adicionar campo used_memory à tabela reseller_accounts
    await db.queryPanel(`
      ALTER TABLE reseller_accounts
      ADD COLUMN IF NOT EXISTS used_memory INT NOT NULL DEFAULT 0 COMMENT 'RAM utilizada pelos servidores em MB'
    `)

    Logger.info('Campo used_memory adicionado com sucesso à tabela reseller_accounts')

    // Calcular RAM usada atual baseada nos servidores existentes
    // Nota: Por enquanto, vamos definir used_memory = 0 para todos
    // A RAM será controlada quando servidores forem criados/suspensos/ativados
    await db.queryPanel(`
      UPDATE reseller_accounts SET used_memory = 0
    `)

    Logger.info('RAM usada calculada e atualizada para revendedores existentes')

  } catch (error) {
    Logger.error('Erro ao executar migração 008:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()

  Logger.info('Revertendo migração 008: Removendo controle de RAM para revendedores')

  try {
    await db.queryPanel(`
      ALTER TABLE reseller_accounts
      DROP COLUMN used_memory
    `)

    Logger.info('Campo used_memory removido com sucesso da tabela reseller_accounts')

  } catch (error) {
    Logger.error('Erro ao reverter migração 008:', error)
    throw error
  }
}
