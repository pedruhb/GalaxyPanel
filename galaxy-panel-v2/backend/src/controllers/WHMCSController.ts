import { Request, Response } from 'express'
import { UserService } from '@/services/UserService'
import { ResellerService } from '@/services/ResellerService'
import { ServerService } from '@/services/ServerService'
import { Logger } from '@/utils/Logger'
import jwt from 'jsonwebtoken'

interface WHMCSAccountData {
  username: string
  email: string
  firstname: string
  lastname: string
  companyname: string
  plan: string
  max_users: number
  service_id: number
  domain: string
}

export class WHMCSController {
  private userService: UserService
  private resellerService: ResellerService
  private serverService: ServerService

  constructor() {
    this.userService = new UserService()
    this.resellerService = new ResellerService()
    this.serverService = new ServerService()
  }

  // Middleware para autenticação da API WHMCS
  async authenticateAPI(req: Request, res: Response, next: Function) {
    try {
      const apiKey = req.headers['x-api-key'] as string
      const timestamp = req.headers['x-api-timestamp'] as string
      const signature = req.headers['x-api-signature'] as string

      if (!apiKey || !timestamp || !signature) {
        return res.status(401).json({
          success: false,
          message: 'Missing API authentication headers'
        })
      }

      // Verificar se a timestamp não é muito antiga (5 minutos de tolerância)
      const requestTime = parseInt(timestamp)
      const currentTime = Math.floor(Date.now() / 1000)
      const timeDiff = Math.abs(currentTime - requestTime)

      if (timeDiff > 300) { // 5 minutos
        return res.status(401).json({
          success: false,
          message: 'Request timestamp is too old'
        })
      }

      // Verificar assinatura HMAC
      const crypto = await import('crypto')
      const expectedSignature = crypto.default
        .createHmac('sha256', process.env.WHMCS_API_SECRET || '')
        .update(timestamp + req.method + req.path)
        .digest('hex')

      if (signature !== expectedSignature) {
        return res.status(401).json({
          success: false,
          message: 'Invalid API signature'
        })
      }

      // Verificar API key
      if (apiKey !== (process.env.WHMCS_API_KEY || '')) {
        return res.status(401).json({
          success: false,
          message: 'Invalid API key'
        })
      }

      next()
    } catch (error) {
      Logger.error('WHMCS API authentication error:', error)
      res.status(500).json({
        success: false,
        message: 'Authentication error'
      })
    }
  }

