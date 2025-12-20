import { Request, Response } from 'express'
import { ServerService } from '@/services/ServerService'
import { ResellerService } from '@/services/ResellerService'
import { UserService } from '@/services/UserService'
import { AuditService } from '@/services/AuditService'
import { LogService } from '@/services/LogService'
import { HestiaCPService } from '@/services/HestiaCPService'
import { Logger } from '@/utils/logger'
import { ApiResponse, CreateServerRequest, UpdateServerRequest, AuthRequest } from '@/types'

export class ServerController {
  private serverService: ServerService
  private resellerService: ResellerService
  private userService: UserService
  private auditService: AuditService
  private logService: LogService
  private hestiaCPService: HestiaCPService

  constructor() {
    this.serverService = new ServerService()
    this.resellerService = new ResellerService()
    this.userService = new UserService()
    this.auditService = new AuditService()
    this.logService = new LogService()
    this.hestiaCPService = new HestiaCPService()
  }

  /**
   * Lista todos os servidores
   */
  async index(req: Request, res: Response): Promise<void> {
    try {
      const servers = await this.serverService.findAll()

      // Enriquecer dados com informações do dono
      const enrichedServers = await Promise.all(
        servers.map(async (server) => {
          let ownerInfo = null

          if (server.reseller_id) {
            // Buscar informações do revendedor
            const reseller = await this.resellerService.getAccountById(server.reseller_id)
            if (reseller) {
              const user = await this.userService.findById(reseller.user_id)
              ownerInfo = {
                type: 'reseller',
                id: reseller.user_id,
                name: user?.username || 'Revendedor',
                account_id: reseller.id
              }
            }
          } else {
            // É um servidor admin
            ownerInfo = {
              type: 'admin',
              id: 1, // Admin principal
              name: 'Administrador',
              account_id: null
            }
          }

          return {
            ...server,
            owner: ownerInfo
          }
        })
      )

      const response: ApiResponse = {
        success: true,
        data: enrichedServers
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
   * Busca servidor por ID
   */
  async show(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const server = await this.serverService.findById(serverId)

      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        data: server
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar servidor:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Cria um novo servidor
   */
  async store(req: Request, res: Response): Promise<void> {
    try {
      const rawData = req.body
      const currentUser = (req as any).user

      // Mapear campos (apenas inglês)
      Logger.info('📥 Dados recebidos:', JSON.stringify(rawData))

      const data: CreateServerRequest = {
        hotel_name: rawData.hotel_name,
        username: rawData.username,
        password: rawData.password,
        client_email: rawData.client_email,
        hotel_url: rawData.hotel_url,
        plan_id: rawData.plan_id ? parseInt(String(rawData.plan_id)) : 0,
        reseller_id: rawData.reseller_id ? parseInt(String(rawData.reseller_id)) : undefined,
        dono_tipo: rawData.owner_type || (currentUser?.role === 'reseller' ? 'reseller' : 'admin'),
        cms_id: rawData.cms_id
      }

      Logger.info('📤 Dados mapeados:', JSON.stringify(data))

      // Validações básicas (verificar se campos existem e não estão vazios)
      const errors: Record<string, string | undefined> = {}

      if (!data.hotel_name || !String(data.hotel_name).trim()) {
        errors.hotel_name = 'Nome do hotel é obrigatório'
      }
      if (!data.username || !String(data.username).trim()) {
        errors.username = 'Usuário é obrigatório'
      }
      if (!data.client_email || !String(data.client_email).trim()) {
        errors.client_email = 'Email é obrigatório'
      }
      if (!data.hotel_url || !String(data.hotel_url).trim()) {
        errors.hotel_url = 'URL do hotel é obrigatória'
      }
      if (!data.password || !String(data.password).trim()) {
        errors.password = 'Senha é obrigatória'
      }
      if (!data.plan_id || data.plan_id <= 0) {
        errors.plan_id = 'Plano é obrigatório'
      }

      if (Object.keys(errors).length > 0) {
        res.status(400).json({
          success: false,
          message: 'Campos obrigatórios não preenchidos',
          errors
        })
        return
      }

      // Ajustar reseller_id baseado no dono_tipo e usuário atual
      if (currentUser?.role === 'reseller') {
        // Se o usuário atual é revendedor, usar o ID do revendedor dele
        const resellerAccount = await this.resellerService.getAccountByUsername(currentUser.username)
        if (resellerAccount) {
          data.reseller_id = resellerAccount.id
          data.dono_tipo = 'reseller'
        }
      } else if (data.dono_tipo === 'reseller') {
        // Se admin está criando para um revendedor, validar reseller_id
        if (!data.reseller_id) {
          res.status(400).json({
            success: false,
            message: 'Revendedor é obrigatório quando o tipo de proprietário é Revendedor',
            errors: {
              reseller_id: 'Selecione um revendedor'
            }
          })
          return
        }
      } else {
        // Se é admin, definir reseller_id como NULL
        data.reseller_id = null
        data.dono_tipo = 'admin'
      }

      // Validar formato do email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(data.client_email)) {
        res.status(400).json({
          success: false,
          message: 'Email inválido',
          errors: { client_email: 'Formato de email inválido' }
        })
        return
      }

      // Formatar username se fornecido (será formatado também no ServerService, mas validamos aqui primeiro)
      // Username é opcional - será gerado do domínio se não fornecido
      if (data.username && data.username.trim() !== '') {
        // Formatar username: converter para minúsculo e remover caracteres especiais
        const formattedUsername = data.username.toLowerCase().replace(/[^a-z0-9]/g, '')

        if (formattedUsername !== data.username) {
          // Se foi formatado, usar o formatado (mas não bloquear, apenas aplicar)
          data.username = formattedUsername
        }

        // Validar que após formatação ainda tem conteúdo
        if (!data.username || data.username.length === 0) {
          res.status(400).json({
            success: false,
            message: 'Usuário inválido',
            errors: { username: 'Username deve conter pelo menos uma letra ou número' }
          })
          return
        }

        // Verificar se usuário já existe (com username formatado)
        const existingServerByUser = await this.serverService.findByUsername(data.username)
        if (existingServerByUser) {
          res.status(409).json({
            success: false,
            message: 'Usuário já existe',
            errors: { username: 'Este usuário já está em uso' }
          })
          return
        }
      }

      // Normalizar domínio para verificação
      const cleanDomain = data.hotel_url.trim().replace(/^https?:\/\//i, '').split('/')[0]

      // Verificar se domínio já existe
      const existingServerByDomain = await this.serverService.findByDomain(cleanDomain)
      if (existingServerByDomain) {
        res.status(409).json({
          success: false,
          message: 'Domínio já está em uso',
          errors: { hotel_url: `O domínio ${cleanDomain} já está cadastrado para outro servidor` }
        })
        return
      }

      // Verificar se é um revendedor e validar limites
      if (currentUser?.role === 'reseller') {
        const resellerAccount = await this.resellerService.getAccountByUsername(currentUser.username)

        if (!resellerAccount) {
          res.status(403).json({
            success: false,
            message: 'Conta de revendedor não encontrada'
          })
          return
        }

        if (!resellerAccount.is_active) {
          res.status(403).json({
            success: false,
            message: 'Conta de revendedor está inativa'
          })
          return
        }

        // Verificar limites
        const limits = await this.resellerService.checkLimits(resellerAccount.id, 'hotel')

        if (!limits.can_create_hotel) {
          res.status(403).json({
            success: false,
            message: 'Limite de criação de hotéis atingido ou conta sem espaço suficiente',
            data: {
              limits,
              plan: resellerAccount.plan
            }
          })
          return
        }

        // Definir o email do cliente como o email do revendedor para rastreamento
        data.client_email = resellerAccount.email

        Logger.info(`Revendedor ${currentUser.username} criando hotel: ${data.hotel_name}`)
      }

      let server
      try {
        server = await this.serverService.create(data)
      } catch (error: any) {
        // Se for timeout, o ServerService já fez o cleanup
        if (error?.message?.includes('timeout') ||
            error?.message?.includes('Timeout') ||
            error?.statusCode === 408) {
          Logger.error('⏱️ Timeout durante criação do servidor - cleanup já foi executado')
          res.status(408).json({
            success: false,
            message: 'Timeout durante criação do servidor. O processo demorou mais de 5 minutos e foi cancelado. Todos os recursos foram revertidos.',
            error: 'REQUEST_TIMEOUT'
          })
          return
        }
        // Re-lançar outros erros
        throw error
      }

      // Integrar com HestiaCP se habilitado
      if (process.env.HESTIA_ENABLED === 'true') {
        try {
          Logger.info(`Integrando servidor com HestiaCP: ${data.username}`)

          // Normalizar domínio (remover http/https)
          const cleanDomain = data.hotel_url.trim().replace(/^https?:\/\//i, '').split('/')[0]

          // Criar conta no HestiaCP
          await this.hestiaCPService.createAccount({
            username: data.username,
            domain: cleanDomain,
            email: data.client_email,
            package: 'habbo_basic', // Pode ser configurado por plano
            password: data.password
          })

          // Criar banco de dados no HestiaCP
          await this.hestiaCPService.createDatabase({
            username: data.username,
            password: data.password
          })

          // Criar conta FTP
          /* await this.hestiaCPService.createFTPAccount(
            data.usuario,
            data.senha,
            data.hotel_url.replace(/^https?:\/\//, '')
          ) */

          // Criar SSL se disponível
          try {
            await this.hestiaCPService.createSSL(
              data.username,
              data.hotel_url.replace(/^https?:\/\//, '')
            )
          } catch (sslError) {
            Logger.warn('SSL não pôde ser criado:', sslError)
          }

          Logger.info(`Servidor integrado com HestiaCP: ${data.username}`)
        } catch (hestiaError) {
          Logger.error('Erro na integração com HestiaCP:', hestiaError)
          // Não falhar a criação do servidor por causa do HestiaCP
        }
      }

      // Se foi criado por um revendedor, atualizar o uso
      if (currentUser?.role === 'reseller') {
        try {
          const resellerAccount = await this.resellerService.getAccountByUsername(currentUser.username)
          if (resellerAccount) {
            // Estimar uso de disco (pode ser ajustado baseado no plano do servidor)
            const estimatedDiskUsage = 100 // MB - pode ser calculado baseado no plano
            await this.resellerService.updateUsage(resellerAccount.id, 'disk_space', estimatedDiskUsage)
          }
        } catch (error) {
          Logger.warn('Erro ao atualizar uso do revendedor:', error)
          // Não falhar a criação por causa disso
        }
      }

      // Registrar log de auditoria
      await this.logService.logAdminAction(
        currentUser.id,
        'SERVER_CREATED',
        `Servidor "${data.hotel_name}" criado para usuário "${data.username}"`,
        server.id
      )

      const response: ApiResponse = {
        success: true,
        message: 'Servidor criado com sucesso',
        data: server
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar servidor:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Troca o domínio de um servidor
   */
  async changeDomain(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const { new_domain } = req.body

      if (!new_domain || typeof new_domain !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Novo domínio é obrigatório'
        })
        return
      }

      // Validar formato do domínio
      const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}$/
      const cleanDomain = new_domain.replace(/^https?:\/\//, '')

      if (!domainRegex.test(cleanDomain)) {
        res.status(400).json({
          success: false,
          message: 'Formato de domínio inválido'
        })
        return
      }

      const server = await this.serverService.changeDomain(serverId, cleanDomain, req.user!.id)

      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Registrar log de auditoria
      await this.logService.logAdminAction(
        req.user!.id,
        'SERVER_DOMAIN_CHANGED',
        `Domínio do servidor "${server.hotel_name}" alterado para "${cleanDomain}"`,
        server.id
      )

      const response: ApiResponse = {
        success: true,
        message: 'Domínio alterado com sucesso',
        data: server
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao trocar domínio:', error)

      const statusCode = error.message?.includes('já está sendo usado') ? 409 : 500
      res.status(statusCode).json({
        success: false,
        message: error.message || 'Erro ao trocar domínio'
      })
    }
  }

  /**
   * Atualiza servidor
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const data: UpdateServerRequest = req.body
      const server = await this.serverService.update(serverId, data)

      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Registrar log de auditoria
      await this.logService.logAdminAction(
        (req as any).user.id,
        'SERVER_UPDATED',
        `Servidor "${server.hotel_name}" foi atualizado`,
        server.id
      )

      const response: ApiResponse = {
        success: true,
        message: 'Servidor atualizado com sucesso',
        data: server
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao atualizar servidor:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Remove servidor
   */
  async destroy(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      // Buscar servidor antes de deletar para log
      const serverToDelete = await this.serverService.findById(serverId)

      const deleted = await this.serverService.delete(serverId)

      if (!deleted) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Registrar log de auditoria
      if (serverToDelete) {
        await this.logService.logAdminAction(
          (req as any).user.id,
          'SERVER_DELETED',
          `Servidor "${serverToDelete.hotel_name}" foi removido`,
          serverId
        )
      }

      const response: ApiResponse = {
        success: true,
        message: 'Servidor removido com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao remover servidor:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Suspende servidor
   */
  async suspend(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      // Buscar servidor antes de suspender para log
      const serverToSuspend = await this.serverService.findById(serverId)

      const success = await this.serverService.suspend(serverId)

      if (!success) {
        res.status(500).json({
          success: false,
          message: 'Falha ao suspender servidor'
        })
        return
      }

      // Registrar log de auditoria
      if (serverToSuspend) {
        await this.logService.logAdminAction(
          (req as any).user.id,
          'SERVER_SUSPENDED',
          `Servidor "${serverToSuspend.hotel_name}" foi suspenso`,
          serverId
        )
      }

      const response: ApiResponse = {
        success: true,
        message: 'Servidor suspenso com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao suspender servidor:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Reativa servidor
   */
  async unsuspend(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      // Buscar servidor antes de reativar para log
      const serverToUnsuspend = await this.serverService.findById(serverId)

      const success = await this.serverService.unsuspend(serverId)

      if (!success) {
        res.status(500).json({
          success: false,
          message: 'Falha ao reativar servidor'
        })
        return
      }

      // Registrar log de auditoria
      if (serverToUnsuspend) {
        await this.logService.logAdminAction(
          (req as any).user.id,
          'SERVER_UNSUSPENDED',
          `Servidor "${serverToUnsuspend.hotel_name}" foi reativado`,
          serverId
        )
      }

      const response: ApiResponse = {
        success: true,
        message: 'Servidor reativado com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao reativar servidor:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Reinicia servidor
   */
  async restart(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const serverId = parseInt(id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      // Buscar servidor antes de reiniciar para log
      const serverToRestart = await this.serverService.findById(serverId)

      const success = await this.serverService.restart(serverId)

      if (!success) {
        res.status(500).json({
          success: false,
          message: 'Falha ao reiniciar servidor'
        })
        return
      }

      // Registrar log de auditoria
      if (serverToRestart) {
        await this.logService.logAdminAction(
          (req as any).user.id,
          'SERVER_RESTARTED',
          `Servidor "${serverToRestart.hotel_name}" foi reiniciado`,
          serverId
        )
      }

      const response: ApiResponse = {
        success: true,
        message: 'Servidor reiniciado com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao reiniciar servidor:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obtém estatísticas dos servidores
   */
  async statistics(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this.serverService.getStatistics()

      const response: ApiResponse = {
        success: true,
        data: stats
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

  /**
   * Lista servidores por plano
   */
  async byPlan(req: Request, res: Response): Promise<void> {
    try {
      const { planId } = req.params
      const planIdNum = parseInt(planId)

      if (isNaN(planIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do plano inválido'
        })
        return
      }

      const servers = await this.serverService.findByPlan(planIdNum)

      const response: ApiResponse = {
        success: true,
        data: servers
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar servidores por plano:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Lista servidores ativos/inativos
   */
  async byStatus(req: Request, res: Response): Promise<void> {
    try {
      const { status } = req.params
      const suspended = status === 'suspended'

      const servers = await this.serverService.findByStatus(suspended)

      const response: ApiResponse = {
        success: true,
        data: servers
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar servidores por status:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Iniciar personificação (login como usuário do servidor)
   */
  async impersonateUser(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { server_id } = req.params
      const serverId = parseInt(server_id)

      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      // Buscar servidor
      const server = await this.serverService.findById(serverId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Verificar permissões
      if (req.user?.role === 'user') {
        res.status(403).json({
          success: false,
          message: 'Usuários normais não podem personificar outros usuários'
        })
        return
      }

      if (req.user?.role === 'reseller' && server.reseller_id !== req.user.resellerId) {
        res.status(403).json({
          success: false,
          message: 'Você não tem permissão para personificar usuários deste servidor'
        })
        return
      }

      // Buscar usuário do servidor
      const serverUser = await this.userService.findByEmail(server.client_email)
      if (!serverUser) {
        res.status(404).json({
          success: false,
          message: 'Usuário do servidor não encontrado'
        })
        return
      }

      // Iniciar personificação
      const session = await this.auditService.startImpersonation(
        req.user!.id,
        req.user!.role === 'admin' ? 'admin' : 'reseller',
        serverUser.id,
        'user',
        req.ip,
        req.get('User-Agent') || ''
      )

      const response: ApiResponse = {
        success: true,
        message: 'Personificação iniciada com sucesso',
        data: {
          session,
          impersonation_token: session.session_token,
          target_user: {
            id: serverUser.id,
            username: serverUser.username,
            email: serverUser.email,
            server: {
              id: server.id,
              hotel_name: server.hotel_name,
              hotel_url: server.hotel_url
            }
          }
        }
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao iniciar personificação:', error)
      res.status(error.status || 500).json({
        success: false,
        message: error.message || 'Erro ao iniciar personificação'
      })
    }
  }

  private generateRandomPassword(length: number = 16): string {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
    let password = ''

    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length))
    }

    return password
  }

  /**
   * Criar servidor
   */
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const serverData: CreateServerRequest = req.body
      const currentUser = req.user!

      const server = await this.serverService.create(serverData, currentUser.id)

      res.json({
        success: true,
        data: server,
        message: 'Servidor criado com sucesso'
      })
    } catch (error: any) {
      Logger.error('Erro ao criar servidor:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Atualizar status do servidor
   */
  async updateStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const { status } = req.body
      const currentUser = req.user!

      const serverId = parseInt(id)
      if (isNaN(serverId)) {
        res.status(400).json({
          success: false,
          message: 'ID inválido'
        })
        return
      }

      // Implementar lógica de atualização de status
      const success = status === 'active' ?
        await this.serverService.unsuspend(serverId) :
        await this.serverService.suspendServer(serverId, currentUser.id || 0)

      if (success) {
        res.json({
          success: true,
          message: `Servidor ${status === 'active' ? 'ativado' : 'suspenso'} com sucesso`
        })
      } else {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
      }
    } catch (error: any) {
      Logger.error('Erro ao atualizar status do servidor:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Verificar limites do revendedor
   */
  async checkLimits(req: AuthRequest, res: Response): Promise<void> {
    try {
      const currentUser = req.user!

      if (currentUser.role !== 'reseller') {
        res.status(403).json({
          success: false,
          message: 'Apenas revendedores podem verificar limites'
        })
        return
      }

      const limits = await this.resellerService.checkLimits(currentUser.id, 'hotel')

      res.json({
        success: true,
        data: limits
      })
    } catch (error: any) {
      Logger.error('Erro ao verificar limites:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }
}
