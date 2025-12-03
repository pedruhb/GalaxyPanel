import { Request, Response } from 'express'
import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogService } from '@/services/LogService'

Logger.info('🔑 AdminApiKeyController loaded')

interface AdminApiKey {
  id: number
  name: string
  api_key: string
  permissions: string[]
  is_active: boolean
  last_used_at: string | null
  created_at: string
  updated_at: string
}

export class AdminApiKeyController {
  private logService = new LogService()
  /**
   * Lista todas as chaves API do admin
   */
  async index(req: Request, res: Response) {
    try {
      Logger.info('📋 Buscando chaves API do admin')

      const sql = `
        SELECT id, name, api_key, permissions, is_active, last_used_at, created_at, updated_at
        FROM admin_api_keys
        ORDER BY created_at DESC
      `

      Logger.info('🔍 Executando query:', sql)
      const [rows] = await Database.getInstance().getPool().execute(sql) as any[]
      Logger.info(`📊 Encontrados ${rows.length} registros`)

      const apiKeys: AdminApiKey[] = rows.map(row => ({
        id: row.id,
        name: row.name,
        api_key: row.api_key,
        permissions: row.permissions ? JSON.parse(row.permissions) : [],
        is_active: row.is_active === 1,
        last_used_at: row.last_used_at,
        created_at: row.created_at,
        updated_at: row.updated_at
      }))

      res.json({
        success: true,
        data: { apiKeys }
      })
    } catch (error) {
      Logger.error('Erro ao listar chaves API do admin:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Cria uma nova chave API para admin
   */
  async store(req: Request, res: Response) {
    try {
      const { name, permissions } = req.body

      if (!name) {
        return res.status(400).json({
          success: false,
          message: 'Nome é obrigatório'
        })
      }

      // Gerar chave API única
      const apiKey = this.generateApiKey()

      const sql = `
        INSERT INTO admin_api_keys (name, api_key, permissions, is_active, created_at, updated_at)
        VALUES (?, ?, ?, TRUE, NOW(), NOW())
      `

      Logger.info('💾 Inserindo nova chave API:', { name, permissions })
      const [result] = await Database.getInstance().getPool().execute(sql, [
        name,
        apiKey,
        JSON.stringify(permissions || [])
      ]) as any[]

      // Buscar a chave criada
      const [rows] = await Database.query('SELECT * FROM admin_api_keys WHERE id = ?', [result.insertId]) as any[]

      if (rows.length === 0) {
        throw new Error('Erro ao criar chave API')
      }

      const createdApiKey: AdminApiKey = {
        id: rows[0].id,
        name: rows[0].name,
        api_key: rows[0].api_key,
        permissions: rows[0].permissions ? JSON.parse(rows[0].permissions) : [],
        is_active: rows[0].is_active === 1,
        last_used_at: rows[0].last_used_at,
        created_at: rows[0].created_at,
        updated_at: rows[0].updated_at
      }

      // Registrar log de auditoria
      await this.logService.logAdminAction(
        (req as any).user?.id || 1,
        'API_KEY_CREATED',
        `Chave API "${name}" criada com permissões: ${permissions?.join(', ') || 'nenhuma'}`,
        createdApiKey.id.toString(),
        'high'
      )

      res.status(201).json({
        success: true,
        data: { apiKey: createdApiKey }
      })
    } catch (error) {
      Logger.error('Erro ao criar chave API do admin:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Regenera a chave API principal do admin
   */
  async regenerate(req: Request, res: Response) {
    try {
      // Buscar chave principal ativa
      const [rows] = await Database.getInstance().getPool().execute(
        'SELECT id FROM admin_api_keys WHERE name = ? AND is_active = TRUE',
        ['Principal']
      ) as any[]

      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Chave API principal não encontrada'
        })
      }

      const apiKeyId = rows[0].id
      const newApiKey = this.generateApiKey()

      // Atualizar chave
      await Database.getInstance().getPool().execute(
        'UPDATE admin_api_keys SET api_key = ?, updated_at = NOW() WHERE id = ?',
        [newApiKey, apiKeyId]
      )

      // Buscar chave atualizada
      const [updatedRows] = await Database.getInstance().getPool().execute('SELECT * FROM admin_api_keys WHERE id = ?', [apiKeyId]) as any[]

      const updatedApiKey: AdminApiKey = {
        id: updatedRows[0].id,
        name: updatedRows[0].name,
        api_key: updatedRows[0].api_key,
        permissions: updatedRows[0].permissions ? JSON.parse(updatedRows[0].permissions) : [],
        is_active: updatedRows[0].is_active === 1,
        last_used_at: updatedRows[0].last_used_at,
        created_at: updatedRows[0].created_at,
        updated_at: updatedRows[0].updated_at
      }

      // Registrar log de auditoria
      await this.logService.logAdminAction(
        (req as any).user?.id || 1,
        'API_KEY_REGENERATED',
        `Chave API principal foi regenerada`,
        apiKeyId.toString(),
        'critical'
      )

      res.json({
        success: true,
        data: { apiKey: updatedApiKey }
      })
    } catch (error) {
      Logger.error('Erro ao regenerar chave API do admin:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Gera uma chave API única
   */
  private generateApiKey(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    let result = 'galaxy_api_key_'
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return result
  }
}
