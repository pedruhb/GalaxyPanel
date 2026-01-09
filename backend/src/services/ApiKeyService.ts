import Database from '../config/database'
import { Logger } from '../utils/logger'
import { randomBytes } from 'crypto'

export interface ApiKey {
  id: number
  user_id: number
  name: string
  api_key: string
  permissions: string[]
  is_active: boolean
  last_used_at?: string
  expires_at?: string
  created_at: string
  updated_at: string
}

export interface CreateApiKeyRequest {
  name: string
  permissions?: string[]
  expires_at?: string
}

export interface UpdateApiKeyRequest {
  name?: string
  permissions?: string[]
  is_active?: boolean
  expires_at?: string
}

export interface ApiLogEntry {
  api_key_id?: number
  user_id: number
  endpoint: string
  method: string
  ip_address?: string
  user_agent?: string
  request_data?: any
  response_status: number
  response_data?: any
  execution_time_ms: number
}

export class ApiKeyService {
  private db = Database.getInstance()

  /**
   * Gerar uma nova API key
   */
  private generateApiKey(): string {
    return randomBytes(32).toString('hex')
  }

  /**
   * Criar uma nova API key para usuário
   */
  async createApiKey(userId: number, request: CreateApiKeyRequest, userType: 'admin' | 'client' | 'reseller' = 'admin'): Promise<ApiKey> {
    try {
      const apiKey = this.generateApiKey()
      const permissions = request.permissions || ['emulator.manage', 'badges.upload']

      const sql = `
        INSERT INTO user_api_keys (user_id, user_type, name, api_key, permissions, expires_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
      `

      const result = await this.db.queryPanel(sql, [
        userId,
        userType,
        request.name,
        apiKey,
        JSON.stringify(permissions),
        request.expires_at || null
      ]) as any

      const apiKeyId = result.insertId

      Logger.info(`API key criada para usuário ${userId}: ${request.name}`)

      return await this.findById(apiKeyId)
    } catch (error) {
      Logger.error('Erro ao criar API key:', error)
      throw error
    }
  }

