import Database from '../config/database'
import Logger from '../utils/logger'

export default {
  name: '017_servers_fields_english',

  async up(db: Database): Promise<void> {
    Logger.info('Renaming server table fields to English...')

    // Rename columns in servers table
    await db.query('ALTER TABLE servers CHANGE COLUMN cliente_email client_email VARCHAR(255) NOT NULL')
    await db.query('ALTER TABLE servers CHANGE COLUMN porta_tcp tcp_port INT NOT NULL')
    await db.query('ALTER TABLE servers CHANGE COLUMN porta_mus mus_port INT NOT NULL')
    await db.query('ALTER TABLE servers CHANGE COLUMN porta_nitro nitro_port INT NOT NULL')

    Logger.info('Server table fields renamed to English successfully!')
  },

  async down(db: Database): Promise<void> {
    Logger.info('Reverting server table fields to Portuguese...')

    // Revert column names
    await db.query('ALTER TABLE servers CHANGE COLUMN client_email cliente_email VARCHAR(255) NOT NULL')
    await db.query('ALTER TABLE servers CHANGE COLUMN tcp_port porta_tcp INT NOT NULL')
    await db.query('ALTER TABLE servers CHANGE COLUMN mus_port porta_mus INT NOT NULL')
    await db.query('ALTER TABLE servers CHANGE COLUMN nitro_port porta_nitro INT NOT NULL')

    Logger.info('Server table fields reverted to Portuguese successfully!')
  }
}
