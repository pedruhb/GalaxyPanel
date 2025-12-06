import Database from '../config/database'
import Logger from '../utils/logger'

export default {
  name: '017_servers_fields_english',

  async up(db: Database): Promise<void> {
    Logger.info('Renaming server table fields to English...')

    try {
      // Verificar e renomear colunas apenas se ainda estiverem em português
      const [columns] = await db.query('DESCRIBE servers')

      // Renomear colunas em português para inglês
      if (columns.some((col: any) => col.Field === 'cliente_email')) {
        await db.query('ALTER TABLE servers CHANGE COLUMN cliente_email client_email VARCHAR(255) NOT NULL')
        Logger.info('Coluna cliente_email renomeada para client_email')
      }

      if (columns.some((col: any) => col.Field === 'porta_tcp')) {
        await db.query('ALTER TABLE servers CHANGE COLUMN porta_tcp tcp_port INT NOT NULL')
        Logger.info('Coluna porta_tcp renomeada para tcp_port')
      }

      if (columns.some((col: any) => col.Field === 'porta_mus')) {
        await db.query('ALTER TABLE servers CHANGE COLUMN porta_mus mus_port INT NOT NULL')
        Logger.info('Coluna porta_mus renomeada para mus_port')
      }

      if (columns.some((col: any) => col.Field === 'porta_nitro')) {
        await db.query('ALTER TABLE servers CHANGE COLUMN porta_nitro nitro_port INT NOT NULL')
        Logger.info('Coluna porta_nitro renomeada para nitro_port')
      }

      Logger.info('Server table fields processed successfully!')
    } catch (error) {
      Logger.error('Erro ao processar campos da tabela servers:', error)
      throw error
    }
  },

  async down(db: Database): Promise<void> {
    Logger.info('Reverting server table fields to Portuguese...')

    try {
      // Reverter apenas se as colunas em inglês existirem
      const [columns] = await db.query('DESCRIBE servers')

      if (columns.some((col: any) => col.Field === 'client_email')) {
        await db.query('ALTER TABLE servers CHANGE COLUMN client_email cliente_email VARCHAR(255) NOT NULL')
      }

      if (columns.some((col: any) => col.Field === 'tcp_port')) {
        await db.query('ALTER TABLE servers CHANGE COLUMN tcp_port porta_tcp INT NOT NULL')
      }

      if (columns.some((col: any) => col.Field === 'mus_port')) {
        await db.query('ALTER TABLE servers CHANGE COLUMN mus_port porta_mus INT NOT NULL')
      }

      if (columns.some((col: any) => col.Field === 'nitro_port')) {
        await db.query('ALTER TABLE servers CHANGE COLUMN nitro_port porta_nitro INT NOT NULL')
      }

      Logger.info('Server table fields reverted to Portuguese successfully!')
    } catch (error) {
      Logger.error('Erro ao reverter campos da tabela servers:', error)
      throw error
    }
  }
}