  /**
   * Buscar API key por ID
   */
  async findById(id: number): Promise<ApiKey | null> {
    try {
      const sql = 'SELECT * FROM user_api_keys WHERE id = ?'
      const rows = await this.db.queryPanel(sql, [id]) as any[]

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        user_id: row.user_id,
        name: row.name,
        api_key: row.api_key,
        permissions: JSON.parse(row.permissions || '[]'),
        is_active: row.is_active === 1,
        last_used_at: row.last_used_at,
        expires_at: row.expires_at,
        created_at: row.created_at,
        updated_at: row.updated_at
      }
    } catch (error) {
      Logger.error('Erro ao buscar API key:', error)
      return null
    }
  }

  /**
   * Buscar API key por chave
   */
  async findByKey(apiKey: string): Promise<ApiKey | null> {
    try {
      const sql = 'SELECT * FROM user_api_keys WHERE api_key = ? AND is_active = TRUE'
      const rows = await this.db.queryPanel(sql, [apiKey]) as any[]

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]

      // Verificar expiração
      if (row.expires_at && new Date(row.expires_at) < new Date()) {
        return null
      }

      return {
        id: row.id,
        user_id: row.user_id,
        name: row.name,
        api_key: row.api_key,
        permissions: JSON.parse(row.permissions || '[]'),
        is_active: true,
        last_used_at: row.last_used_at,
        expires_at: row.expires_at,
        created_at: row.created_at,
        updated_at: row.updated_at
      }
    } catch (error) {
      Logger.error('Erro ao buscar API key por chave:', error)
      return null
    }
  }

  /**
   * Listar API keys do usuário
   */
  async findByUserId(userId: number, userType?: 'admin' | 'client' | 'reseller'): Promise<ApiKey[]> {
    try {
      let sql = 'SELECT * FROM user_api_keys WHERE user_id = ?'
      const params = [userId]

      if (userType) {
        sql += ' AND user_type = ?'
        params.push(userType)
      }

      sql += ' ORDER BY created_at DESC'

      const rows = await this.db.queryPanel(sql, params) as any[]

      return rows.map(row => ({
        id: row.id,
        user_id: row.user_id,
        name: row.name,
        api_key: row.api_key,
        permissions: JSON.parse(row.permissions || '[]'),
        is_active: row.is_active === 1,
        last_used_at: row.last_used_at,
        expires_at: row.expires_at,
        created_at: row.created_at,
        updated_at: row.updated_at
      }))
    } catch (error) {
      Logger.error('Erro ao listar API keys:', error)
      return []
    }
  }

  /**
   * Atualizar API key
   */
  async updateApiKey(id: number, userId: number, request: UpdateApiKeyRequest): Promise<ApiKey | null> {
    try {
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (request.name !== undefined) {
        updateFields.push('name = ?')
        updateValues.push(request.name)
      }

      if (request.permissions !== undefined) {
        updateFields.push('permissions = ?')
        updateValues.push(JSON.stringify(request.permissions))
      }

      if (request.is_active !== undefined) {
        updateFields.push('is_active = ?')
        updateValues.push(request.is_active ? 1 : 0)
      }

      if (request.expires_at !== undefined) {
        updateFields.push('expires_at = ?')
        updateValues.push(request.expires_at)
      }

      if (updateFields.length === 0) {
        return await this.findById(id)
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `UPDATE user_api_keys SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`

      await this.db.queryPanel(sql, [...updateValues.slice(0, -1), userId])

      Logger.info(`API key atualizada: ${id}`)

      return await this.findById(id)
    } catch (error) {
      Logger.error('Erro ao atualizar API key:', error)
      throw error
    }
  }

  /**
   * Deletar API key
   */
  async deleteApiKey(id: number, userId: number): Promise<boolean> {
    try {
      const sql = 'DELETE FROM user_api_keys WHERE id = ? AND user_id = ?'
      const result = await this.db.queryPanel(sql, [id, userId]) as any

      if (result.affectedRows > 0) {
        Logger.info(`API key deletada: ${id}`)
        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao deletar API key:', error)
      throw error
    }
  }

  /**
   * Atualizar último uso da API key
   */
  async updateLastUsed(apiKeyId: number): Promise<void> {
    try {
      const sql = 'UPDATE user_api_keys SET last_used_at = NOW() WHERE id = ?'
      await this.db.queryPanel(sql, [apiKeyId])
    } catch (error) {
      Logger.error('Erro ao atualizar último uso da API key:', error)
    }
  }

  /**
   * Verificar se API key tem permissão
   */
  hasPermission(apiKey: ApiKey, permission: string): boolean {
    return apiKey.permissions.includes(permission) || apiKey.permissions.includes('*')
  }

  /**
   * Registrar log da API
   */
  async logApiRequest(logEntry: ApiLogEntry): Promise<void> {
    try {
      const sql = `
        INSERT INTO api_logs (
          api_key_id, user_id, endpoint, method, ip_address, user_agent,
          request_data, response_status, response_data, execution_time_ms, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `

      await this.db.queryPanel(sql, [
        logEntry.api_key_id || null,
        logEntry.user_id,
        logEntry.endpoint,
        logEntry.method,
        logEntry.ip_address || null,
        logEntry.user_agent || null,
        logEntry.request_data ? JSON.stringify(logEntry.request_data) : null,
        logEntry.response_status,
        logEntry.response_data ? JSON.stringify(logEntry.response_data) : null,
        logEntry.execution_time_ms
      ])
    } catch (error) {
      Logger.error('Erro ao registrar log da API:', error)
    }
  }

  /**
   * Obter estatísticas de uso da API
   */
  async getApiStats(userId: number): Promise<{
    total_keys: number
    active_keys: number
    total_requests: number
    requests_today: number
    recent_logs: any[]
  }> {
    try {
      // Estatísticas das keys
      const [keyStats] = await this.db.queryPanel(`
        SELECT
          COUNT(*) as total_keys,
          SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_keys
        FROM user_api_keys
        WHERE user_id = ?
      `, [userId]) as any[]

      // Estatísticas de uso
      const [usageStats] = await this.db.queryPanel(`
        SELECT
          COUNT(*) as total_requests,
          SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) as requests_today
        FROM api_logs
        WHERE user_id = ?
      `, [userId]) as any[]

      // Logs recentes
      const recentLogs = await this.db.queryPanel(`
        SELECT endpoint, method, response_status, execution_time_ms, created_at
        FROM api_logs
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 10
      `, [userId]) as any[]

      return {
        total_keys: keyStats.total_keys || 0,
        active_keys: keyStats.active_keys || 0,
        total_requests: usageStats.total_requests || 0,
        requests_today: usageStats.requests_today || 0,
        recent_logs: recentLogs
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas da API:', error)
      return {
        total_keys: 0,
        active_keys: 0,
        total_requests: 0,
        requests_today: 0,
        recent_logs: []
      }
    }
  }
}

// Instância singleton
export const apiKeyService = new ApiKeyService()
