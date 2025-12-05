import Database from '../config/database'
import Logger from '../utils/logger'

export default {
  name: '013_plan_fields_english',

  async up(db: Database): Promise<void> {
    Logger.info('Renomeando campos da tabela plans para inglês...')

    // Renomear colunas
    await db.query('ALTER TABLE plans CHANGE COLUMN nome name VARCHAR(100) NOT NULL')
    await db.query('ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL')
    await db.query('ALTER TABLE plans CHANGE COLUMN espaco disk_space INT NOT NULL')
    await db.query('ALTER TABLE plans CHANGE COLUMN memoria_ram_emulador emulator_ram INT NOT NULL')

    Logger.info('Campos da tabela plans renomeados com sucesso!')
  },

  async down(db: Database): Promise<void> {
    Logger.info('Revertendo renomeação de campos da tabela plans...')

    // Reverter renomeação
    await db.query('ALTER TABLE plans CHANGE COLUMN name nome VARCHAR(100) NOT NULL')
    await db.query('ALTER TABLE plans CHANGE COLUMN hestia_code codigo_hestiacp VARCHAR(50) NOT NULL')
    await db.query('ALTER TABLE plans CHANGE COLUMN disk_space espaco INT NOT NULL')
    await db.query('ALTER TABLE plans CHANGE COLUMN emulator_ram memoria_ram_emulador INT NOT NULL')

    Logger.info('Renomeação de campos revertida com sucesso!')
  }
}
