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

        return await this.findByKey(key, serverId)
      } finally {
        await connection.end()
      }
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
    longest_text: null | { key: string; length: number }
    shortest_text: null | { key: string; length: number }
  }> {
    try {
      const texts = await this.db.queryPanel('SELECT COUNT(*) as total FROM emulator_texts')
      const total_texts = texts[0]?.total || 0

      if (total_texts === 0) {
        return {
          total_texts: 0,
          total_characters: 0,
          average_length: 0,
          longest_text: null,
          shortest_text: null
        }
      }

      const stats = await this.db.queryPanel(`
        SELECT
          SUM(LENGTH(\`value\`)) as total_chars,
          AVG(LENGTH(\`value\`)) as avg_length,
          MAX(LENGTH(\`value\`)) as max_length,
          MIN(LENGTH(\`value\`)) as min_length
        FROM emulator_texts
      `)

      const stat = stats[0]
      const total_characters = stat?.total_chars || 0
      const average_length = Math.round(stat?.avg_length || 0)
      const max_length = stat?.max_length || 0
      const min_length = stat?.min_length || 0

      // Buscar textos mais longo e mais curto
      const [longestResult] = await this.db.queryPanel(
        'SELECT \`key\`, LENGTH(\`value\`) as length FROM emulator_texts WHERE LENGTH(\`value\`) = ? LIMIT 1',
        [max_length]
      )

      const [shortestResult] = await this.db.queryPanel(
        'SELECT \`key\`, LENGTH(\`value\`) as length FROM emulator_texts WHERE LENGTH(\`value\`) = ? LIMIT 1',
        [min_length]
      )

      return {
        total_texts,
        total_characters,
        average_length,
        longest_text: longestResult ? { key: longestResult.key, length: longestResult.length } : null,
        shortest_text: shortestResult ? { key: shortestResult.key, length: shortestResult.length } : null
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

      // Invalidar cache
      this.cache.del(`texts:server_${serverId}`)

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
      const defaultTexts: Record<string, string> = {
        'hotel.welcome': 'Bem-vindo ao Galaxy Hotel!',
        'hotel.motto': 'O melhor hotel da galáxia',
        'navigator.alert': 'Alerta do navegador',
        'room.full': 'Este quarto está cheio!',
        'user.not.found': 'Usuário não encontrado',
        'system.maintenance': 'Sistema em manutenção'
      }

      const importedCount = await this.importTexts(defaultTexts, 0) // serverId 0 para painel principal

      Logger.info(`${importedCount} textos resetados para valores padrão`)
      return importedCount
    } catch (error) {
      Logger.error('Erro ao resetar textos:', error)
      throw error
    }
  }

  /**
   * Validar valor de texto
   */
  validateTextValue(value: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = []

    if (typeof value !== 'string') {
      errors.push('Valor deve ser uma string')
      return { isValid: false, errors }
    }

    if (value.length > 4096) {
      errors.push('Texto não pode ter mais de 4096 caracteres')
    }

    // Verificar caracteres especiais perigosos
    const dangerousPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+\s*=/i,
      /<iframe/i,
      /<object/i,
      /<embed/i
    ]

    for (const pattern of dangerousPatterns) {
      if (pattern.test(value)) {
        errors.push('Texto contém código potencialmente perigoso')
        break
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * Verificar integridade dos dados
   */
  async checkDataIntegrity(): Promise<{
    isValid: boolean
    issues: string[]
    totalRecords: number
  }> {
    try {
      const issues: string[] = []

      // Verificar registros com chave vazia
      const emptyKeys = await this.db.queryPanel('SELECT id, \`key\` FROM emulator_texts WHERE \`key\` = "" OR \`key\` IS NULL')
      if (emptyKeys.length > 0) {
        issues.push(`${emptyKeys.length} registro(s) com chave vazia: ${emptyKeys.map(r => `ID ${r.id}`).join(', ')}`)
      }

      // Verificar registros com valor muito longo
      const longValues = await this.db.queryPanel('SELECT id, \`key\`, LENGTH(\`value\`) as length FROM emulator_texts WHERE LENGTH(\`value\`) > 4000')
      if (longValues.length > 0) {
        issues.push(`${longValues.length} registro(s) com valor muito longo: ${longValues.map(r => `${r.key} (${r.length} chars)`).join(', ')}`)
      }

      // Verificar caracteres especiais perigosos
      const dangerousRecords = await this.db.queryPanel(`
        SELECT id, \`key\` FROM emulator_texts
        WHERE \`value\` LIKE '%<script%' OR \`value\` LIKE '%javascript:%' OR \`value\` LIKE '%<%' OR \`value\` LIKE '%>%'
      `)
      if (dangerousRecords.length > 0) {
        issues.push(`${dangerousRecords.length} registro(s) com caracteres potencialmente perigosos`)
      }

      const totalRecords = await this.db.queryPanel('SELECT COUNT(*) as total FROM emulator_texts')
      const total = totalRecords[0]?.total || 0

      return {
        isValid: issues.length === 0,
        issues,
        totalRecords: total
      }
    } catch (error) {
      Logger.error('Erro ao verificar integridade dos dados:', error)
      return {
        isValid: false,
        issues: ['Erro ao verificar integridade dos dados'],
        totalRecords: 0
      }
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
      }

      if (cleanedCount > 0) {
        Logger.info(`${cleanedCount} textos corrompidos foram removidos`)
        // Invalidar cache
        this.cache.del('texts:all')
      }

      return cleanedCount
    } catch (error) {
      Logger.error('Erro ao limpar textos corrompidos:', error)
      throw error
    }
  }
}