  async createAccount(req: Request, res: Response): Promise<void> {
    try {
      const accountData: WHMCSAccountData = req.body

      // Validar dados obrigatórios
      if (!accountData.username || !accountData.email || !accountData.plan) {
        res.status(400).json({
          success: false,
          message: 'Missing required fields: username, email, plan'
        })
        return
      }

      // Buscar plano de revendedor
      const plan = await this.resellerService.getPlanByName(accountData.plan)
      if (!plan) {
        res.status(400).json({
          success: false,
          message: `Reseller plan "${accountData.plan}" not found`
        })
        return
      }

      // Gerar senha aleatória
      const password = this.generateRandomPassword()

      // Criar conta de revendedor
      const resellerAccount = await this.resellerService.createAccount({
        username: accountData.username,
        email: accountData.email,
        password: password,
        plan_id: plan.id,
        created_by: 1, // Admin WHMCS
        metadata: {
          whmcs_service_id: accountData.service_id,
          domain: accountData.domain,
          firstname: accountData.firstname,
          lastname: accountData.lastname,
          companyname: accountData.companyname,
          max_users: accountData.max_users
        }
      })

      // Criar servidor automaticamente
      const server = await this.serverService.createServer({
        hotel_name: `${accountData.firstname}'s Hotel`,
        domain: accountData.domain,
        max_users: accountData.max_users,
        owner_id: resellerAccount.id,
        owner_type: 'reseller',
        database_host: process.env.DB_HOST || 'localhost',
        database_name: `habbo_${accountData.username}`,
        database_user: `habbo_${accountData.username}`,
        database_pass: this.generateRandomPassword(),
        emulator_config: {
          max_connections: accountData.max_users,
          game_port: 30000 + Math.floor(Math.random() * 1000),
          mus_port: 30001 + Math.floor(Math.random() * 1000),
        }
      })

      Logger.info(`WHMCS account created: ${accountData.username} (${resellerAccount.id})`)

      res.json({
        success: true,
        message: 'Account created successfully',
        data: {
          account_id: resellerAccount.id,
          server_id: server.id,
          hotel_name: server.hotel_name,
          domain: server.domain,
          login_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reseller/login`,
          hotel_url: `http://${server.domain}/client`,
          username: accountData.username,
          temp_password: password // Em produção, enviar por email
        }
      })

    } catch (error: any) {
      Logger.error('WHMCS create account error:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to create account'
      })
    }
  }

  async suspendAccount(req: Request, res: Response): Promise<void> {
    try {
      const { accountId } = req.params

      await this.resellerService.suspendAccount(parseInt(accountId))

      Logger.info(`WHMCS account suspended: ${accountId}`)

      res.json({
        success: true,
        message: 'Account suspended successfully'
      })

    } catch (error: any) {
      Logger.error('WHMCS suspend account error:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to suspend account'
      })
    }
  }

  async unsuspendAccount(req: Request, res: Response): Promise<void> {
    try {
      const { accountId } = req.params

      await this.resellerService.unsuspendAccount(parseInt(accountId))

      Logger.info(`WHMCS account unsuspended: ${accountId}`)

      res.json({
        success: true,
        message: 'Account unsuspended successfully'
      })

    } catch (error: any) {
      Logger.error('WHMCS unsuspend account error:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to unsuspend account'
      })
    }
  }

  async terminateAccount(req: Request, res: Response): Promise<void> {
    try {
      const { accountId } = req.params

      await this.resellerService.terminateAccount(parseInt(accountId))

      Logger.info(`WHMCS account terminated: ${accountId}`)

      res.json({
        success: true,
        message: 'Account terminated successfully'
      })

    } catch (error: any) {
      Logger.error('WHMCS terminate account error:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to terminate account'
      })
    }
  }

  async changePackage(req: Request, res: Response): Promise<void> {
    try {
      const { accountId } = req.params
      const { plan, max_users } = req.body

      if (!plan) {
        res.status(400).json({
          success: false,
          message: 'Plan name is required'
        })
        return
      }

      // Buscar novo plano
      const newPlan = await this.resellerService.getPlanByName(plan)
      if (!newPlan) {
        res.status(400).json({
          success: false,
          message: `Plan "${plan}" not found`
        })
        return
      }

      // Atualizar plano da conta
      await this.resellerService.changePlan(parseInt(accountId), newPlan.id)

      // Atualizar servidor se necessário
      if (max_users) {
        await this.serverService.updateServer(parseInt(accountId), {
          max_users: max_users
        })
      }

      Logger.info(`WHMCS account plan changed: ${accountId} -> ${plan}`)

      res.json({
        success: true,
        message: 'Package changed successfully'
      })

    } catch (error: any) {
      Logger.error('WHMCS change package error:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to change package'
      })
    }
  }

  async getAccountStatus(req: Request, res: Response): Promise<void> {
    try {
      const { accountId } = req.params

      const account = await this.resellerService.getAccountById(parseInt(accountId))
      if (!account) {
        res.status(404).json({
          success: false,
          message: 'Account not found'
        })
        return
      }

      // Buscar servidor associado
      const servers = await this.serverService.getServersByOwner(account.id, 'reseller')
      const server = servers[0] // Assume o primeiro servidor

      res.json({
        success: true,
        data: {
          account_id: account.id,
          username: account.username,
          email: account.email,
          status: account.is_active ? 'active' : 'suspended',
          plan: account.plan?.name,
          hotel_name: server?.hotel_name,
          domain: server?.domain,
          max_users: server?.max_users,
          created_at: account.created_at.toISOString(),
          servers_count: servers.length
        }
      })

    } catch (error: any) {
      Logger.error('WHMCS get account status error:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to get account status'
      })
    }
  }

  async getUsageStats(req: Request, res: Response): Promise<void> {
    try {
      const { accountId } = req.params

      // Buscar estatísticas de uso (simulado por enquanto)
      const stats = {
        disk_usage: 0, // MB
        disk_limit: 1000, // MB
        bandwidth_usage: 0, // GB
        bandwidth_limit: 50, // GB
        active_users: 0,
        total_users: 0
      }

      res.json({
        success: true,
        data: stats
      })

    } catch (error: any) {
      Logger.error('WHMCS get usage stats error:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to get usage stats'
      })
    }
  }

  async generateLoginToken(req: Request, res: Response): Promise<void> {
    try {
      const { accountId } = req.params

      // Gerar token JWT temporário para login
      const token = jwt.sign(
        {
          account_id: accountId,
          type: 'reseller_login',
          exp: Math.floor(Date.now() / 1000) + (15 * 60) // 15 minutos
        },
        process.env.JWT_SECRET || 'fallback_secret'
      )

      res.json({
        success: true,
        data: {
          token: token,
          expires_in: 900 // 15 minutos em segundos
        }
      })

    } catch (error: any) {
      Logger.error('WHMCS generate login token error:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to generate login token'
      })
    }
  }

  async generateAdminLoginToken(req: Request, res: Response): Promise<void> {
    try {
      // Gerar token JWT temporário para login de admin
      const token = jwt.sign(
        {
          type: 'admin_login',
          exp: Math.floor(Date.now() / 1000) + (15 * 60) // 15 minutos
        },
        process.env.JWT_SECRET || 'fallback_secret'
      )

      res.json({
        success: true,
        data: {
          token: token,
          expires_in: 900 // 15 minutos em segundos
        }
      })

    } catch (error: any) {
      Logger.error('WHMCS generate admin login token error:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to generate admin login token'
      })
    }
  }

  private generateRandomPassword(length: number = 12): string {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
    let password = ''

    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length))
    }

    return password
  }
}

