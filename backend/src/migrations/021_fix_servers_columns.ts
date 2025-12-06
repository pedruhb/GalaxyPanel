import Database from '../config/database'
import Logger from '../utils/logger'

export default {
  name: '021_fix_servers_columns',

  async up(db: Database): Promise<void> {
    Logger.info('🔧 Corrigindo colunas da tabela servers...')

    try {
      // Verificar estrutura atual
      const [columns] = await db.query('DESCRIBE servers')
      Logger.info('Colunas atuais em servers:', (columns as any[]).map(c => c.Field))

      // Renomear colunas em português para inglês
      const columnMappings = [
        { old: 'cliente_email', new: 'client_email' },
        { old: 'porta_tcp', new: 'tcp_port' },
        { old: 'porta_mus', new: 'mus_port' },
        { old: 'porta_nitro', new: 'nitro_port' }
      ]

      for (const mapping of columnMappings) {
        const hasOldColumn = (columns as any[]).some(col => col.Field === mapping.old)
        const hasNewColumn = (columns as any[]).some(col => col.Field === mapping.new)

        if (hasOldColumn && !hasNewColumn) {
          Logger.info(`Renomeando coluna ${mapping.old} para ${mapping.new}`)
          const type = mapping.new.includes('port') ? 'INT NOT NULL' : 'VARCHAR(255) NOT NULL'
          await db.query(`ALTER TABLE servers CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` ${type}`)
        } else if (hasOldColumn && hasNewColumn) {
          Logger.info(`Removendo coluna duplicada ${mapping.old}`)
          await db.query(`ALTER TABLE servers DROP COLUMN \`${mapping.old}\``)
        }
      }

      Logger.info('✅ Colunas da tabela servers corrigidas!')
    } catch (error) {
      Logger.error('Erro ao corrigir colunas da tabela servers:', error)
      throw error
    }
  },

  async down(db: Database): Promise<void> {
    Logger.info('Revertendo correções da tabela servers...')

    try {
      // Reverter renomeações (se necessário)
      const [columns] = await db.query('DESCRIBE servers')

      const reverseMappings = [
        { old: 'client_email', new: 'cliente_email' },
        { old: 'tcp_port', new: 'porta_tcp' },
        { old: 'mus_port', new: 'porta_mus' },
        { old: 'nitro_port', new: 'porta_nitro' }
      ]

      for (const mapping of reverseMappings) {
        const hasOldColumn = (columns as any[]).some(col => col.Field === mapping.old)

        if (hasOldColumn) {
          Logger.info(`Revertendo coluna ${mapping.old} para ${mapping.new}`)
          const type = mapping.new.includes('porta_') ? 'INT NOT NULL' : 'VARCHAR(255) NOT NULL'
          await db.query(`ALTER TABLE servers CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` ${type}`)
        }
      }

      Logger.info('Correções da tabela servers revertidas!')
    } catch (error) {
      Logger.error('Erro ao reverter correções da tabela servers:', error)
      throw error
    }
  }
}
