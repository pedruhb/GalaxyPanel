import Database from '../config/database'
import Logger from '../utils/logger'

export default {
  name: '014_reseller_plan_fields_english',

  async up(db: Database): Promise<void> {
    Logger.info('Renomeando campos da tabela reseller_plans para inglês...')

    // Renomear colunas
    await db.query('ALTER TABLE reseller_plans CHANGE COLUMN nome name VARCHAR(100) NOT NULL')
    await db.query('ALTER TABLE reseller_plans CHANGE COLUMN espaco disk_space INT NOT NULL')
    await db.query('ALTER TABLE reseller_plans CHANGE COLUMN memoria_ram ram_memory INT NOT NULL')
    await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_servidores max_hotels INT NOT NULL')

    Logger.info('Campos da tabela reseller_plans renomeados com sucesso!')
  },

  async down(db: Database): Promise<void> {
    Logger.info('Revertendo renomeação de campos da tabela reseller_plans...')

    // Reverter renomeação
    await db.query('ALTER TABLE reseller_plans CHANGE COLUMN name nome VARCHAR(100) NOT NULL')
    await db.query('ALTER TABLE reseller_plans CHANGE COLUMN disk_space espaco INT NOT NULL')
    await db.query('ALTER TABLE reseller_plans CHANGE COLUMN ram_memory memoria_ram INT NOT NULL')
    await db.query('ALTER TABLE reseller_plans CHANGE COLUMN max_hotels max_servidores INT NOT NULL')

    Logger.info('Renomeação de campos revertida com sucesso!')
  }
}