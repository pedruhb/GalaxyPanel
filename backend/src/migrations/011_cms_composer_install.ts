import Database from '../config/database'
import { Logger } from '../utils/logger'

export const up = async (db: any): Promise<void> => {
  try {
    Logger.info('Adicionando campo run_composer_install à tabela cms...')

    await db.queryPanel(`
      ALTER TABLE cms
      ADD COLUMN run_composer_install BOOLEAN DEFAULT FALSE AFTER config_content
    `)

    Logger.info('Campo run_composer_install adicionado com sucesso!')
  } catch (error) {
    Logger.error('Erro ao adicionar campo run_composer_install:', error)
    throw error
  }
}

export const down = async (db: any): Promise<void> => {
  try {
    Logger.info('Removendo campo run_composer_install da tabela cms...')

    await db.queryPanel(`
      ALTER TABLE cms
      DROP COLUMN run_composer_install
    `)

    Logger.info('Campo run_composer_install removido com sucesso!')
  } catch (error) {
    Logger.error('Erro ao remover campo run_composer_install:', error)
    throw error
  }
}
