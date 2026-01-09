import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogService } from './LogService'
import { CacheService } from './CacheService'
import { ServerService } from './ServerService'
import mysql from 'mysql2/promise'

export interface EmulatorText {
  id: number
  key: string
  value: string
  created_at: Date
  updated_at: Date
}

export interface UpdateTextRequest {
  value: string
}

export class TextService {
  private db = Database.getInstance()
  private logService = new LogService()
  private cache = CacheService.getInstance()
  private serverService = new ServerService()

  /**
   * Conectar ao banco do hotel
   */
  private async connectToHotelDB(serverId: number): Promise<mysql.Connection> {
    const server = await this.serverService.findById(serverId)
    if (!server) {
      throw new Error('Servidor não encontrado')
    }

    // Configuração da conexão para o banco do hotel
    const connectionConfig = {
      host: process.env.DB_HOST || 'localhost',
      user: `${server.username}_h`,
      password: process.env.DB_PASSWORD || '',
      database: `${server.username}_h`,
      port: parseInt(process.env.DB_PORT || '3306')
    }

    try {
      const connection = await mysql.createConnection(connectionConfig)
      Logger.info(`Conectado ao banco do hotel para textos: ${server.username}_h`)
      return connection
    } catch (error) {
      Logger.error(`Erro ao conectar ao banco do hotel para textos ${server.username}_h:`, error)
      throw new Error('Não foi possível conectar ao banco de dados do servidor')
    }
  }

  /**
   * Listar todos os textos do emulador
   */
  async findAll(serverId: number): Promise<EmulatorText[]> {
    try {
      const cacheKey = `texts:server_${serverId}`

      return await this.cache.getOrSet(cacheKey, async () => {
        const connection = await this.connectToHotelDB(serverId)

        try {
          const [rows] = await connection.execute(
            'SELECT `key`, `value` FROM emulator_texts ORDER BY `key` ASC'
          )

          return (rows as any[]).map(row => ({
            id: 0, // Não temos ID na tabela
            key: row.key,
            value: row.value,
            created_at: new Date(),
            updated_at: new Date()
          }))
        } finally {
          await connection.end()
        }
      }, 300) // Cache por 5 minutos
    } catch (error) {
      Logger.error('Erro ao listar textos do emulador:', error)
      return []
    }
  }

  /**
   * Buscar texto por chave
   */
  async findByKey(key: string, serverId: number): Promise<EmulatorText | null> {
    try {
      const connection = await this.connectToHotelDB(serverId)

      try {
        const [rows] = await connection.execute(
          'SELECT `key`, `value` FROM emulator_texts WHERE `key` = ?',
          [key]
        )

        if ((rows as any[]).length === 0) {
          return null
        }

        const row = (rows as any[])[0]
        return {
          id: 0, // Não temos ID na tabela
          key: row.key,
          value: row.value,
          created_at: new Date(),
          updated_at: new Date()
        }
      } finally {
        await connection.end()
      }
    } catch (error) {
      Logger.error('Erro ao buscar texto por chave:', error)
      return null
    }
  }

