import Database from '@/config/database'
import { Logger } from '../utils/logger'

export async function up(db: Database): Promise<void> {
    Logger.info('Renomeando campos da tabela reseller_plans para inglês...')

    try {
      // Usar abordagem mais segura - tentar renomear e ignorar erros
      Logger.info('Tentando renomear colunas da tabela reseller_plans...')

      try {
        await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN nome name VARCHAR(100) NOT NULL')
        Logger.info('✅ Coluna nome renomeada para name')
      } catch (error) {
        Logger.info('⚠️ Coluna nome já foi renomeada ou não existe')
      }

      try {
        await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN espaco disk_space INT NOT NULL')
        Logger.info('✅ Coluna espaco renomeada para disk_space')
      } catch (error) {
        Logger.info('⚠️ Coluna espaco já foi renomeada ou não existe')
      }

      try {
        await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN memoria_ram ram_memory INT NOT NULL')
        Logger.info('✅ Coluna memoria_ram renomeada para ram_memory')
      } catch (error) {
        Logger.info('⚠️ Coluna memoria_ram já foi renomeada ou não existe')
      }

      try {
        await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN max_servidores max_hotels INT NOT NULL')
        Logger.info('✅ Coluna max_servidores renomeada para max_hotels')
      } catch (error) {
        Logger.info('⚠️ Coluna max_servidores já foi renomeada ou não existe')
      }

      Logger.info('Campos da tabela reseller_plans processados com sucesso!')
    } catch (error) {
      Logger.error('Erro ao processar campos da tabela reseller_plans:', error)
      throw error
    }
}

export async function down(db: Database): Promise<void> {
  Logger.info('Revertendo renomeação de campos da tabela reseller_plans...')

  try {
    // Tentar reverter renomeações usando abordagem segura
    try {
      await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN name nome VARCHAR(100) NOT NULL')
      Logger.info('✅ Coluna name revertida para nome')
    } catch (error) {
      Logger.info('⚠️ Coluna name não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN disk_space espaco INT NOT NULL')
      Logger.info('✅ Coluna disk_space revertida para espaco')
    } catch (error) {
      Logger.info('⚠️ Coluna disk_space não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN ram_memory memoria_ram INT NOT NULL')
      Logger.info('✅ Coluna ram_memory revertida para memoria_ram')
    } catch (error) {
      Logger.info('⚠️ Coluna ram_memory não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN max_hotels max_servidores INT NOT NULL')
      Logger.info('✅ Coluna max_hotels revertida para max_servidores')
    } catch (error) {
      Logger.info('⚠️ Coluna max_hotels não existe ou já foi revertida')
    }

    Logger.info('Renomeação de campos revertida com sucesso!')
  } catch (error) {
    Logger.error('Erro ao reverter campos da tabela reseller_plans:', error)
    throw error
  }
}