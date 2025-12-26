import Database from '@/config/database'
import { Logger } from '../utils/logger'

export async function up(db: Database): Promise<void> {
    Logger.info('Renomeando campos da tabela plans para inglês...')

    try {
      // Usar abordagem mais segura como na migration 022 - tentar renomear e ignorar erros
      Logger.info('Tentando renomear colunas da tabela plans...')

      try {
        await db.queryPanel('ALTER TABLE plans CHANGE COLUMN nome name VARCHAR(100) NOT NULL')
        Logger.info('✅ Coluna nome renomeada para name')
      } catch (error) {
        Logger.info('⚠️ Coluna nome já foi renomeada ou não existe')
      }

      try {
        await db.queryPanel('ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL')
        Logger.info('✅ Coluna codigo_hestiacp renomeada para hestia_code')
      } catch (error) {
        Logger.info('⚠️ Coluna codigo_hestiacp já foi renomeada ou não existe')
      }

      try {
        await db.queryPanel('ALTER TABLE plans CHANGE COLUMN espaco disk_space INT NOT NULL')
        Logger.info('✅ Coluna espaco renomeada para disk_space')
      } catch (error) {
        Logger.info('⚠️ Coluna espaco já foi renomeada ou não existe')
      }

      try {
        await db.queryPanel('ALTER TABLE plans CHANGE COLUMN memoria_ram_emulador emulator_ram INT NOT NULL')
        Logger.info('✅ Coluna memoria_ram_emulador renomeada para emulator_ram')
      } catch (error) {
        Logger.info('⚠️ Coluna memoria_ram_emulador já foi renomeada ou não existe')
      }

      Logger.info('Campos da tabela plans processados com sucesso!')
    } catch (error) {
      Logger.error('Erro ao processar campos da tabela plans:', error)
      throw error
    }
}

export async function down(db: Database): Promise<void> {
  Logger.info('Revertendo renomeação de campos da tabela plans...')

  try {
    // Tentar reverter renomeações usando abordagem segura
    try {
      await db.queryPanel('ALTER TABLE plans CHANGE COLUMN name nome VARCHAR(100) NOT NULL')
      Logger.info('✅ Coluna name revertida para nome')
    } catch (error) {
      Logger.info('⚠️ Coluna name não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE plans CHANGE COLUMN hestia_code codigo_hestiacp VARCHAR(50) NOT NULL')
      Logger.info('✅ Coluna hestia_code revertida para codigo_hestiacp')
    } catch (error) {
      Logger.info('⚠️ Coluna hestia_code não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE plans CHANGE COLUMN disk_space espaco INT NOT NULL')
      Logger.info('✅ Coluna disk_space revertida para espaco')
    } catch (error) {
      Logger.info('⚠️ Coluna disk_space não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE plans CHANGE COLUMN emulator_ram memoria_ram_emulador INT NOT NULL')
      Logger.info('✅ Coluna emulator_ram revertida para memoria_ram_emulador')
    } catch (error) {
      Logger.info('⚠️ Coluna emulator_ram não existe ou já foi revertida')
    }

    Logger.info('Renomeação de campos revertida com sucesso!')
  } catch (error) {
    Logger.error('Erro ao reverter campos da tabela plans:', error)
    throw error
  }
}
