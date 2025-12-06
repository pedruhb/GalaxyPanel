import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '@/config'
import { Logger } from '@/utils/logger'
import { UserService } from '@/services/UserService'

export interface AuthRequest extends Request {
  user?: {
    id: number
    username: string
    role: string
    sessionType: 'client' | 'admin' | 'reseller'
    permissions?: Record<string, boolean>
  }
}

const userService = new UserService()

/**
 * Middleware de autenticação JWT
 */
export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  console.log('🔐 AUTH MIDDLEWARE - Path:', req.path, 'Method:', req.method)

  const authHeader = req.headers.authorization
  const token = authHeader && authHeader.split(' ')[1] // Bearer TOKEN

  console.log('🔐 AUTH MIDDLEWARE - Token present:', !!token)

  if (!token) {
    console.log('❌ AUTH FAILED - No token provided')
    res.status(401).json({
      success: false,
      message: 'Token de autenticação não fornecido'
    })
    return
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as any

    // Verificar se é um access token
    if (decoded.type !== 'access') {
      res.status(403).json({
        success: false,
        message: 'Tipo de token inválido'
      })
      return
    }

    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
      sessionType: decoded.sessionType || 'client'
    }

    next()
  } catch (error) {
    Logger.error('Erro na verificação do token:', error)
    res.status(403).json({
      success: false,
      message: 'Token inválido ou expirado'
    })
  }
}

/**
 * Middleware para carregar permissões do usuário
 */
export const loadPermissions = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  if (!req.user) {
    next()
    return
  }

  try {
    const permissions = await userService.getUserPermissions(req.user.id)
    req.user.permissions = permissions
    next()
  } catch (error) {
    Logger.error('Erro ao carregar permissões:', error)
    res.status(500).json({
      success: false,
      message: 'Erro ao carregar permissões'
    })
  }
}

/**
 * Middleware para verificar tipo de sessão específica
 */
export const requireSessionType = (sessionType: 'client' | 'admin' | 'reseller') => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      })
      return
    }

    if (req.user.sessionType !== sessionType) {
      res.status(403).json({
        success: false,
        message: `Acesso negado. Esta rota requer sessão do tipo: ${sessionType}`
      })
      return
    }

    next()
  }
}

/**
 * Middleware para sessões de cliente final
 */
export const requireClientSession = requireSessionType('client')

/**
 * Middleware para sessões de administrador
 */
export const requireAdminSession = (req: AuthRequest, res: Response, next: NextFunction): void => {
  console.log('👑 ADMIN SESSION CHECK - User:', req.user?.username, 'SessionType:', req.user?.sessionType)

  if (req.user?.sessionType !== 'admin') {
    console.log('❌ ADMIN SESSION FAILED - Session type:', req.user?.sessionType)
    res.status(403).json({
      success: false,
      message: 'Acesso negado. Esta rota requer sessão de administrador'
    })
    return
  }

  console.log('✅ ADMIN SESSION PASSED')
  next()
}

/**
 * Middleware para sessões de revendedor
 */
export const requireResellerSession = requireSessionType('reseller')

/**
 * Middleware para verificar permissões específicas
 */
export const requirePermission = (permission: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      })
      return
    }

    // Admin tem todas as permissões
    if (req.user.role === 'admin') {
      next()
      return
    }

    // Verificar permissão específica
    if (!req.user.permissions || req.user.permissions[permission] !== true) {
      res.status(403).json({
        success: false,
        message: `Acesso negado. Permissão '${permission}' requerida.`
      })
      return
    }

    next()
  }
}

/**
 * Middleware para usuários admin
 */
export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuário não autenticado'
    })
    return
  }

  if (req.user.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'Acesso negado. Privilégios de administrador requeridos.'
    })
    return
  }

  next()
}

/**
 * Middleware para verificar múltiplas permissões (OR)
 */
export const requireAnyPermission = (...permissions: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      })
      return
    }

    // Admin tem todas as permissões
    if (req.user.role === 'admin') {
      next()
      return
    }

    // Verificar se tem pelo menos uma das permissões
    const hasPermission = permissions.some(permission =>
      req.user!.permissions && req.user!.permissions[permission] === true
    )

    if (!hasPermission) {
      res.status(403).json({
        success: false,
        message: `Acesso negado. Uma das seguintes permissões é requerida: ${permissions.join(', ')}`
      })
      return
    }

    next()
  }
}

/**
 * Middleware para verificar se usuário está ativo
 */
export const requireActiveUser = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  if (!req.user) {
    next()
    return
  }

  try {
    const user = await userService.findById(req.user.id)

    if (!user || !user.is_active) {
      res.status(403).json({
        success: false,
        message: 'Conta desativada. Entre em contato com o administrador.'
      })
      return
    }

    next()
  } catch (error) {
    Logger.error('Erro ao verificar status do usuário:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
}