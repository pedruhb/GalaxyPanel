import { Request, Response } from 'express'
import { ModerationService, CreateBanRequest, CreateMuteRequest, CreateKickRequest } from '@/services/ModerationService'
import { Logger } from '@/utils/logger'
import { ApiResponse } from '@/types'

export class ModerationController {
  private moderationService: ModerationService

  constructor() {
    this.moderationService = new ModerationService()
  }

  /**
   * Listar bans
   */
  async getBans(req: Request, res: Response): Promise<void> {
    try {
      const activeOnly = req.query.active_only === 'true'
      const page = Math.max(1, parseInt(req.query.page as string) || 1)
      const limit = Math.min(100, Math.max(10, parseInt(req.query.limit as string) || 50))

      const result = await this.moderationService.getBans(activeOnly, page, limit)

      const response: ApiResponse = {
        success: true,
        data: result.bans,
        pagination: {
          page: result.page,
          limit,
          total: result.total,
          pages: result.pages,
          has_next: result.page < result.pages,
          has_prev: result.page > 1
        },
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar bans:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Criar ban
   */
  async createBan(req: Request, res: Response): Promise<void> {
    try {
      const { user_id, username, ip_address, machine_id, reason, ban_type, duration } = req.body

      // Validações
      if (!reason || typeof reason !== 'string' || reason.trim().length === 0) {
        res.status(400).json({
          success: false,
          message: 'Motivo do ban é obrigatório',
          errors: { reason: 'Motivo do ban é obrigatório' },
          timestamp: new Date().toISOString()
        })
        return
      }

      if (!['user', 'ip', 'machine'].includes(ban_type)) {
        res.status(400).json({
          success: false,
          message: 'Tipo de ban deve ser: user, ip ou machine',
          errors: { ban_type: 'Tipo de ban inválido' },
          timestamp: new Date().toISOString()
        })
        return
      }

      const currentUser = (req as any).user
      if (!currentUser?.id || !currentUser?.username) {
        res.status(401).json({
          success: false,
          message: 'Usuário não autenticado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const request: CreateBanRequest = {
        user_id,
        username,
        ip_address,
        machine_id,
        reason: reason.trim(),
        ban_type,
        duration: duration ? parseInt(duration) : undefined
      }

      const ban = await this.moderationService.createBan(request, currentUser.id, currentUser.username)

      const response: ApiResponse = {
        success: true,
        message: 'Ban criado com sucesso',
        data: ban,
        timestamp: new Date().toISOString()
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar ban:', error)

      if (error.message.includes('obrigatório')) {
        res.status(400).json({
          success: false,
          message: error.message,
          timestamp: new Date().toISOString()
        })
        return
      }

      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Revogar ban
   */
  async revokeBan(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params

      if (!id || isNaN(parseInt(id))) {
        res.status(400).json({
          success: false,
          message: 'ID do ban é obrigatório e deve ser numérico',
          timestamp: new Date().toISOString()
        })
        return
      }

      const currentUser = (req as any).user
      if (!currentUser?.id) {
        res.status(401).json({
          success: false,
          message: 'Usuário não autenticado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const success = await this.moderationService.revokeBan(parseInt(id), currentUser.id)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Ban não encontrado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Ban revogado com sucesso',
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao revogar ban:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Verificar ban
   */
  async checkBan(req: Request, res: Response): Promise<void> {
    try {
      const { username, ip_address, machine_id } = req.query

      const ban = await this.moderationService.checkBan(
        username as string,
        ip_address as string,
        machine_id as string
      )

      const response: ApiResponse = {
        success: true,
        data: {
          banned: !!ban,
          ban: ban || null
        },
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao verificar ban:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Listar mutes
   */
  async getMutes(req: Request, res: Response): Promise<void> {
    try {
      const activeOnly = req.query.active_only === 'true'
      const page = Math.max(1, parseInt(req.query.page as string) || 1)
      const limit = Math.min(100, Math.max(10, parseInt(req.query.limit as string) || 50))

      const result = await this.moderationService.getMutes(activeOnly, page, limit)

      const response: ApiResponse = {
        success: true,
        data: result.mutes,
        pagination: {
          page: result.page,
          limit,
          total: result.total,
          pages: result.pages,
          has_next: result.page < result.pages,
          has_prev: result.page > 1
        },
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar mutes:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Criar mute
   */
  async createMute(req: Request, res: Response): Promise<void> {
    try {
      const { user_id, username, reason, duration } = req.body

      // Validações
      if (!user_id || !username || typeof username !== 'string' || username.trim().length === 0) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário e nome são obrigatórios',
          errors: { user_id: 'ID do usuário é obrigatório', username: 'Nome do usuário é obrigatório' },
          timestamp: new Date().toISOString()
        })
        return
      }

      if (!reason || typeof reason !== 'string' || reason.trim().length === 0) {
        res.status(400).json({
          success: false,
          message: 'Motivo do mute é obrigatório',
          errors: { reason: 'Motivo do mute é obrigatório' },
          timestamp: new Date().toISOString()
        })
        return
      }

      const currentUser = (req as any).user
      if (!currentUser?.id || !currentUser?.username) {
        res.status(401).json({
          success: false,
          message: 'Usuário não autenticado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const request: CreateMuteRequest = {
        user_id: parseInt(user_id),
        username: username.trim(),
        reason: reason.trim(),
        duration: duration ? parseInt(duration) : undefined
      }

      const mute = await this.moderationService.createMute(request, currentUser.id, currentUser.username)

      const response: ApiResponse = {
        success: true,
        message: 'Mute criado com sucesso',
        data: mute,
        timestamp: new Date().toISOString()
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar mute:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Revogar mute
   */
  async revokeMute(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params

      if (!id || isNaN(parseInt(id))) {
        res.status(400).json({
          success: false,
          message: 'ID do mute é obrigatório e deve ser numérico',
          timestamp: new Date().toISOString()
        })
        return
      }

      const currentUser = (req as any).user
      if (!currentUser?.id) {
        res.status(401).json({
          success: false,
          message: 'Usuário não autenticado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const success = await this.moderationService.revokeMute(parseInt(id), currentUser.id)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Mute não encontrado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Mute revogado com sucesso',
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao revogar mute:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Verificar mute
   */
  async checkMute(req: Request, res: Response): Promise<void> {
    try {
      const { user_id } = req.params

      if (!user_id || isNaN(parseInt(user_id))) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário é obrigatório e deve ser numérico',
          timestamp: new Date().toISOString()
        })
        return
      }

      const mute = await this.moderationService.checkMute(parseInt(user_id))

      const response: ApiResponse = {
        success: true,
        data: {
          muted: !!mute,
          mute: mute || null
        },
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao verificar mute:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Criar kick
   */
  async createKick(req: Request, res: Response): Promise<void> {
    try {
      const { user_id, username, reason } = req.body

      // Validações
      if (!user_id || !username || typeof username !== 'string' || username.trim().length === 0) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário e nome são obrigatórios',
          errors: { user_id: 'ID do usuário é obrigatório', username: 'Nome do usuário é obrigatório' },
          timestamp: new Date().toISOString()
        })
        return
      }

      if (!reason || typeof reason !== 'string' || reason.trim().length === 0) {
        res.status(400).json({
          success: false,
          message: 'Motivo do kick é obrigatório',
          errors: { reason: 'Motivo do kick é obrigatório' },
          timestamp: new Date().toISOString()
        })
        return
      }

      const currentUser = (req as any).user
      if (!currentUser?.id || !currentUser?.username) {
        res.status(401).json({
          success: false,
          message: 'Usuário não autenticado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const request: CreateKickRequest = {
        user_id: parseInt(user_id),
        username: username.trim(),
        reason: reason.trim()
      }

      const kick = await this.moderationService.createKick(request, currentUser.id, currentUser.username)

      const response: ApiResponse = {
        success: true,
        message: 'Kick aplicado com sucesso',
        data: kick,
        timestamp: new Date().toISOString()
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar kick:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Listar kicks
   */
  async getKicks(req: Request, res: Response): Promise<void> {
    try {
      const page = Math.max(1, parseInt(req.query.page as string) || 1)
      const limit = Math.min(100, Math.max(10, parseInt(req.query.limit as string) || 50))

      const result = await this.moderationService.getKicks(page, limit)

      const response: ApiResponse = {
        success: true,
        data: result.kicks,
        pagination: {
          page: result.page,
          limit,
          total: result.total,
          pages: result.pages,
          has_next: result.page < result.pages,
          has_prev: result.page > 1
        },
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar kicks:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Estatísticas de moderação
   */
  async getStats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this.moderationService.getModerationStats()

      const response: ApiResponse = {
        success: true,
        data: stats,
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas de moderação:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Limpar ações expiradas
   */
  async cleanExpired(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.moderationService.cleanExpiredActions()

      const response: ApiResponse = {
        success: true,
        message: `${result.expired_bans} bans e ${result.expired_mutes} mutes expirados foram desativados`,
        data: result,
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao limpar ações expiradas:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }
}
