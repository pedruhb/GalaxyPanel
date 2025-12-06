import Database from '../config/database'
import Logger from '../utils/logger'

export default {
  name: '014_reseller_plan_fields_english',

  async up(db: Database): Promise<void> {
    Logger.info('Renomeando campos da tabela reseller_plans para inglês...')

    try {
      // Verificar e renomear colunas apenas se ainda estiverem em português
      const [columns] = await db.query('DESCRIBE reseller_plans')

      // Renomear colunas em português para inglês
      if (columns.some((col: any) => col.Field === 'nome')) {
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN nome name VARCHAR(100) NOT NULL')
        Logger.info('Coluna nome renomeada para name')
      }

      if (columns.some((col: any) => col.Field === 'espaco')) {
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN espaco disk_space INT NOT NULL')
        Logger.info('Coluna espaco renomeada para disk_space')
      }

      if (columns.some((col: any) => col.Field === 'memoria_ram')) {
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN memoria_ram ram_memory INT NOT NULL')
        Logger.info('Coluna memoria_ram renomeada para ram_memory')
      }

      if (columns.some((col: any) => col.Field === 'max_servidores')) {
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_servidores max_hotels INT NOT NULL')
        Logger.info('Coluna max_servidores renomeada para max_hotels')
      }

      Logger.info('Campos da tabela reseller_plans processados com sucesso!')
    } catch (error) {
      Logger.error('Erro ao processar campos da tabela reseller_plans:', error)
      throw error
    }
  },

  async down(db: Database): Promise<void> {
    Logger.info('Revertendo renomeação de campos da tabela reseller_plans...')

    try {
      // Reverter apenas se as colunas em inglês existirem
      const [columns] = await db.query('DESCRIBE reseller_plans')

      if (columns.some((col: any) => col.Field === 'name')) {
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN name nome VARCHAR(100) NOT NULL')
      }

      if (columns.some((col: any) => col.Field === 'disk_space')) {
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN disk_space espaco INT NOT NULL')
      }

      if (columns.some((col: any) => col.Field === 'ram_memory')) {
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN ram_memory memoria_ram INT NOT NULL')
      }

      if (columns.some((col: any) => col.Field === 'max_hotels')) {
        await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_hotels max_servidores INT NOT NULL')
      }

      Logger.info('Renomeação de campos revertida com sucesso!')
    } catch (error) {
      Logger.error('Erro ao reverter campos da tabela reseller_plans:', error)
      throw error
    }
  }
}