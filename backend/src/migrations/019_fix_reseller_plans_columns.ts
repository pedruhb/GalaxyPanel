import Database from '../config/database'
import Logger from '../utils/logger'

export default {
  name: '019_fix_reseller_plans_columns',

  async up(db: Database): Promise<void> {
    Logger.info('🔧 Corrigindo colunas da tabela reseller_plans...')

    try {
      // Verificar estrutura atual
      const [columns] = await db.query('DESCRIBE reseller_plans')
      Logger.info('Colunas atuais em reseller_plans:', (columns as any[]).map(c => c.Field))

      // Renomear colunas em português para inglês
      const columnMappings = [
        { old: 'nome', new: 'name' },
        { old: 'espaco', new: 'disk_space' },
        { old: 'memoria_ram', new: 'ram_memory' },
        { old: 'max_servidores', new: 'max_hotels' }
      ]

      for (const mapping of columnMappings) {
        const hasOldColumn = (columns as any[]).some(col => col.Field === mapping.old)
        const hasNewColumn = (columns as any[]).some(col => col.Field === mapping.new)

        if (hasOldColumn && !hasNewColumn) {
          Logger.info(`Renomeando coluna ${mapping.old} para ${mapping.new}`)
          await db.query(`ALTER TABLE reseller_plans CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` VARCHAR(255) NOT NULL`)
        } else if (hasOldColumn && hasNewColumn) {
          Logger.info(`Removendo coluna duplicada ${mapping.old}`)
          await db.query(`ALTER TABLE reseller_plans DROP COLUMN \`${mapping.old}\``)
        }
      }

      Logger.info('✅ Colunas da tabela reseller_plans corrigidas!')
    } catch (error) {
      Logger.error('Erro ao corrigir colunas da tabela reseller_plans:', error)
      throw error
    }
  },

  async down(db: Database): Promise<void> {
    Logger.info('Revertendo correções da tabela reseller_plans...')

    try {
      // Reverter renomeações (se necessário)
      const [columns] = await db.query('DESCRIBE reseller_plans')

      const reverseMappings = [
        { old: 'name', new: 'nome' },
        { old: 'disk_space', new: 'espaco' },
        { old: 'ram_memory', new: 'memoria_ram' },
        { old: 'max_hotels', new: 'max_servidores' }
      ]

      for (const mapping of reverseMappings) {
        const hasOldColumn = (columns as any[]).some(col => col.Field === mapping.old)

        if (hasOldColumn) {
          Logger.info(`Revertendo coluna ${mapping.old} para ${mapping.new}`)
          await db.query(`ALTER TABLE reseller_plans CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` VARCHAR(255) NOT NULL`)
        }
      }

      Logger.info('Correções da tabela reseller_plans revertidas!')
    } catch (error) {
      Logger.error('Erro ao reverter correções da tabela reseller_plans:', error)
      throw error
    }
  }
}
