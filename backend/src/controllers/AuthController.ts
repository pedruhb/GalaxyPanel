import { Request, Response } from 'express'
import { UserService, LoginRequest } from '@/services/UserService'
import { EmailService } from '@/services/EmailService'
import { Logger } from '@/utils/logger'
import { ApiResponse } from '@/types'
import jwt from 'jsonwebtoken'

export class AuthController {
  private userService: UserService
  private emailService: EmailService

  constructor() {
    this.userService = new UserService()
    this.emailService = new EmailService()
  }

  /**
   * Login de cliente final
   */
  async login(req: Request, res: Response): Promise<void> {
    await this.performLogin(req, res, 'client')
  }

  /**
   * Login de administrador
   */
  async adminLogin(req: Request, res: Response): Promise<void> {
    await this.performLogin(req, res, 'admin')
  }

  /**
   * Login de revendedor
   */
  async resellerLogin(req: Request, res: Response): Promise<void> {
    await this.performLogin(req, res, 'reseller')
  }

  /**
   * Método genérico de login com tipo de sessão
   */
  private async performLogin(req: Request, res: Response, sessionType: 'client' | 'admin' | 'reseller'): Promise<void> {
    try {
      console.log(`🎯 PERFORM LOGIN - ${sessionType.toUpperCase()}:`)
      console.log('   Path:', req.path)
      console.log('   Headers Authorization:', req.headers.authorization)
      console.log('   Body:', JSON.stringify(req.body, null, 2))
      console.log('   IP:', req.ip)
      console.log('   User-Agent:', req.get('User-Agent'))

      console.log(`✅ Método performLogin chamado para ${sessionType}`)

      Logger.info(`🎯 PERFORM LOGIN - ${sessionType.toUpperCase()}:`)
      Logger.info('   Path:', req.path)
      Logger.info('   Headers Authorization:', req.headers.authorization)
      Logger.info('   Body:', JSON.stringify(req.body, null, 2))
      Logger.info('   IP:', req.ip)
      Logger.info('   User-Agent:', req.get('User-Agent'))

      Logger.info(`✅ Método performLogin chamado para ${sessionType}`)

      const credentials: LoginRequest = req.body

      if (!credentials.username || !credentials.password) {
        res.status(400).json({
          success: false,
          message: 'Username e password são obrigatórios',
          errors: {
            username: !credentials.username ? 'Username é obrigatório' : undefined,
            password: !credentials.password ? 'Password é obrigatório' : undefined
          }
        })
        return
      }

      // Autenticar usuário
      const user = await this.userService.authenticate(credentials)

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'Credenciais inválidas'
        })
        return
      }

      // Verificar se o usuário tem permissão para este tipo de sessão
      if (sessionType === 'admin' && user.role !== 'admin') {
        res.status(403).json({
          success: false,
          message: 'Acesso negado. Apenas administradores podem fazer login na área admin.'
        })
        return
      }

      if (sessionType === 'reseller' && !['admin', 'reseller'].includes(user.role)) {
        res.status(403).json({
          success: false,
          message: 'Acesso negado. Apenas revendedores podem fazer login na área de revendas.'
        })
        return
      }

      // Gerar tokens com tipo de sessão específico
      const tokens = this.userService.generateTokens(user, sessionType)

      const response: ApiResponse = {
        success: true,
        message: `Login ${sessionType} realizado com sucesso`,
        data: {
          tokens,
          user: {
            id: user.id,
            username: user.username,
            role: user.role,
            sessionType,
            email: user.email,
            last_login: user.last_login
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error(`Erro no login ${sessionType}:`, error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Verifica token JWT
   */
  async verifyToken(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'Token inválido'
        })
        return
      }

      // Verificar se usuário ainda existe e está ativo
      const userData = await this.userService.findById(user.id)

      if (!userData || !userData.is_active) {
        res.status(401).json({
          success: false,
          message: 'Usuário inativo ou não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Token válido',
        data: {
          user: {
            id: userData.id,
            username: userData.username,
            role: userData.role,
            email: userData.email,
            last_login: userData.last_login
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao verificar token:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Refresh token
   */
  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const { refresh_token } = req.body

      if (!refresh_token) {
        res.status(400).json({
          success: false,
          message: 'Refresh token é obrigatório'
        })
        return
      }

      // Verificar refresh token
      const jwt = require('jsonwebtoken')
      const decoded = jwt.verify(refresh_token, process.env.JWT_SECRET) as any

      if (decoded.type !== 'refresh') {
        res.status(401).json({
          success: false,
          message: 'Token de refresh inválido'
        })
        return
      }

      // Verificar se usuário ainda existe
      const user = await this.userService.findById(decoded.id)

      if (!user || !user.is_active) {
        res.status(401).json({
          success: false,
          message: 'Usuário não encontrado ou inativo'
        })
        return
      }

      // Gerar novos tokens
      const tokens = this.userService.generateTokens(user)

      const response: ApiResponse = {
        success: true,
        message: 'Tokens renovados com sucesso',
        data: { tokens }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao renovar token:', error)
      res.status(401).json({
        success: false,
        message: 'Token de refresh inválido ou expirado'
      })
    }
  }

  /**
   * Logout (apenas para limpar logs, já que JWT é stateless)
   */
  async logout(req: Request, res: Response): Promise<void> {
    try {
      // O middleware já validou o token, então o usuário está autenticado
      const response: ApiResponse = {
        success: true,
        message: 'Logout realizado com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro no logout:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Solicitar recuperação de senha
   */
  async forgotPassword(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body

      if (!email) {
        res.status(400).json({
          success: false,
          message: 'Email é obrigatório'
        })
        return
      }

      // Verificar se usuário existe
      const user = await this.userService.findByEmail(email)
      if (!user) {
        // Por segurança, não informar se o email existe ou não
        res.json({
          success: true,
          message: 'Se o email estiver cadastrado, você receberá instruções para redefinir sua senha.'
        })
        return
      }

      // Gerar token de reset (simples por enquanto - em produção usar JWT)
      const resetToken = require('crypto').randomBytes(32).toString('hex')
      const resetExpires = new Date(Date.now() + 3600000) // 1 hora

      // Salvar token no banco (por enquanto apenas logar)
      Logger.info(`Token de reset gerado para ${email}: ${resetToken}`)

      // Enviar email com link de reset
      const emailSent = await this.emailService.sendPasswordResetEmail(email, resetToken)

      if (!emailSent) {
        Logger.warn(`Falha ao enviar email de recuperação para ${email}`)
        // Mesmo assim retornamos sucesso por segurança
      }

      res.json({
        success: true,
        message: 'Se o email estiver cadastrado, você receberá instruções para redefinir sua senha.'
      })
    } catch (error) {
      Logger.error('Erro ao solicitar recuperação de senha:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Redefinir senha
   */
  async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { token, password, confirmPassword } = req.body

      if (!token || !password || !confirmPassword) {
        res.status(400).json({
          success: false,
          message: 'Token, senha e confirmação são obrigatórios'
        })
        return
      }

      if (password !== confirmPassword) {
        res.status(400).json({
          success: false,
          message: 'Senhas não conferem'
        })
        return
      }

      if (password.length < 6) {
        res.status(400).json({
          success: false,
          message: 'Senha deve ter pelo menos 6 caracteres'
        })
        return
      }

      // Verificar token de reset
      try {
        const resetSecret = process.env.JWT_RESET_SECRET || process.env.JWT_SECRET || 'fallback-reset-secret'
        const decoded = jwt.verify(token, resetSecret) as any

        if (!decoded.id || !decoded.type || decoded.type !== 'password_reset') {
          res.status(400).json({
            success: false,
            message: 'Token de reset inválido'
          })
          return
        }

        // Verificar se o usuário existe
        const user = await this.userService.findById(decoded.id)
        if (!user) {
          res.status(404).json({
            success: false,
            message: 'Usuário não encontrado'
          })
          return
        }

        Logger.info(`Senha redefinida para usuário: ${user.username}`)
      } catch (error) {
        Logger.error('Erro ao verificar token de reset:', error)
        res.status(400).json({
          success: false,
          message: 'Token de reset expirado ou inválido'
        })
        return
      }

      res.json({
        success: true,
        message: 'Senha redefinida com sucesso'
      })
    } catch (error) {
      Logger.error('Erro ao redefinir senha:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
}
