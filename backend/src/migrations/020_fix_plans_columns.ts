import Database from '../config/database'
import Logger from '../utils/logger'

export default {
  name: '020_fix_plans_columns',

  async up(db: Database): Promise<void> {
    Logger.info('🔧 Corrigindo colunas da tabela plans...')

    try {
      // Verificar estrutura atual
      const [columns] = await db.query('DESCRIBE plans')
      Logger.info('Colunas atuais em plans:', (columns as any[]).map(c => c.Field))

      // Renomear colunas em português para inglês
      const columnMappings = [
        { old: 'nome', new: 'name' },
        { old: 'codigo_hestiacp', new: 'hestia_code' },
        { old: 'espaco', new: 'disk_space' },
        { old: 'memoria_ram_emulador', new: 'emulator_ram' }
      ]

      for (const mapping of columnMappings) {
        const hasOldColumn = (columns as any[]).some(col => col.Field === mapping.old)
        const hasNewColumn = (columns as any[]).some(col => col.Field === mapping.new)

        if (hasOldColumn && !hasNewColumn) {
          Logger.info(`Renomeando coluna ${mapping.old} para ${mapping.new}`)
          const type = mapping.new === 'disk_space' || mapping.new === 'emulator_ram' ? 'INT NOT NULL' : 'VARCHAR(255) NOT NULL'
          await db.query(`ALTER TABLE plans CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` ${type}`)
        } else if (hasOldColumn && hasNewColumn) {
          Logger.info(`Removendo coluna duplicada ${mapping.old}`)
          await db.query(`ALTER TABLE plans DROP COLUMN \`${mapping.old}\``)
        }
      }

      Logger.info('✅ Colunas da tabela plans corrigidas!')
    } catch (error) {
      Logger.error('Erro ao corrigir colunas da tabela plans:', error)
      throw error
    }
  },

  async down(db: Database): Promise<void> {
    Logger.info('Revertendo correções da tabela plans...')

    try {
      // Reverter renomeações (se necessário)
      const [columns] = await db.query('DESCRIBE plans')

      const reverseMappings = [
        { old: 'name', new: 'nome' },
        { old: 'hestia_code', new: 'codigo_hestiacp' },
        { old: 'disk_space', new: 'espaco' },
        { old: 'emulator_ram', new: 'memoria_ram_emulador' }
      ]

      for (const mapping of reverseMappings) {
        const hasOldColumn = (columns as any[]).some(col => col.Field === mapping.old)

        if (hasOldColumn) {
          Logger.info(`Revertendo coluna ${mapping.old} para ${mapping.new}`)
          const type = mapping.new === 'espaco' || mapping.new === 'memoria_ram_emulador' ? 'INT NOT NULL' : 'VARCHAR(255) NOT NULL'
          await db.query(`ALTER TABLE plans CHANGE COLUMN \`${mapping.old}\` \`${mapping.new}\` ${type}`)
        }
      }

      Logger.info('Correções da tabela plans revertidas!')
    } catch (error) {
      Logger.error('Erro ao reverter correções da tabela plans:', error)
      throw error
    }
  }
}
