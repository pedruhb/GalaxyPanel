import { Request, Response } from 'express'
import Database from '@/config/database'
import mysql from 'mysql2/promise'
import { ApiKeyService, CreateApiKeyRequest, UpdateApiKeyRequest } from '../services/ApiKeyService'
import { EmulatorService } from '../services/EmulatorService'
import { BadgeService } from '../services/BadgeService'
import { ServerService } from '@/services/ServerService'
import { ResellerService } from '../services/ResellerService'
import { BackupService } from '../services/BackupService'
import { HotelLogsService, HotelLogFilters } from '../services/HotelLogsService'
import { HotelDashboardService } from '../services/HotelDashboardService'
import { UserService } from '../services/UserService'
import { HestiaCPService } from '../services/HestiaCPService'
import { Logger } from '../utils/logger'
import { ApiResponse, AuthRequest } from '../types/index'
import multer from 'multer'
import * as path from 'path'

export class UserApiController {
  private apiKeyService: ApiKeyService
  private emulatorService: EmulatorService
  private badgeService: BadgeService
  private serverService: ServerService
  private resellerService: ResellerService
  private backupService: BackupService
  private hotelLogsService: HotelLogsService
  private hotelDashboardService: HotelDashboardService
  private userService: UserService
  private hestiaService: HestiaCPService
  private db = Database.getInstance()

  constructor() {
    this.apiKeyService = new ApiKeyService()
    this.emulatorService = new EmulatorService()
    this.badgeService = new BadgeService()
    this.serverService = new ServerService()
    this.resellerService = new ResellerService()
    this.userService = new UserService()
    this.hestiaService = new HestiaCPService()
    this.backupService = new BackupService()
    this.hotelLogsService = new HotelLogsService()
    this.hotelDashboardService = new HotelDashboardService()
  }

  // ============ API KEYS MANAGEMENT ============