  /**
   * Atualizar texto
   */
  async updateText(key: string, request: UpdateTextRequest, serverId: number, adminId?: number): Promise<EmulatorText | null> {
    try {
      // Buscar valor anterior para auditoria
      const previousText = await this.findByKey(key, serverId)

      const connection = await this.connectToHotelDB(serverId)

      try {
        const [result] = await connection.execute(
          'INSERT INTO emulator_texts (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = ?',
          [key, request.value, request.value]
        ) as any

        if (result.affectedRows === 0) {
          return null
        }

        Logger.info(`Texto do emulador atualizado para servidor ${serverId}: ${key} = "${request.value}"`)

        // Invalidar cache
        this.cache.del(`texts:server_${serverId}`)
        this.cache.del(`text:${key}:server_${serverId}`)

        // Registrar log detalhado de auditoria
        const oldValue = previousText?.value || 'N/A'
        const newValue = request.value

        await this.logService.logAdminAction(
          adminId || 0,
          'EMULATOR_TEXT_UPDATED',
        `Texto "${key}" alterado de "${oldValue.length > 50 ? oldValue.substring(0, 50) + '...' : oldValue}" para "${newValue.length > 50 ? newValue.substring(0, 50) + '...' : newValue}"`,
        undefined
      )

      return await this.findByKey(key)
    } catch (error) {
      Logger.error('Erro ao atualizar texto:', error)
      throw error
    }
  }

  /**
   * Buscar textos por padrão
   */
  async searchTexts(search: string, serverId: number, limit: number = 50): Promise<EmulatorText[]> {
    try {
      const connection = await this.connectToHotelDB(serverId)

      try {
        const searchPattern = `%${search}%`
        const [rows] = await connection.execute(
          'SELECT `key`, `value` FROM emulator_texts WHERE `key` LIKE ? OR `value` LIKE ? ORDER BY `key` ASC LIMIT ?',
          [searchPattern, searchPattern, limit]
        )

        return (rows as any[]).map(row => ({
          id: 0, // Não temos ID na tabela
          key: row.key,
          value: row.value,
          created_at: new Date(),
          updated_at: new Date()
        }))
      } finally {
        await connection.end()
      }
    } catch (error) {
      Logger.error('Erro ao buscar textos:', error)
      return []
    }
  }

  /**
   * Obter estatísticas dos textos
   */
  async getTextStats(): Promise<{
    total_texts: number
    total_characters: number
    average_length: number
    longest_text: EmulatorText | null
    shortest_text: EmulatorText | null
  }> {
    try {
      const allTexts = await this.findAll()

      if (allTexts.length === 0) {
        return {
          total_texts: 0,
          total_characters: 0,
          average_length: 0,
          longest_text: null,
          shortest_text: null
        }
      }

      const totalCharacters = allTexts.reduce((sum, text) => sum + text.value.length, 0)
      const averageLength = Math.round(totalCharacters / allTexts.length)

      const longestText = allTexts.reduce((longest, current) =>
        current.value.length > longest.value.length ? current : longest
      )

      const shortestText = allTexts.reduce((shortest, current) =>
        current.value.length < shortest.value.length ? current : shortest
      )

      return {
        total_texts: allTexts.length,
        total_characters: totalCharacters,
        average_length: averageLength,
        longest_text: longestText,
        shortest_text: shortestText
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas dos textos:', error)
      return {
        total_texts: 0,
        total_characters: 0,
        average_length: 0,
        longest_text: null,
        shortest_text: null
      }
    }
  }

  /**
   * Exportar textos para backup
   */
  async exportTexts(serverId: number): Promise<Record<string, string>> {
    try {
      const texts = await this.findAll(serverId)
      const exportData: Record<string, string> = {}

      texts.forEach(text => {
        exportData[text.key] = text.value
      })

      return exportData
    } catch (error) {
      Logger.error('Erro ao exportar textos:', error)
      return {}
    }
  }

  /**
   * Importar textos de backup
   */
  async importTexts(textData: Record<string, string>, serverId: number): Promise<number> {
    try {
      let importedCount = 0

      for (const [key, value] of Object.entries(textData)) {
        const existing = await this.findByKey(key, serverId)

        if (existing) {
          // Atualizar existente
          await this.updateText(key, { value }, serverId)
        } else {
          // Inserir novo
          const connection = await this.connectToHotelDB(serverId)
          try {
            await connection.execute(
              'INSERT INTO emulator_texts (`key`, `value`) VALUES (?, ?)',
              [key, value]
            )
          } finally {
            await connection.end()
          }
        }

        importedCount++
      }

      Logger.info(`${importedCount} textos importados`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'EMULATOR_TEXTS_IMPORTED',
        `${importedCount} textos do emulador importados`,
        undefined
      )

      return importedCount
    } catch (error) {
      Logger.error('Erro ao importar textos:', error)
      throw error
    }
  }

  /**
   * Resetar textos para valores padrão
   */
  async resetToDefaults(): Promise<number> {
    try {
      // Valores padrão comuns do Arcturus
      const defaultTexts: Record<string, string> = {
        'hotel.name': 'GalaxyPanel',
        'hotel.url': 'http://localhost',
        'welcome.message': 'Bem-vindo ao GalaxyPanel!',
        'navigator.featured.room': '1',
        'moderation.muted': 'Você foi silenciado por um moderador.',
        'moderation.banned': 'Você foi banido do hotel.',
        'catalog.alert.purchased': 'Item comprado com sucesso!',
        'room.full': 'Este quarto está cheio.',
        'user.offline': 'Usuário está offline.'
      }

      return await this.importTexts(defaultTexts)
    } catch (error) {
      Logger.error('Erro ao resetar textos:', error)
      throw error
    }
  }

  /**
   * Validar formato do texto
   */
  validateTextValue(value: string): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    // Verificar se não está vazio
    if (!value || value.trim().length === 0) {
      errors.push('Texto não pode estar vazio')
    }

    // Verificar tamanho máximo (prevenção de overflow)
    if (value.length > 10000) {
      errors.push('Texto muito longo (máximo 10000 caracteres)')
    }

    // Verificar caracteres especiais perigosos
    const dangerousPatterns = [
      /<script/i,
      /javascript:/i,
      /vbscript:/i,
      /on\w+\s*=/i,
      /<iframe/i,
      /<object/i,
      /<embed/i,
      /<form/i,
      /<input/i,
      /<meta/i
    ]

    dangerousPatterns.forEach(pattern => {
      if (pattern.test(value)) {
        errors.push('Texto contém código potencialmente perigoso')
      }
    })

    // Verificar encoding UTF-8 válido
    try {
      decodeURIComponent(encodeURIComponent(value))
    } catch {
      errors.push('Texto contém caracteres inválidos')
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Verificar integridade dos dados
   */
  async checkDataIntegrity(): Promise<{
    total_texts: number
    corrupted_texts: number
    missing_texts: string[]
    issues: string[]
  }> {
    try {
      const allTexts = await this.findAll()
      const issues: string[] = []
      const missingTexts: string[] = []

      // Textos críticos que deveriam existir
      const criticalTexts = [
        'hotel.name',
        'hotel.url',
        'welcome.message'
      ]

      // Verificar textos críticos
      for (const criticalText of criticalTexts) {
        const exists = allTexts.find(t => t.key === criticalText)
        if (!exists) {
          missingTexts.push(criticalText)
        }
      }

      // Verificar integridade dos dados
      let corruptedCount = 0
      for (const text of allTexts) {
        // Verificar se tem chave válida
        if (!text.key || text.key.trim().length === 0) {
          issues.push(`Texto ID ${text.id} tem chave vazia`)
          corruptedCount++
        }

        // Verificar se tem valor válido
        if (text.value === null || text.value === undefined) {
          issues.push(`Texto "${text.key}" tem valor nulo`)
          corruptedCount++
        }

        // Verificar validação de segurança
        if (text.value) {
          const validation = this.validateTextValue(text.value)
          if (!validation.valid) {
            issues.push(`Texto "${text.key}" falha na validação: ${validation.errors.join(', ')}`)
            corruptedCount++
          }
        }
      }

      return {
        total_texts: allTexts.length,
        corrupted_texts: corruptedCount,
        missing_texts: missingTexts,
        issues
      }
    } catch (error) {
      Logger.error('Erro ao verificar integridade dos dados:', error)
      throw error
    }
  }

  /**
   * Limpar textos corrompidos
   */
  async cleanCorruptedTexts(): Promise<number> {
    try {
      const integrity = await this.checkDataIntegrity()
      let cleanedCount = 0

      // Para cada texto corrompido, tentar corrigir ou remover
      for (const issue of integrity.issues) {
        if (issue.includes('tem chave vazia')) {
          // Remover textos com chave vazia
          const textId = issue.match(/ID (\d+)/)?.[1]
          if (textId) {
            await this.db.queryPanel('DELETE FROM emulator_texts WHERE id = ?', [textId])
            cleanedCount++
          }
        }

        if (issue.includes('tem valor nulo')) {
          // Definir valor padrão para textos com valor nulo
          const textKey = issue.match(/"([^"]+)"/)?.[1]
          if (textKey) {
            await this.updateText(textKey, { value: '' })
            cleanedCount++
          }
        }
      }

      if (cleanedCount > 0) {
        // Invalidar cache
        this.cache.del('texts:all')

        Logger.info(`${cleanedCount} textos corrompidos foram limpos`)
      }

      return cleanedCount
    } catch (error) {
      Logger.error('Erro ao limpar textos corrompidos:', error)
      throw error
    }
  }
}
