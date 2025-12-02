import { Request, Response } from 'express'
import { BadgeService, CreateBadgeRequest, UpdateBadgeRequest, AssignBadgeRequest } from '../services/BadgeService'
import { Logger } from '../utils/logger'
import { ApiResponse } from '../types'
import { config } from '../config'
import multer from 'multer'
import * as path from 'path'

export class BadgeController {
  private badgeService: BadgeService
  private upload: multer.Multer

  constructor() {
    this.badgeService = new BadgeService()

    // Configurar multer para upload de imagens
    const storage = multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, config.badges?.uploadPath || './uploads/badges')
      },
      filename: (req, file, cb) => {
        const uniqueName = `temp_${Date.now()}_${file.originalname}`
        cb(null, uniqueName)
      }
    })

    const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
      const allowedExtensions = config.badges?.allowedExtensions || ['gif']
      const ext = path.extname(file.originalname).toLowerCase().slice(1)

      if (allowedExtensions.includes(ext)) {
        cb(null, true)
      } else {
        cb(new Error(`Tipo de arquivo não permitido. Apenas GIF é aceito.`))
      }
    }

    this.upload = multer({
      storage,
      fileFilter,
      limits: {
        fileSize: config.badges?.maxFileSize || 1048576 // 1MB default
      }
    })
  }

  /**
   * Listar emblemas
   */
  async index(req: Request, res: Response): Promise<void> {
    try {
      const activeOnly = req.query.active_only === 'true'
      const badges = await this.badgeService.findAll(activeOnly)

      const response: ApiResponse = {
        success: true,
        data: badges
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar emblemas:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Buscar emblema por ID
   */
  async show(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const badgeId = parseInt(id)

      if (isNaN(badgeId)) {
        res.status(400).json({
          success: false,
          message: 'ID do emblema inválido'
        })
        return
      }

      const badge = await this.badgeService.findById(badgeId)

      if (!badge) {
        res.status(404).json({
          success: false,
          message: 'Emblema não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        data: badge
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar emblema:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Criar emblema
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { code, name, description } = req.body
      const currentUser = (req as any).user

      // Validações
      if (!name?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Nome é obrigatório',
          errors: { name: 'Nome é obrigatório' }
        })
        return
      }

      const request: CreateBadgeRequest = {
        code: code?.trim(), // Opcional, será gerado se não fornecido
        name: name.trim(),
        description: description?.trim()
      }

      const badge = await this.badgeService.create(request, currentUser?.id || 0)

      const response: ApiResponse = {
        success: true,
        message: 'Emblema criado com sucesso',
        data: badge
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar emblema:', error)

      if (error.message.includes('já existe')) {
        res.status(400).json({
          success: false,
          message: error.message,
          errors: { name: 'Nome já existe', code: 'Código já existe' }
        })
        return
      }

      if (error.message.includes('Código')) {
        res.status(400).json({
          success: false,
          message: error.message,
          errors: { code: 'Código inválido' }
        })
        return
      }

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Atualizar emblema
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const badgeId = parseInt(id)

      if (isNaN(badgeId)) {
        res.status(400).json({
          success: false,
          message: 'ID do emblema inválido'
        })
        return
      }

      const { code, name, description, is_active } = req.body

      const updateRequest: UpdateBadgeRequest = {}

      if (code !== undefined) updateRequest.code = code?.trim()
      if (name !== undefined) updateRequest.name = name?.trim()
      if (description !== undefined) updateRequest.description = description?.trim()
      if (is_active !== undefined) updateRequest.is_active = Boolean(is_active)

      const badge = await this.badgeService.update(badgeId, updateRequest)

      if (!badge) {
        res.status(404).json({
          success: false,
          message: 'Emblema não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Emblema atualizado com sucesso',
        data: badge
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao atualizar emblema:', error)

      if (error.message.includes('já existe') || error.message.includes('Código')) {
        res.status(400).json({
          success: false,
          message: error.message,
          errors: { code: 'Código inválido ou já existe' }
        })
        return
      }

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Deletar emblema
   */
  async destroy(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const badgeId = parseInt(id)

      if (isNaN(badgeId)) {
        res.status(400).json({
          success: false,
          message: 'ID do emblema inválido'
        })
        return
      }

      const success = await this.badgeService.delete(badgeId)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Emblema não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Emblema removido com sucesso'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao deletar emblema:', error)

      if (error.message === 'Não é possível deletar emblema que está atribuído a usuários') {
        res.status(400).json({
          success: false,
          message: error.message
        })
        return
      }

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Upload de imagem para emblema
   */
  async uploadImage(req: Request, res: Response): Promise<void> {
    try {
      const uploadSingle = this.upload.single('image')

      uploadSingle(req, res, async (error) => {
        if (error) {
          if (error instanceof multer.MulterError) {
            if (error.code === 'LIMIT_FILE_SIZE') {
              res.status(400).json({
                success: false,
                message: 'Arquivo muito grande. Tamanho máximo: 1MB'
              })
              return
            }
          }

          res.status(400).json({
            success: false,
            message: error.message || 'Erro no upload'
          })
          return
        }

        if (!req.file) {
          res.status(400).json({
            success: false,
            message: 'Nenhum arquivo enviado'
          })
          return
        }

        try {
          const { id } = req.params
          const badgeId = parseInt(id)

          if (isNaN(badgeId)) {
            res.status(400).json({
              success: false,
              message: 'ID do emblema inválido'
            })
            return
          }

          const imagePath = await this.badgeService.uploadBadgeImage(badgeId, req.file.path, req.file.originalname)

          const response: ApiResponse = {
            success: true,
            message: 'Imagem do emblema atualizada com sucesso',
            data: { image_path: imagePath }
          }

          res.json(response)
        } catch (uploadError: any) {
          Logger.error('Erro ao fazer upload de imagem do emblema:', uploadError)
          res.status(500).json({
            success: false,
            message: uploadError.message || 'Erro ao fazer upload da imagem'
          })
        }
      })
    } catch (error) {
      Logger.error('Erro no upload de imagem do emblema:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Atribuir emblema a usuário
   */
  async assignToUser(req: Request, res: Response): Promise<void> {
    try {
      const { user_id, badge_code, expires_at, is_permanent } = req.body
      const currentUser = (req as any).user

      // Validações
      if (!user_id) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário é obrigatório',
          errors: { user_id: 'ID do usuário é obrigatório' }
        })
        return
      }

      if (!badge_code?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Código do emblema é obrigatório',
          errors: { badge_code: 'Código do emblema é obrigatório' }
        })
        return
      }

      const userIdNum = parseInt(user_id)

      if (isNaN(userIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário deve ser um número',
          errors: { user_id: 'ID do usuário deve ser um número' }
        })
        return
      }

      const request: AssignBadgeRequest = {
        user_id: userIdNum,
        badge_code: badge_code.trim(),
        expires_at: expires_at ? new Date(expires_at) : undefined,
        is_permanent: is_permanent === true
      }

      const userBadge = await this.badgeService.assignBadgeToUser(request, currentUser?.id || 0)

      const response: ApiResponse = {
        success: true,
        message: 'Emblema atribuído ao usuário com sucesso',
        data: userBadge
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao atribuir emblema:', error)

      if (error.message.includes('não encontrado') || error.message.includes('já possui')) {
        res.status(400).json({
          success: false,
          message: error.message
        })
        return
      }

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Remover emblema de usuário
   */
  async removeFromUser(req: Request, res: Response): Promise<void> {
    try {
      const { userId, badgeCode } = req.params
      const currentUser = (req as any).user

      const userIdNum = parseInt(userId)

      if (isNaN(userIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário inválido'
        })
        return
      }

      if (!badgeCode?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Código do emblema é obrigatório'
        })
        return
      }

      const success = await this.badgeService.removeBadgeFromUser(userIdNum, badgeCode.trim(), currentUser?.id || 0)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Emblema não encontrado para este usuário'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Emblema removido do usuário com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao remover emblema do usuário:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar emblemas de um usuário
   */
  async getUserBadges(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params
      const userIdNum = parseInt(userId)
      const includeExpired = req.query.include_expired === 'true'

      if (isNaN(userIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário inválido'
        })
        return
      }

      const userBadges = await this.badgeService.findUserBadges(userIdNum, includeExpired)

      const response: ApiResponse = {
        success: true,
        data: userBadges
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar emblemas do usuário:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Limpar emblemas expirados
   */
  async cleanExpired(req: Request, res: Response): Promise<void> {
    try {
      const cleanedCount = await this.badgeService.cleanExpiredBadges()

      const response: ApiResponse = {
        success: true,
        message: `${cleanedCount} emblemas expirados removidos`,
        data: { cleaned_count: cleanedCount }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao limpar emblemas expirados:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Estatísticas dos emblemas
   */
  async stats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this.badgeService.getBadgeStats()

      const response: ApiResponse = {
        success: true,
        data: stats
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas dos emblemas:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Importar emblemas do emulador
   */
  async importFromEmulator(req: Request, res: Response): Promise<void> {
    try {
      const { serverId } = req.params
      const serverIdNum = parseInt(serverId)

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const importedCount = await this.badgeService.importBadgesFromEmulator(serverIdNum)

      const response: ApiResponse = {
        success: true,
        message: `${importedCount} emblemas importados do emulador`,
        data: { imported_count: importedCount }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao importar emblemas do emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
}