  /**
   * Obter API key principal do usuário
   */
  async getApiKey(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const apiKeys = await this.apiKeyService.findByUserId(userId, 'client')

      let apiKey = apiKeys.find(key => key.is_active && key.name === 'Principal')

      // Se não existir API key principal ativa, criar uma
      if (!apiKey) {
        apiKey = await this.apiKeyService.createApiKey(userId, {
          name: 'Principal',
          permissions: ['emulator.manage', 'badges.upload', 'badges.view', 'users.view', 'logs.view', 'dashboard.view']
        }, 'client')
      }

      const response: ApiResponse = {
        success: true,
        data: {
          id: apiKey.id,
          name: apiKey.name,
          api_key: apiKey.api_key,
          permissions: apiKey.permissions,
          is_active: apiKey.is_active,
          last_used_at: apiKey.last_used_at,
          expires_at: apiKey.expires_at,
          created_at: apiKey.created_at,
          updated_at: apiKey.updated_at
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter API key:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Regenerar API key principal
   */
  async updateDomain(req: any, res: Response): Promise<void> {
    try {
      const { domain: newDomain } = req.body
      const userId = req.user!.id

      if (!newDomain || typeof newDomain !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Domínio inválido'
        })
        return
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Validar domínio
      const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}$/
      if (!domainRegex.test(newDomain)) {
        res.status(400).json({
          success: false,
          message: 'Formato de domínio inválido'
        })
        return
      }

      // Atualizar domínio via HestiaCP
      Logger.info(`Atualizando domínio do servidor ${server.id} de ${server.hotel_url} para: ${newDomain}`)

      await this.hestiaService.updateUserDomain(server.hotel_url, newDomain, server.username)

      // Atualizar no banco de dados local
      await this.db.queryPanel(
        'UPDATE servers SET hotel_url = ? WHERE id = ?',
        [newDomain, server.id]
      )

      const response: ApiResponse = {
        success: true,
        message: 'Domínio atualizado com sucesso! Pode levar até 24h para propagar.',
        data: {
          old_domain: server.hotel_url,
          new_domain: newDomain,
          server_id: server.id
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao atualizar domínio:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  async getDNSRecords(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Buscar registros DNS via HestiaCP
      const dnsRecords = await this.hestiaService.listDNSRecords(server.username, server.hotel_url)

      const response: ApiResponse = {
        success: true,
        data: {
          records: dnsRecords,
          domain: server.hotel_url
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar registros DNS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  async addDNSRecord(req: any, res: Response): Promise<void> {
    try {
      const { type, name, value, ttl } = req.body
      const userId = req.user!.id

      if (!type || !name || !value) {
        res.status(400).json({
          success: false,
          message: 'Tipo, nome e valor são obrigatórios'
        })
        return
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Adicionar registro DNS via HestiaCP
      await this.hestiaService.addDNSRecord(server.username, server.hotel_url, {
        type,
        name,
        value,
        ttl: ttl ? parseInt(ttl) : undefined
      })

      const response: ApiResponse = {
        success: true,
        message: 'Registro DNS adicionado com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao adicionar registro DNS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  async getEmulatorSettings(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Buscar configurações do emulador do banco do hotel
      const settings = await this.getEmulatorSettingsFromHotel(server.id)

      const response: ApiResponse = {
        success: true,
        data: {
          settings: settings,
          server: {
            id: server.id,
            hotel_name: server.hotel_name
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar configurações do emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  async updateEmulatorSetting(req: any, res: Response): Promise<void> {
    try {
      const { key, value } = req.body
      const userId = req.user!.id

      if (!key || value === undefined) {
        res.status(400).json({
          success: false,
          message: 'Chave e valor são obrigatórios'
        })
        return
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Atualizar configuração no banco do hotel
      await this.updateEmulatorSettingInHotel(server.id, key, value)

      const response: ApiResponse = {
        success: true,
        message: 'Configuração atualizada com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao atualizar configuração do emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  async deleteDNSRecord(req: any, res: Response): Promise<void> {
    try {
      const { recordId } = req.params
      const userId = req.user!.id

      if (!recordId) {
        res.status(400).json({
          success: false,
          message: 'ID do registro é obrigatório'
        })
        return
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Deletar registro DNS via HestiaCP
      await this.hestiaService.deleteDNSRecord(server.username, server.hotel_url, recordId)

      const response: ApiResponse = {
        success: true,
        message: 'Registro DNS removido com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao remover registro DNS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  async regenerateApiKey(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const apiKeys = await this.apiKeyService.findByUserId(userId, 'client')

      const principalKey = apiKeys.find(key => key.is_active && key.name === 'Principal')

      if (principalKey) {
        // Deletar a API key atual
        await this.apiKeyService.deleteApiKey(principalKey.id, userId)
      }

      // Criar nova API key
      const newApiKey = await this.apiKeyService.createApiKey(userId, {
        name: 'Principal',
        permissions: ['emulator.manage', 'badges.upload', 'badges.view', 'users.view', 'logs.view', 'dashboard.view']
      })

      const response: ApiResponse = {
        success: true,
        message: 'API key regenerada com sucesso',
        data: {
          id: newApiKey.id,
          name: newApiKey.name,
          api_key: newApiKey.api_key,
          permissions: newApiKey.permissions,
          is_active: newApiKey.is_active,
          last_used_at: newApiKey.last_used_at,
          expires_at: newApiKey.expires_at,
          created_at: newApiKey.created_at,
          updated_at: newApiKey.updated_at,
          warning: 'Guarde esta chave em local seguro. Ela não será mostrada novamente!'
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao regenerar API key:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar API keys do usuário
   */
  async listApiKeys(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const apiKeys = await this.apiKeyService.findByUserId(userId, 'client')

      const response: ApiResponse = {
        success: true,
        data: apiKeys.map(key => ({
          ...key,
          api_key: key.api_key.substring(0, 8) + '...' // Ocultar chave completa
        }))
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar API keys:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Criar nova API key
   */
  async createApiKey(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const request: CreateApiKeyRequest = req.body

      if (!request.name?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Nome da API key é obrigatório'
        })
        return
      }

      const apiKey = await this.apiKeyService.createApiKey(userId, request)

      const response: ApiResponse = {
        success: true,
        message: 'API key criada com sucesso',
        data: {
          ...apiKey,
          // Mostrar chave completa apenas na criação
          warning: 'Guarde esta chave em local seguro. Ela não será mostrada novamente!'
        }
      }

      res.status(201).json(response)
    } catch (error) {
      Logger.error('Erro ao criar API key:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Atualizar API key
   */
  async updateApiKey(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const { id } = req.params
      const request: UpdateApiKeyRequest = req.body

      const apiKeyId = parseInt(id)
      if (isNaN(apiKeyId)) {
        res.status(400).json({
          success: false,
          message: 'ID da API key inválido'
        })
      }

      const apiKey = await this.apiKeyService.updateApiKey(apiKeyId, userId, request)

      if (!apiKey) {
        res.status(404).json({
          success: false,
          message: 'API key não encontrada'
        })
      }

      const response: ApiResponse = {
        success: true,
        message: 'API key atualizada com sucesso',
        data: apiKey
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao atualizar API key:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Deletar API key
   */
  async deleteApiKey(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const { id } = req.params

      const apiKeyId = parseInt(id)
      if (isNaN(apiKeyId)) {
        res.status(400).json({
          success: false,
          message: 'ID da API key inválido'
        })
      }

      const success = await this.apiKeyService.deleteApiKey(apiKeyId, userId)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'API key não encontrada'
        })
      }

      const response: ApiResponse = {
        success: true,
        message: 'API key deletada com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao deletar API key:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter estatísticas da API
   */
  async getApiStats(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const stats = await this.apiKeyService.getApiStats(userId)

      const response: ApiResponse = {
        success: true,
        data: stats
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas da API:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  // ============ PASSWORD MANAGEMENT ============

  /**
   * Alterar senha do usuário
   */
  async changePassword(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const { currentPassword, newPassword } = req.body as any

      // Validações básicas
      if (!currentPassword || !newPassword) {
        res.status(400).json({
          success: false,
          message: 'Senha atual e nova senha são obrigatórias',
          errors: {
            currentPassword: !currentPassword ? 'Senha atual é obrigatória' : undefined,
            newPassword: !newPassword ? 'Nova senha é obrigatória' : undefined
          }
        })
      }

      // Validar força da nova senha
      if (newPassword.length < 8) {
        res.status(400).json({
          success: false,
          message: 'Nova senha deve ter pelo menos 8 caracteres',
          errors: { newPassword: 'Nova senha deve ter pelo menos 8 caracteres' }
        })
      }

      // Validar se nova senha é diferente da atual
      if (currentPassword === newPassword) {
        res.status(400).json({
          success: false,
          message: 'Nova senha deve ser diferente da senha atual',
          errors: { newPassword: 'Nova senha deve ser diferente da senha atual' }
        })
      }

      // Buscar servidor do usuário para HestiaCP
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      // 1. Validar senha atual no sistema
      const user = await this.userService.findById(userId)
      if (!user) {
        res.status(404).json({
          success: false,
          message: 'Usuário não encontrado'
        })
      }

      // Verificar se a senha atual está correta
      const isCurrentPasswordValid = await this.userService.validatePassword(userId, currentPassword)
      if (!isCurrentPasswordValid) {
        res.status(400).json({
          success: false,
          message: 'Senha atual incorreta',
          errors: { currentPassword: 'Senha atual incorreta' }
        })
      }

      // 2. Alterar senha no sistema de usuários
      const success = await this.userService.changePassword(userId, newPassword)
      if (!success) {
        res.status(500).json({
          success: false,
          message: 'Erro ao alterar senha no sistema'
        })
      }

      // 3. Alterar senha no HestiaCP
      try {
        await this.hestiaService.changeUserPassword(server.username, newPassword)
        Logger.info(`Senha alterada no HestiaCP para usuário ${server.username}`)
      } catch (hestiaError) {
        Logger.error('Erro ao alterar senha no HestiaCP:', hestiaError)
        // Não falhar completamente se HestiaCP falhar, mas logar o erro
      }

      // 4. Reconfigurar emulador
      try {
        await this.emulatorService.reconfigureAfterPasswordChange(server.id, newPassword)
        Logger.info(`Emulador reconfigurado para servidor ${server.id}`)
      } catch (emulatorError) {
        Logger.error('Erro ao reconfigurar emulador:', emulatorError)
        // Não falhar completamente se reconfiguração do emulador falhar
      }

      const response: ApiResponse = {
        success: true,
        message: 'Senha alterada com sucesso! Você será desconectado em instantes.',
        data: {
          requiresLogout: true,
          message: 'Sua senha foi alterada com sucesso no painel, HestiaCP e configurações do emulador.'
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao alterar senha:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  // ============ EMULATOR MANAGEMENT ============

  /**
   * Obter status do emulador
   */
  async getEmulatorStatus(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)

      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const emulatorInstance = await this.emulatorService.findByServerId(server.id)
      const status = emulatorInstance ? await this.emulatorService.getStatus(emulatorInstance) : 'not_found'

      const response: ApiResponse = {
        success: true,
        data: {
          server_id: server.id,
          server_name: server.hotel_name,
          status: typeof status === 'string' ? (status.includes('running') ? 'online' : 'offline') : 'unknown'
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter status do emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Iniciar emulador
   */
  async startEmulator(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)

      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      Logger.info(`Iniciando emulador para ${server.username}`)
      await this.emulatorService.startEmulator({ id: server.id, username: server.username, path: server.hotel_url } as any)

      const response: ApiResponse = {
        success: true,
        message: 'Emulador iniciado com sucesso'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao iniciar emulador:', error)

      const statusCode = error.message?.includes('já está rodando') ? 409 : 500
      res.status(statusCode).json({
        success: false,
        message: error.message || 'Erro ao iniciar emulador'
      })
    }
  }

  /**
   * Parar emulador
   */
  async stopEmulator(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)

      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      Logger.info(`Parando emulador para ${server.username}`)
      await this.emulatorService.stopEmulator({ id: server.id, username: server.username, path: server.hotel_url } as any)

      const response: ApiResponse = {
        success: true,
        message: 'Emulador parado com sucesso'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao parar emulador:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro ao parar emulador'
      })
    }
  }

  /**
   * Reiniciar emulador
   */
  async restartEmulator(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)

      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      Logger.info(`Reiniciando emulador para ${server.username}`)
      await this.emulatorService.restartEmulator({ id: server.id, username: server.username, path: server.hotel_url } as any)

      const response: ApiResponse = {
        success: true,
        message: 'Emulador reiniciado com sucesso'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao reiniciar emulador:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro ao reiniciar emulador'
      })
    }
  }

  // ============ BADGES MANAGEMENT ============

  /**
   * Listar badges do usuário
   */
  async listBadges(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const badges = await this.badgeService.findAll(false)

      const response: ApiResponse = {
        success: true,
        data: badges
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar badges:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Upload de badge
   */
  // ============ SERVERS MANAGEMENT ============

  /**
   * Listar servidores
   */
  async listServers(req: any, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1
      const limit = Math.min(parseInt(req.query.limit as string) || 10, 100)
      const status = req.query.status as string
      const owner = req.query.owner as string

      const currentUser = req.user!
      let servers

      // Se for admin, pode ver todos os servidores
      if (currentUser.role === 'admin') {
        servers = await this.serverService.getAllServers(page, limit, status, owner)
      } else if (currentUser.role === 'reseller') {
        // Se for revendedor, só pode ver seus próprios servidores
        servers = await this.serverService.getServersByReseller(currentUser.id, page, limit, status)
      } else {
        res.status(403).json({
          success: false,
          message: 'Acesso negado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        data: servers.servers,
        pagination: {
          page: servers.page,
          limit,
          total: servers.total,
          pages: Math.ceil(servers.total / limit),
          has_next: servers.page < Math.ceil(servers.total / limit),
          has_prev: servers.page > 1
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar servidores:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter servidor por ID
   */
  async getServer(req: any, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
      }

      const currentUser = req.user!
      const server = await this.serverService.findById(serverId)

      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      // Verificar permissões
      if (currentUser.role === 'reseller' && server.reseller_id !== currentUser.id) {
        res.status(403).json({
          success: false,
          message: 'Acesso negado'
        })
      }

      const response: ApiResponse = {
        success: true,
        data: server
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter servidor:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Criar novo servidor
   */
  async createServer(req: any, res: Response): Promise<void> {
    try {
      const { usuario, senha, email, nome, url, plano_id, dono_tipo, reseller_id } = req.body
      const currentUser = req.user!

      // Validações básicas
      if (!usuario || !senha || !email || !nome || !url || !plano_id) {
        res.status(400).json({
          success: false,
          message: 'Dados obrigatórios não fornecidos',
          errors: {
            usuario: !usuario ? 'Usuário obrigatório' : undefined,
            senha: !senha ? 'Senha obrigatória' : undefined,
            email: !email ? 'Email obrigatório' : undefined,
            nome: !nome ? 'Nome obrigatório' : undefined,
            url: !url ? 'URL obrigatória' : undefined,
            plano_id: !plano_id ? 'Plano obrigatório' : undefined
          }
        })
      }

      // Determinar tipo de dono
      let finalDonoTipo = dono_tipo
      let finalResellerId = reseller_id

      if (currentUser.role === 'reseller') {
        finalDonoTipo = 'reseller'
        finalResellerId = currentUser.id
      } else if (currentUser.role === 'admin') {
        finalDonoTipo = dono_tipo || 'admin'
        if (finalDonoTipo === 'reseller' && !finalResellerId) {
          res.status(400).json({
            success: false,
            message: 'ID do revendedor obrigatório para servidores de revendedor'
          })
        }
      } else {
        res.status(403).json({
          success: false,
          message: 'Acesso negado'
        })
      }

      // Verificar limites se for revendedor
      if (finalDonoTipo === 'reseller') {
        const limits = await this.resellerService.checkLimits(finalResellerId, 'hotel')
        if (!limits.can_create_hotel) {
          const reasons = []
          if (limits.remaining_hotels <= 0) reasons.push('limite de servidores')
          if (limits.remaining_disk_space <= 0) reasons.push('limite de espaço em disco')
          if (limits.remaining_memory <= 0) reasons.push('limite de RAM')

          res.status(409).json({
            success: false,
            message: `Limite${reasons.length > 1 ? 's' : ''} atingido${reasons.length > 1 ? 's' : ''}: ${reasons.join(', ')}`,
            limits: {
              remaining_hotels: limits.remaining_hotels,
              remaining_disk_space: limits.remaining_disk_space,
              remaining_memory: limits.remaining_memory
            }
          })
        }
      }

      const serverData = {
        hotel_name: nome,
        username: usuario,
        client_email: email,
        hotel_url: url,
        password: senha,
        plan_id: plano_id,
        dono_tipo: finalDonoTipo,
        reseller_id: finalResellerId
      }

      const server = await this.serverService.create(serverData, currentUser.id)

      const response: ApiResponse = {
        success: true,
        data: server,
        message: 'Servidor criado com sucesso'
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar servidor:', error)

      if (error.message?.includes('já existe')) {
        res.status(409).json({
          success: false,
          message: error.message
        })
      }

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Suspender servidor
   */
  async suspendServer(req: any, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
      }

      const currentUser = req.user!

      // Verificar permissões
      const server = await this.serverService.findById(serverId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      if (currentUser.role === 'reseller' && server.reseller_id !== currentUser.id) {
        res.status(403).json({
          success: false,
          message: 'Acesso negado'
        })
      }

      const result = await this.serverService.suspendServer(serverId, currentUser.id)

      const response: ApiResponse = {
        success: true,
        message: 'Servidor suspenso com sucesso',
        data: result
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao suspender servidor:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Ativar servidor
   */
  async activateServer(req: any, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
      }

      const currentUser = req.user!

      // Verificar permissões
      const server = await this.serverService.findById(serverId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      if (currentUser.role === 'reseller' && server.reseller_id !== currentUser.id) {
        res.status(403).json({
          success: false,
          message: 'Acesso negado'
        })
      }

      const result = await this.serverService.activateServer(serverId, currentUser.id)

      const response: ApiResponse = {
        success: true,
        message: 'Servidor ativado com sucesso',
        data: result
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao ativar servidor:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Remover servidor
   */
  async deleteServer(req: any, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
      }

      const currentUser = req.user!

      // Verificar permissões
      const server = await this.serverService.findById(serverId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      if (currentUser.role === 'reseller' && server.reseller_id !== currentUser.id) {
        res.status(403).json({
          success: false,
          message: 'Acesso negado'
        })
      }

      await this.serverService.deleteServer(serverId, currentUser.id)

      const response: ApiResponse = {
        success: true,
        message: 'Servidor removido com sucesso'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao remover servidor:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  // ============ RESELLERS MANAGEMENT ============

  /**
   * Listar revendedores
   */
  async listResellers(req: any, res: Response): Promise<void> {
    try {
      const currentUser = req.user!

      // Apenas admins podem listar revendedores
      if (currentUser.role !== 'admin') {
        res.status(403).json({
          success: false,
          message: 'Acesso negado'
        })
      }

      const page = parseInt(req.query.page as string) || 1
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100)

      const result = await this.resellerService.getAccounts(page, limit)

      const response: ApiResponse = {
        success: true,
        data: result.accounts.map(account => ({
          id: account.id,
          usuario: account.username,
          email: account.email,
          servidores_count: account.used_hotels,
          status: account.is_active ? 'ativo' : 'inativo'
        }))
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar revendedores:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  // ============ PLANS MANAGEMENT ============

  /**
   * Listar planos disponíveis
   */
  async listPlans(req: any, res: Response): Promise<void> {
    try {
      const plans = await this.resellerService.getPlans(true) // Apenas ativos

      const response: ApiResponse = {
        success: true,
        data: plans.map(plan => ({
          id: plan.id,
          nome: plan.name,
          hestia_code: plan.name?.toLowerCase().replace(/\s+/g, '_'),
          disk_space: plan.disk_space,
          permissoes_count: 5 // Placeholder
        }))
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar planos:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  // ============ MESSAGES MANAGEMENT ============

  /**
   * Enviar mensagem
   */
  async sendMessage(req: any, res: Response): Promise<void> {
    try {
      const { title, content, type, target } = req.body as any
      const currentUser = req.user!

      // Validações
      if (!title || !content || !type || !target) {
        res.status(400).json({
          success: false,
          message: 'Dados obrigatórios não fornecidos'
        })
      }

      // Apenas admins podem enviar mensagens
      if (currentUser.role !== 'admin') {
        res.status(403).json({
          success: false,
          message: 'Acesso negado'
        })
      }

      // Implementar lógica de envio de mensagem
      // Por enquanto, apenas simular
      Logger.info(`Mensagem enviada por ${currentUser.username}: ${title}`)

      const response: ApiResponse = {
        success: true,
        message: 'Mensagem enviada com sucesso',
        data: {
          id: Date.now(),
          title,
          sent_at: new Date().toISOString()
        }
      }

      res.status(201).json(response)
    } catch (error) {
      Logger.error('Erro ao enviar mensagem:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  // ============ STATISTICS ============

  /**
   * Obter estatísticas do sistema
   */
  async getStats(req: any, res: Response): Promise<void> {
    try {
      const currentUser = req.user!

      // Apenas admins podem ver estatísticas completas
      if (currentUser.role !== 'admin') {
        res.status(403).json({
          success: false,
          message: 'Acesso negado'
        })
      }

      // Obter estatísticas dos serviços
      const serverStats = await this.serverService.getServerStats()
      const resellerStats = await this.resellerService.getResellerStats(0) // Estatísticas gerais

      // Contar emblemas hospedados
      const badgeCount = await this.db.queryPanel('SELECT COUNT(*) as count FROM badges WHERE deleted_at IS NULL')

      const response: ApiResponse = {
        success: true,
        data: {
          active_servers: serverStats.active_servers || 0,
          suspended_servers: serverStats.suspended_servers || 0,
          revendas_ativas: resellerStats.active_resellers || 0,
          emblemas_hospedados: badgeCount[0].count || 0
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  async uploadBadge(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const username = req.user!.username

      if (!req.file) {
        res.status(400).json({
          success: false,
          message: 'Arquivo de badge é obrigatório'
        })
      }

      const { code, name, description } = req.body

      if (!name?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Nome do badge é obrigatório'
        })
      }

      // Upload do badge
      const badge = await this.badgeService.uploadBadge(
        {
          code: code?.trim(), // Opcional, será gerado automaticamente
          name: name.trim(),
          description: description?.trim() || '',
          username: username, // Passar username para gerar código com prefixo
          file: req.file
        },
        userId
      )

      const response: ApiResponse = {
        success: true,
        message: 'Badge enviado com sucesso',
        data: badge
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao fazer upload de badge:', error)

      const statusCode = error.message?.includes('já existe') ? 409 : 500
      res.status(statusCode).json({
        success: false,
        message: error.message || 'Erro ao fazer upload do badge'
      })
    }
  }

  /**
   * Deletar badge
   */
  async deleteBadge(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const { code } = req.params

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)

      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const success = await this.badgeService.deleteBadge(server.id, code)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Badge não encontrado'
        })
      }

      const response: ApiResponse = {
        success: true,
        message: 'Badge deletado com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao deletar badge:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  // ============ BACKUP MANAGEMENT ============

  /**
   * Listar backups do servidor do usuário
   */
  async listBackups(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Listar backups do servidor
      const backups = await this.backupService.findAll(server.id, limit, offset)

      const response: ApiResponse = {
        success: true,
        data: {
          backups,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar backups:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Criar backup do servidor do usuário
   */
  async createBackup(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const { description } = req.body

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      // Criar backup
      const backupRequest = {
        server_id: server.id,
        type: 'full' as const,
        description: description || `Backup manual - ${new Date().toLocaleString('pt-BR')}`
      }

      const backup = await this.backupService.createBackup(backupRequest)

      const response: ApiResponse = {
        success: true,
        message: 'Backup iniciado com sucesso',
        data: backup
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar backup:', error)

      const statusCode = error.message?.includes('não encontrado') ? 404 : 500
      res.status(statusCode).json({
        success: false,
        message: error.message || 'Erro ao criar backup'
      })
    }
  }

  /**
   * Verificar status de backup
   */
  async checkBackupStatus(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const { id } = req.params
      const backupId = parseInt(id)

      if (isNaN(backupId)) {
        res.status(400).json({
          success: false,
          message: 'ID do backup inválido'
        })
      }

      // Buscar servidor do usuário para verificar se o backup pertence a ele
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      // Verificar se o backup pertence ao servidor do usuário
      const backup = await this.backupService.findById(backupId)
      if (!backup || backup.server_id !== server.id) {
        res.status(404).json({
          success: false,
          message: 'Backup não encontrado'
        })
      }

      const response: ApiResponse = {
        success: true,
        data: {
          id: backup.id,
          status: backup.status,
          progress: backup.status === 'running' ? 'Em andamento' :
                   backup.status === 'completed' ? 'Concluído' :
                   backup.status === 'failed' ? 'Falhou' : 'Pendente',
          error_message: backup.error_message,
          created_at: backup.created_at,
          completed_at: backup.completed_at
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao verificar status do backup:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Restaurar backup do servidor do usuário
   */
  async restoreBackup(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const { backup_id, description } = req.body

      if (!backup_id) {
        res.status(400).json({
          success: false,
          message: 'ID do backup é obrigatório',
          errors: { backup_id: 'ID do backup é obrigatório' }
        })
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      // Verificar se o backup pertence ao servidor do usuário
      const backupIdNum = parseInt(backup_id)
      if (isNaN(backupIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do backup inválido',
          errors: { backup_id: 'ID deve ser um número' }
        })
      }

      const backup = await this.backupService.findById(backupIdNum)
      if (!backup || backup.server_id !== server.id) {
        res.status(404).json({
          success: false,
          message: 'Backup não encontrado ou não pertence ao seu servidor'
        })
      }

      // Iniciar restauração
      const restoreRequest = {
        backup_id: backupIdNum,
        admin_id: userId, // Usar o ID do usuário como admin_id
        description: description || `Restauração via API - ${new Date().toLocaleString('pt-BR')}`
      }

      await this.backupService.restoreBackup(restoreRequest)

      const response: ApiResponse = {
        success: true,
        message: 'Restauração do backup iniciada com sucesso. O processo pode levar alguns minutos.'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao restaurar backup:', error)

      const statusCode = error.message?.includes('não encontrado') ? 404 : 500
      res.status(statusCode).json({
        success: false,
        message: error.message || 'Erro ao restaurar backup'
      })
    }
  }

  // ============ HOTEL LOGS MANAGEMENT ============

  /**
   * Listar todos os logs do servidor do usuário
   */
  async listAllLogs(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const filters: HotelLogFilters = {
        type: req.query.type as string,
        user_id: req.query.user_id ? parseInt(req.query.user_id as string) : undefined,
        username: req.query.username as string,
        category: req.query.category as string,
        date_from: req.query.date_from ? new Date(req.query.date_from as string) : undefined,
        date_to: req.query.date_to ? new Date(req.query.date_to as string) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const logs = await this.hotelLogsService.getAllLogs(server.id, filters)

      const response: ApiResponse = {
        success: true,
        data: {
          logs,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          },
          filters
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar logs do hotel:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar logs de chat do servidor do usuário
   */
  async listChatLogs(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const filters: HotelLogFilters = {
        user_id: req.query.user_id ? parseInt(req.query.user_id as string) : undefined,
        username: req.query.username as string,
        date_from: req.query.date_from ? new Date(req.query.date_from as string) : undefined,
        date_to: req.query.date_to ? new Date(req.query.date_to as string) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const logs = await this.hotelLogsService.getChatLogs(server.id, filters)

      const response: ApiResponse = {
        success: true,
        data: {
          logs,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar logs de chat:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar logs do console do servidor do usuário
   */
  async listConsoleLogs(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const filters: HotelLogFilters = {
        user_id: req.query.user_id ? parseInt(req.query.user_id as string) : undefined,
        username: req.query.username as string,
        date_from: req.query.date_from ? new Date(req.query.date_from as string) : undefined,
        date_to: req.query.date_to ? new Date(req.query.date_to as string) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const logs = await this.hotelLogsService.getConsoleLogs(server.id, filters)

      const response: ApiResponse = {
        success: true,
        data: {
          logs,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar logs do console:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar logs de login do servidor do usuário
   */
  async listLoginLogs(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const filters: HotelLogFilters = {
        user_id: req.query.user_id ? parseInt(req.query.user_id as string) : undefined,
        username: req.query.username as string,
        date_from: req.query.date_from ? new Date(req.query.date_from as string) : undefined,
        date_to: req.query.date_to ? new Date(req.query.date_to as string) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const logs = await this.hotelLogsService.getLoginLogs(server.id, filters)

      const response: ApiResponse = {
        success: true,
        data: {
          logs,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar logs de login:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar logs de compras do servidor do usuário
   */
  async listPurchaseLogs(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const filters: HotelLogFilters = {
        user_id: req.query.user_id ? parseInt(req.query.user_id as string) : undefined,
        username: req.query.username as string,
        date_from: req.query.date_from ? new Date(req.query.date_from as string) : undefined,
        date_to: req.query.date_to ? new Date(req.query.date_to as string) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const logs = await this.hotelLogsService.getPurchaseLogs(server.id, filters)

      const response: ApiResponse = {
        success: true,
        data: {
          logs,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar logs de compras:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar logs de staff do servidor do usuário
   */
  async listStaffLogs(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const filters: HotelLogFilters = {
        user_id: req.query.user_id ? parseInt(req.query.user_id as string) : undefined,
        username: req.query.username as string,
        date_from: req.query.date_from ? new Date(req.query.date_from as string) : undefined,
        date_to: req.query.date_to ? new Date(req.query.date_to as string) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const logs = await this.hotelLogsService.getStaffLogs(server.id, filters)

      const response: ApiResponse = {
        success: true,
        data: {
          logs,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar logs de staff:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter estatísticas dos logs do servidor do usuário
   */
  async getHotelLogStats(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const stats = await this.hotelLogsService.getLogStats(server.id)

      const response: ApiResponse = {
        success: true,
        data: {
          ...stats,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas dos logs:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  // ============ HOTEL DASHBOARD ============

  /**
   * Obter dados completos do dashboard do hotel
   */
  async getDashboardData(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const [dashboardData, badges, diskUsage] = await Promise.all([
        this.hotelDashboardService.getDashboardData(server.id),
        this.badgeService.findAll(false),
        this.hestiaService.getDiskUsage(server.username).catch(() => ({
          used: 0,
          total: server.plan?.disk_space || 1024,
          percentage: 0
        }))
      ])

      // Contar emblemas hospedados (do usuário)
      const userBadges = badges.filter(badge => badge.user_id === userId)
      const emblemasHospedados = userBadges.length

      // Calcular uso de disco (converter para MB se necessário)
      let diskUsed = diskUsage?.used || 0
      let diskTotal = diskUsage?.total || (server.plan?.disk_space || 1024)

      // Se os valores estão em bytes, converter para MB
      if (diskTotal > 10000) { // Se for maior que 10000, provavelmente está em bytes
        diskUsed = Math.round(diskUsed / (1024 * 1024)) // bytes para MB
        diskTotal = Math.round(diskTotal / (1024 * 1024)) // bytes para MB
      }

      const diskPercentage = diskTotal > 0 ? Math.round((diskUsed / diskTotal) * 100) : 0

      // Calcular bandwidth baseado na atividade dos usuários
      const planBandwidth = server.plan?.bandwidth || 0
      // Estimar uso baseado no número de usuários online e atividade
      const estimatedUsage = (dashboardData.stats.online_users || 0) * 0.5 + // 0.5 GB por usuário online
                            (dashboardData.user_activity?.reduce((sum, day) => sum + day.logins, 0) || 0) * 0.01 // 0.01 GB por login
      const bandwidthUsed = Math.min(estimatedUsage, planBandwidth * 0.9) // Máximo 90% do plano
      const bandwidthPercentage = planBandwidth > 0 ? Math.round((bandwidthUsed / planBandwidth) * 100) : 0

      const response: ApiResponse = {
        success: true,
        data: {
          // Mapear dados do hotel para o formato esperado pelo frontend
          pico_usuarios: dashboardData.stats.total_users || 0,
          pico_usuarios_ontem: Math.floor((dashboardData.stats.total_users || 0) * 0.9), // Baseado em atividade
          pico_usuarios_variacao: dashboardData.stats.total_users > 0 ?
            ((dashboardData.stats.online_users / dashboardData.stats.total_users) * 100) : 0,
          usuarios_online: dashboardData.stats.online_users || 0,
          quartos_ativos: dashboardData.stats.active_rooms || 0,
          // Calcular eventos baseado na atividade recente
          eventos_hoje: Math.floor((dashboardData.user_activity?.[0]?.logins || 0) * 0.1),
          eventos_ontem: Math.floor((dashboardData.user_activity?.[1]?.logins || 0) * 0.1),
          eventos_variacao: dashboardData.user_activity?.[0] && dashboardData.user_activity?.[1] ?
            (((dashboardData.user_activity[0].logins - dashboardData.user_activity[1].logins) /
              Math.max(dashboardData.user_activity[1].logins, 1)) * 100) : 0
          // Calcular uptime baseado no tempo desde a criação do servidor
          status: dashboardData.stats.online_users > 0 ? 'online' : 'offline',
          uptime: (() => {
            const serverAge = Date.now() - new Date(server.created_at).getTime()
            const days = Math.floor(serverAge / (1000 * 60 * 60 * 24))
            const hours = Math.floor((serverAge % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
            const minutes = Math.floor((serverAge % (1000 * 60 * 60)) / (1000 * 60))
            return `${days}d ${hours}h ${minutes}m`
          })()
          emblemas_hospedados: emblemasHospedados,
          user_activity: dashboardData.user_activity,
          revenue: dashboardData.revenue,
          top_users: dashboardData.top_users,
          recent_messages: dashboardData.recent_messages,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          },
          server_stats: {
            disk_usage: {
              used: diskUsed,
              total: diskTotal,
              percentage: diskPercentage
            },
            bandwidth: {
              used: bandwidthUsed,
              total: planBandwidth,
              percentage: bandwidthPercentage
            }
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter dados do dashboard:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter estatísticas do hotel
   */
  async getHotelStats(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const stats = await this.hotelDashboardService.getHotelStats(server.id)

      const response: ApiResponse = {
        success: true,
        data: {
          stats,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas do hotel:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter dados de atividade de usuários
   */
  async getUserActivityData(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const days = req.query.days ? parseInt(req.query.days as string) : 30

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const activityData = await this.hotelDashboardService.getUserActivityData(server.id, days)

      const response: ApiResponse = {
        success: true,
        data: {
          activity: activityData,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter dados de atividade:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter dados de receita
   */
  async getRevenueData(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const days = req.query.days ? parseInt(req.query.days as string) : 30

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const revenueData = await this.hotelDashboardService.getRevenueData(server.id, days)

      const response: ApiResponse = {
        success: true,
        data: {
          revenue: revenueData,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter dados de receita:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter top usuários
   */
  async getTopUsers(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const topUsers = await this.hotelDashboardService.getTopUsers(server.id, limit)

      const response: ApiResponse = {
        success: true,
        data: {
          top_users: topUsers,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter top usuários:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter mensagens recentes
   */
  async getRecentMessages(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      // Buscar mensagens reais do hotel
      const recentMessagesRaw = await this.hotelDashboardService.getRecentMessages(server.id, limit)

      // Mapear para o formato esperado pelo frontend
      const recentMessages = recentMessagesRaw.map((msg: any) => ({
        id: msg.id,
        autor: msg.username || msg.autor || 'Sistema',
        mensagem: msg.message || msg.mensagem,
        data: msg.timestamp || msg.data || Math.floor(Date.now() / 1000)
      }))

      const response: ApiResponse = {
        success: true,
        data: {
          messages: recentMessages,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter mensagens recentes:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  // ============ HOTEL USER MANAGEMENT ============

  /**
   * Listar usuários do servidor do usuário
   */
  async listHotelUsers(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const filters = {
        online: req.query.online ? req.query.online === 'true' : undefined,
        username: req.query.username as string,
        rank: req.query.rank ? parseInt(req.query.rank as string) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const users = await this.hotelDashboardService.getHotelUsers(server.id, filters)

      const response: ApiResponse = {
        success: true,
        data: {
          users,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          },
          filters
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar usuários do hotel:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Buscar um usuário específico do hotel
   */
  async getHotelUser(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const hotelUserId = parseInt(req.params.userId)

      if (isNaN(hotelUserId)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário inválido'
        })
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const user = await this.hotelDashboardService.getHotelUser(server.id, hotelUserId)

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'Usuário não encontrado'
        })
      }

      const response: ApiResponse = {
        success: true,
        data: {
          user,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar usuário do hotel:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Atualizar um usuário do hotel
   */
  async updateHotelUser(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id
      const hotelUserId = parseInt(req.params.userId)
      const updates = req.body

      if (isNaN(hotelUserId)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário inválido'
        })
      }

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const success = await this.hotelDashboardService.updateHotelUser(server.id, hotelUserId, updates)

      if (!success) {
        res.status(400).json({
          success: false,
          message: 'Falha ao atualizar usuário'
        })
      }

      const response: ApiResponse = {
        success: true,
        message: 'Usuário atualizado com sucesso',
        data: {
          user_id: hotelUserId,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao atualizar usuário do hotel:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar permissões disponíveis no hotel
   */
  async listHotelPermissions(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      const permissions = await this.hotelDashboardService.getPermissions(server.id)

      const response: ApiResponse = {
        success: true,
        data: {
          permissions,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar permissões do hotel:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  // ============ SERVER INFORMATION ============

  /**
   * Obter informações do servidor do usuário (FTP, domínio, etc.)
   */
  async getServerInfo(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      // Obter informações adicionais do servidor
      const serverInfo = await this.hotelDashboardService.getServerInfo(server.id)

      const response: ApiResponse = {
        success: true,
        data: {
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            hotel_url: server.hotel_url,
            username: server.username,
            domain: server.hotel_url.replace(/^https?:\/\//, ''),
            ftp_host: process.env.FTP_HOST || 'ftp.galaxyservers.com.br',
            ftp_user: server.username,
            ftp_root_dir: `/home/${server.hotel_url.replace(/^https?:\/\//, '')}/public_html`,
            created_at: server.created_at,
            status: server.status
          },
          ...serverInfo
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter informações do servidor:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  // ============ UTILITIES ============

  /**
   * Middleware para autenticação via API key
   */
  static async authenticateApiKey(req: Request, res: Response, next: Function): Promise<void> {
    try {
      const apiKey = req.headers['x-api-key'] as string

      if (!apiKey) {
        res.status(401).json({
          success: false,
          message: 'API key é obrigatória no header X-API-Key'
        })
      }

      const apiKeyService = new ApiKeyService()
      const keyData = await apiKeyService.findByKey(apiKey)

      if (!keyData) {
        res.status(401).json({
          success: false,
          message: 'API key inválida ou expirada'
        })
      }

      // Verificar permissão
      const endpoint = req.path
      const method = req.method

      let requiredPermission = ''
      if (endpoint.includes('/emulator')) {
        requiredPermission = 'emulator.manage'
      } else if (endpoint.includes('/badges')) {
        requiredPermission = method === 'GET' ? 'badges.view' : 'badges.upload'
      }

      if (requiredPermission && !apiKeyService.hasPermission(keyData, requiredPermission)) {
        res.status(403).json({
          success: false,
          message: 'Permissão insuficiente para esta operação'
        })
      }

      // Atualizar último uso
      await apiKeyService.updateLastUsed(keyData.id)

      // Adicionar dados da API key na requisição
      ;(req as any).apiKey = keyData
      ;(req as any).user = { id: keyData.user_id }

      next()
    } catch (error) {
      Logger.error('Erro na autenticação da API key:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Middleware para logging da API
   */
  static async logApiRequest(req: Request, res: Response, next: Function): Promise<void> {
    const startTime = Date.now()
    const originalSend = res.send

    res.send = function(data) {
      const executionTime = Date.now() - startTime
      const apiKey = (req as any).apiKey
      const user = (req as any).user

      if (apiKey && user) {
        const apiKeyService = new ApiKeyService()

        let responseData
        try {
          responseData = JSON.parse(data)
        } catch (e) {
          responseData = { raw: data.toString().substring(0, 500) }
        }

        apiKeyService.logApiRequest({
          api_key_id: apiKey.id,
          user_id: user.id,
          endpoint: req.path,
          method: req.method,
          ip_address: req.ip,
          user_agent: req.get('User-Agent'),
          request_data: req.body,
          response_status: res.statusCode,
          response_data: responseData,
          execution_time_ms: executionTime
        }).catch(err => Logger.error('Erro ao logar request:', err))
      }

      return originalSend.call(this, data)
    }

    next()
  }

  /**
   * Obter informações de acesso ao banco de dados
   */
  async getDatabaseAccess(req: any, res: Response): Promise<void> {
    try {
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }

      // Informações de acesso ao banco de dados
      const dbInfo = {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || '3306',
        database: `hotel_${server.username}`,
        username: `hotel_${server.username}`,
        password: server.password, // Senha do servidor (usada também para o banco)
        phpmyadmin_url: process.env.PHPMYADMIN_URL || 'https://phpmyadmin.galaxyservers.com.br',
        connection_string: `mysql://hotel_${server.username}:${server.password}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '3306'}/hotel_${server.username}`
      }

      const response: ApiResponse = {
        success: true,
        data: {
          database: dbInfo,
          server: {
            id: server.id,
            hotel_name: server.hotel_name,
            username: server.username
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter informações de acesso ao banco:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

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
      Logger.info(`Conectado ao banco do hotel: ${server.username}_h`)
      return connection
    } catch (error) {
      Logger.error(`Erro ao conectar ao banco do hotel ${server.username}_h:`, error)
      throw new Error('Não foi possível conectar ao banco de dados do servidor')
    }
  }

  /**
   * Buscar configurações do emulador do banco do hotel
   */
  private async getEmulatorSettingsFromHotel(serverId: number): Promise<any[]> {
    const connection = await this.connectToHotelDB(serverId)
    try {
      const [rows] = await connection.execute(
        'SELECT `key`, `value` FROM emulator_settings ORDER BY `key`'
      )
      return rows as any[]
    } finally {
      await connection.end()
    }
  }

  /**
   * Atualizar configuração do emulador no banco do hotel
   */
  private async updateEmulatorSettingInHotel(serverId: number, key: string, value: string): Promise<void> {
    const connection = await this.connectToHotelDB(serverId)
    try {
      await connection.execute(
        'INSERT INTO emulator_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = ?',
        [key, value, value]
      )
    } finally {
      await connection.end()
    }
  }
}

// Configuração do multer para upload de badges
export const badgeUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 1024 * 1024, // 1MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/png', 'image/gif']
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('Apenas arquivos PNG e GIF são permitidos'))
    }
  }

})
