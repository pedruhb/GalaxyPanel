import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogService } from './LogService'

export interface EmulatorSetting {
  id: number
  key: string
  value: string | null
  created_at: Date
  updated_at: Date
}

export interface UpdateSettingRequest {
  value: string | null
}

export interface BulkUpdateSettingsRequest {
  [key: string]: string | null
}

export class EmulatorConfigService {
  private db = Database.getInstance()
  private logService = new LogService()

  /**
   * Listar todas as configurações do emulador
   */
  async findAll(): Promise<EmulatorSetting[]> {
    try {
      const sql = `
        SELECT id, \`key\`, \`value\`, created_at, updated_at
        FROM emulator_settings
        ORDER BY \`key\` ASC
      `

      const rows = await this.db.queryPanel(sql)

      return rows.map(row => ({
        id: row.id,
        key: row.key,
        value: row.value,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))
    } catch (error) {
      Logger.error('Erro ao listar configurações do emulador:', error)
      return []
    }
  }

  /**
   * Buscar configuração por chave
   */
  async findByKey(key: string): Promise<EmulatorSetting | null> {
    try {
      const sql = `
        SELECT id, \`key\`, \`value\`, created_at, updated_at
        FROM emulator_settings
        WHERE \`key\` = ?
      `

      const rows = await this.db.queryPanel(sql, [key])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        key: row.key,
        value: row.value,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar configuração por chave:', error)
      return null
    }
  }

  /**
   * Atualizar configuração
   */
  async updateSetting(key: string, request: UpdateSettingRequest): Promise<EmulatorSetting | null> {
    try {
      const sql = `
        UPDATE emulator_settings
        SET \`value\` = ?, updated_at = NOW()
        WHERE \`key\` = ?
      `

      const result = await this.db.queryPanel(sql, [request.value, key]) as any

      if (result.affectedRows === 0) {
        return null
      }

      Logger.info(`Configuração do emulador atualizada: ${key} = ${request.value}`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'EMULATOR_SETTING_UPDATED',
        `Configuração do emulador ${key} atualizada`,
        undefined
      )

      return await this.findByKey(key)
    } catch (error) {
      Logger.error('Erro ao atualizar configuração:', error)
      throw error
    }
  }

  /**
   * Atualizar múltiplas configurações
   */
  async updateMultipleSettings(request: BulkUpdateSettingsRequest): Promise<number> {
    try {
      let updatedCount = 0

      for (const [key, value] of Object.entries(request)) {
        // Converter pontos em underscores para compatibilidade
        const normalizedKey = key.replace(/_ponto_/g, '.')

        const result = await this.updateSetting(normalizedKey, { value })

        if (result) {
          updatedCount++
        }
      }

      Logger.info(`${updatedCount} configurações do emulador atualizadas`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'EMULATOR_SETTINGS_BULK_UPDATED',
        `${updatedCount} configurações do emulador atualizadas`,
        undefined
      )

      return updatedCount
    } catch (error) {
      Logger.error('Erro ao atualizar configurações em lote:', error)
      throw error
    }
  }

  /**
   * Buscar configurações por padrão
   */
  async searchSettings(search: string, limit: number = 50): Promise<EmulatorSetting[]> {
    try {
      const sql = `
        SELECT id, \`key\`, \`value\`, created_at, updated_at
        FROM emulator_settings
        WHERE \`key\` LIKE ?
        ORDER BY \`key\` ASC
        LIMIT ?
      `

      const searchPattern = `%${search}%`
      const rows = await this.db.queryPanel(sql, [searchPattern, limit])

      return rows.map(row => ({
        id: row.id,
        key: row.key,
        value: row.value,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))
    } catch (error) {
      Logger.error('Erro ao buscar configurações:', error)
      return []
    }
  }

  /**
   * Criar nova configuração
   */
  async createSetting(key: string, value: string | null = null): Promise<EmulatorSetting> {
    try {
      // Verificar se já existe
      const existing = await this.findByKey(key)
      if (existing) {
        throw new Error('Configuração já existe')
      }

      const sql = `
        INSERT INTO emulator_settings (\`key\`, \`value\`, created_at, updated_at)
        VALUES (?, ?, NOW(), NOW())
      `

      const result = await this.db.queryPanel(sql, [key, value]) as any

      const settingId = result.insertId

      Logger.info(`Nova configuração do emulador criada: ${key} = ${value}`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'EMULATOR_SETTING_CREATED',
        `Nova configuração do emulador ${key} criada`,
        undefined
      )

      return await this.findById(settingId) as EmulatorSetting
    } catch (error) {
      Logger.error('Erro ao criar configuração:', error)
      throw error
    }
  }

  /**
   * Buscar configuração por ID
   */
  async findById(id: number): Promise<EmulatorSetting | null> {
    try {
      const sql = `
        SELECT id, \`key\`, \`value\`, created_at, updated_at
        FROM emulator_settings
        WHERE id = ?
      `

      const rows = await this.db.queryPanel(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        key: row.key,
        value: row.value,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar configuração por ID:', error)
      return null
    }
  }

  /**
   * Deletar configuração
   */
  async deleteSetting(key: string): Promise<boolean> {
    try {
      const sql = 'DELETE FROM emulator_settings WHERE \`key\` = ?'
      const result = await this.db.queryPanel(sql, [key]) as any

      if (result.affectedRows > 0) {
        Logger.info(`Configuração do emulador removida: ${key}`)

        // Registrar log
        await this.logService.logAdminAction(
          0,
          'EMULATOR_SETTING_DELETED',
          `Configuração do emulador ${key} removida`,
          undefined
        )

        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao deletar configuração:', error)
      throw error
    }
  }

  /**
   * Exportar configurações
   */
  async exportSettings(): Promise<Record<string, string | null>> {
    try {
      const settings = await this.findAll()
      const exportData: Record<string, string | null> = {}

      settings.forEach(setting => {
        exportData[setting.key] = setting.value
      })

      return exportData
    } catch (error) {
      Logger.error('Erro ao exportar configurações:', error)
      return {}
    }
  }

  /**
   * Importar configurações
   */
  async importSettings(settingsData: Record<string, string | null>): Promise<number> {
    try {
      let importedCount = 0

      for (const [key, value] of Object.entries(settingsData)) {
        const existing = await this.findByKey(key)

        if (existing) {
          // Atualizar existente
          await this.updateSetting(key, { value })
        } else {
          // Criar nova
          await this.createSetting(key, value)
        }

        importedCount++
      }

      Logger.info(`${importedCount} configurações importadas`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'EMULATOR_SETTINGS_IMPORTED',
        `${importedCount} configurações do emulador importadas`,
        undefined
      )

      return importedCount
    } catch (error) {
      Logger.error('Erro ao importar configurações:', error)
      throw error
    }
  }

  /**
   * Resetar configurações para padrão
   */
  async resetToDefaults(): Promise<number> {
    try {
      // Configurações padrão comuns do Arcturus
      const defaultSettings: Record<string, string | null> = {
        'ws.nitro.port': null,
        'imager.location.output.camera': null,
        'imager.location.output.thumbnail': null,
        'camera.url': null,
        'hotel.name': 'GalaxyPanel',
        'hotel.url': 'http://localhost',
        'game.tcp.port': '3500',
        'game.mus.port': '3501',
        'game.nitro.port': '3502',
        'db.hostname': 'localhost',
        'db.port': '3306',
        'db.username': 'root',
        'db.password': '',
        'db.name': 'galaxypanel'
      }

      return await this.importSettings(defaultSettings)
    } catch (error) {
      Logger.error('Erro ao resetar configurações:', error)
      throw error
    }
  }

  /**
   * Obter estatísticas das configurações
   */
  async getSettingsStats(): Promise<{
    total_settings: number
    configured_settings: number
    empty_settings: number
    most_common_prefixes: Record<string, number>
  }> {
    try {
      const allSettings = await this.findAll()

      if (allSettings.length === 0) {
        return {
          total_settings: 0,
          configured_settings: 0,
          empty_settings: 0,
          most_common_prefixes: {}
        }
      }

      const configuredSettings = allSettings.filter(s => s.value !== null && s.value !== '').length
      const emptySettings = allSettings.length - configuredSettings

      // Contar prefixos
      const prefixCount: Record<string, number> = {}

      allSettings.forEach(setting => {
        const parts = setting.key.split('.')
        if (parts.length > 1) {
          const prefix = parts[0]
          prefixCount[prefix] = (prefixCount[prefix] || 0) + 1
        }
      })

      // Pegar os 5 mais comuns
      const mostCommonPrefixes = Object.entries(prefixCount)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .reduce((obj, [key, value]) => {
          obj[key] = value
          return obj
        }, {} as Record<string, number>)

      return {
        total_settings: allSettings.length,
        configured_settings: configuredSettings,
        empty_settings: emptySettings,
        most_common_prefixes: mostCommonPrefixes
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas das configurações:', error)
      return {
        total_settings: 0,
        configured_settings: 0,
        empty_settings: 0,
        most_common_prefixes: {}
      }
    }
  }

  /**
   * Agrupar configurações por categoria
   */
  async getSettingsByCategory(): Promise<Record<string, EmulatorSetting[]>> {
    try {
      const allSettings = await this.findAll()
      const categories: Record<string, EmulatorSetting[]> = {}

      allSettings.forEach(setting => {
        const parts = setting.key.split('.')
        const category = parts.length > 1 ? parts[0] : 'general'

        if (!categories[category]) {
          categories[category] = []
        }

        categories[category].push(setting)
      })

      // Ordenar dentro de cada categoria
      Object.keys(categories).forEach(category => {
        categories[category].sort((a, b) => a.key.localeCompare(b.key))
      })

      return categories
    } catch (error) {
      Logger.error('Erro ao agrupar configurações por categoria:', error)
      return {}
    }
  }

  /**
   * Validar valor da configuração
   */
  validateSettingValue(key: string, value: string | null): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    // Validações específicas por tipo de configuração
    if (key.includes('port') && value !== null) {
      const port = parseInt(value)
      if (isNaN(port) || port < 1 || port > 65535) {
        errors.push('Porta deve ser um número entre 1 e 65535')
      }
    }

    if (key.includes('url') && value !== null) {
      try {
        new URL(value)
      } catch {
        errors.push('URL inválida')
      }
    }

    // Verificar tamanho máximo
    if (value && value.length > 1000) {
      errors.push('Valor muito longo (máximo 1000 caracteres)')
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }
}
