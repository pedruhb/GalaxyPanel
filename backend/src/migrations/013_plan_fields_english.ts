import Database from '../config/database'
import Logger from '../utils/logger'

export default {
  name: '013_plan_fields_english',

  async up(db: Database): Promise<void> {
    Logger.info('Renomeando campos da tabela plans para inglês...')

    try {
      // Verificar e renomear colunas apenas se ainda estiverem em português
      const [columns] = await db.query('DESCRIBE plans')

      // Renomear colunas em português para inglês
      if (columns.some((col: any) => col.Field === 'nome')) {
        await db.query('ALTER TABLE plans CHANGE COLUMN nome name VARCHAR(100) NOT NULL')
        Logger.info('Coluna nome renomeada para name')
      }

      if (columns.some((col: any) => col.Field === 'codigo_hestiacp')) {
        await db.query('ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL')
        Logger.info('Coluna codigo_hestiacp renomeada para hestia_code')
      }

      if (columns.some((col: any) => col.Field === 'espaco')) {
        await db.query('ALTER TABLE plans CHANGE COLUMN espaco disk_space INT NOT NULL')
        Logger.info('Coluna espaco renomeada para disk_space')
      }

      if (columns.some((col: any) => col.Field === 'memoria_ram_emulador')) {
        await db.query('ALTER TABLE plans CHANGE COLUMN memoria_ram_emulador emulator_ram INT NOT NULL')
        Logger.info('Coluna memoria_ram_emulador renomeada para emulator_ram')
      }

      Logger.info('Campos da tabela plans processados com sucesso!')
    } catch (error) {
      Logger.error('Erro ao processar campos da tabela plans:', error)
      throw error
    }
  },

  async down(db: Database): Promise<void> {
    Logger.info('Revertendo renomeação de campos da tabela plans...')

    try {
      // Reverter apenas se as colunas em inglês existirem
      const [columns] = await db.query('DESCRIBE plans')

      if (columns.some((col: any) => col.Field === 'name')) {
        await db.query('ALTER TABLE plans CHANGE COLUMN name nome VARCHAR(100) NOT NULL')
      }

      if (columns.some((col: any) => col.Field === 'hestia_code')) {
        await db.query('ALTER TABLE plans CHANGE COLUMN hestia_code codigo_hestiacp VARCHAR(50) NOT NULL')
      }

      if (columns.some((col: any) => col.Field === 'disk_space')) {
        await db.query('ALTER TABLE plans CHANGE COLUMN disk_space espaco INT NOT NULL')
      }

      if (columns.some((col: any) => col.Field === 'emulator_ram')) {
        await db.query('ALTER TABLE plans CHANGE COLUMN emulator_ram memoria_ram_emulador INT NOT NULL')
      }

      Logger.info('Renomeação de campos revertida com sucesso!')
    } catch (error) {
      Logger.error('Erro ao reverter campos da tabela plans:', error)
      throw error
    }
  }
}
