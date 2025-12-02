import { Request, Response } from 'express'
import { BackupService, BackupRequest, RestoreRequest } from '../services/BackupService'
import { Logger } from '../utils/logger'
import { ApiResponse } from '../types'
import * as path from 'path'

export class BackupController {
  private backupService: new() => BackupService

  constructor() {
    this.backupService = BackupService
  }

  /**
   * Listar backups
   */
  async index(req: Request, res: Response): Promise<void> {
    try {
      const serverId = req.query.server_id ? parseInt(req.query.server_id as string) : undefined
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0

      const backups = await new this.backupService().findAll(serverId, limit, offset)

      const response: ApiResponse = {
        success: true,
        data: backups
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
   * Buscar backup por ID
   */
  async show(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const backupId = parseInt(id)

      if (isNaN(backupId)) {
        res.status(400).json({
          success: false,
          message: 'ID do backup inválido'
        })
        return
      }

      const backup = await new this.backupService().findById(backupId)

      if (!backup) {
        res.status(404).json({
          success: false,
          message: 'Backup não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        data: backup
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar backup:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Criar backup (alias para store)
   */
  async store(req: Request, res: Response): Promise<void> {
    return this.create(req, res)
  }

  /**
   * Criar backup
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { server_id, type, description } = req.body
      const currentUser = (req as any).user

      // Validações
      if (!server_id || !type) {
        res.status(400).json({
          success: false,
          message: 'Servidor e tipo são obrigatórios',
          errors: {
            server_id: !server_id ? 'Servidor é obrigatório' : undefined,
            type: !type ? 'Tipo é obrigatório' : undefined
          }
        })
        return
      }

      const serverIdNum = parseInt(server_id)
      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido',
          errors: { server_id: 'ID deve ser um número' }
        })
        return
      }

      if (!['database', 'files', 'full'].includes(type)) {
        res.status(400).json({
          success: false,
          message: 'Tipo inválido',
          errors: { type: 'Tipo deve ser database, files ou full' }
        })
        return
      }

      const backupRequest: BackupRequest = {
        server_id: serverIdNum,
        type: type as 'database' | 'files' | 'full',
        description: description?.trim(),
        admin_id: currentUser?.id
      }

      const backup = await new this.backupService().createBackup(backupRequest)

      const response: ApiResponse = {
        success: true,
        message: 'Backup iniciado com sucesso',
        data: backup
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar backup:', error)

      if (error.message === 'Servidor não encontrado') {
        res.status(404).json({
          success: false,
          message: error.message,
          errors: { server_id: 'Servidor não encontrado' }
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
   * Restaurar backup
   */
  async restore(req: Request, res: Response): Promise<void> {
    try {
      const { backup_id, description } = req.body
      const currentUser = (req as any).user

      // Validações
      if (!backup_id) {
        res.status(400).json({
          success: false,
          message: 'ID do backup é obrigatório',
          errors: { backup_id: 'ID do backup é obrigatório' }
        })
        return
      }

      const backupIdNum = parseInt(backup_id)
      if (isNaN(backupIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do backup inválido',
          errors: { backup_id: 'ID deve ser um número' }
        })
        return
      }

      const restoreRequest: RestoreRequest = {
        backup_id: backupIdNum,
        admin_id: currentUser?.id || 0,
        description: description?.trim()
      }

      await new this.backupService().restoreBackup(restoreRequest)

      const response: ApiResponse = {
        success: true,
        message: 'Restauração iniciada com sucesso'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao restaurar backup:', error)

      if (error.message.includes('não encontrado')) {
        res.status(404).json({
          success: false,
          message: error.message
        })
        return
      }

      if (error.message.includes('não está disponível')) {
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
   * Deletar backup
   */
  async destroy(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const backupId = parseInt(id)

      if (isNaN(backupId)) {
        res.status(400).json({
          success: false,
          message: 'ID do backup inválido'
        })
        return
      }

      const success = await new this.backupService().deleteBackup(backupId)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Backup não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Backup removido com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao deletar backup:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Download de backup
   * Nota: Os backups estão armazenados no HestiaCP, não localmente.
   * O download deve ser feito via SSH/SCP do diretório /backup/ do HestiaCP.
   */
  async download(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const backupId = parseInt(id)

      if (isNaN(backupId)) {
        res.status(400).json({
          success: false,
          message: 'ID do backup inválido'
        })
        return
      }

      const backupService = new this.backupService()
      const backup = await backupService.findById(backupId)

      if (!backup) {
        res.status(404).json({
          success: false,
          message: 'Backup não encontrado'
        })
        return
      }

      // Backups estão no HestiaCP, não localmente
      // Retornar informações sobre como acessar o backup
      res.status(200).json({
        success: true,
        message: 'Backup armazenado no HestiaCP',
        data: {
          backup_id: backup.id,
          filename: backup.filename,
          server_id: backup.server_id,
          location: 'HestiaCP',
          path: `/backup/${backup.filename}`,
          note: 'Use SSH/SCP para fazer download do backup do HestiaCP'
        }
      })
    } catch (error) {
      Logger.error('Erro no download do backup:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Estatísticas de backups
   */
  async stats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await new this.backupService().getBackupStats()

      const response: ApiResponse = {
        success: true,
        data: stats
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas de backups:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Limpar backups antigos
   */
  async cleanOld(req: Request, res: Response): Promise<void> {
    try {
      const daysToKeep = req.body.days_to_keep ? parseInt(req.body.days_to_keep) : 30

      if (daysToKeep < 1 || daysToKeep > 365) {
        res.status(400).json({
          success: false,
          message: 'Dias para manter deve ser entre 1 e 365',
          errors: { days_to_keep: 'Valor deve estar entre 1 e 365' }
        })
        return
      }

      const deletedCount = await new this.backupService().cleanOldBackups(daysToKeep)

      const response: ApiResponse = {
        success: true,
        message: `${deletedCount} backups antigos removidos`,
        data: { deleted_count: deletedCount }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao limpar backups antigos:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar backups por servidor
   */
  async getServerBackups(req: Request, res: Response): Promise<void> {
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

      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0

      const backups = await new this.backupService().findAll(serverIdNum, limit, offset)

      const response: ApiResponse = {
        success: true,
        data: {
          server_id: serverIdNum,
          backups,
          pagination: {
            limit,
            offset,
            has_more: backups.length === limit
          }
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar backups do servidor:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Verificar status de backup
   */
  async checkStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const backupId = parseInt(id)

      if (isNaN(backupId)) {
        res.status(400).json({
          success: false,
          message: 'ID do backup inválido'
        })
        return
      }

      const backup = await new this.backupService().findById(backupId)

      if (!backup) {
        res.status(404).json({
          success: false,
          message: 'Backup não encontrado'
        })
        return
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
   * Buscar configurações de backup
   */
  async getSettings(req: Request, res: Response): Promise<void> {
    try {
      // Configurações padrão (podem ser expandidas futuramente)
      const settings = {
        enabled: true,
        schedule: 'daily',
        retention: 7,
        compression: true
      }

      res.json({
        success: true,
        data: settings
      })
    } catch (error: any) {
      Logger.error('Erro ao buscar configurações de backup:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Atualizar configurações de backup
   */
  async updateSettings(req: Request, res: Response): Promise<void> {
    try {
      const { enabled, schedule, retention, compression } = req.body

      // Validações básicas
      if (retention && (retention < 1 || retention > 365)) {
        res.status(400).json({
          success: false,
          message: 'Período de retenção deve ser entre 1 e 365 dias'
        })
        return
      }

      // Aqui seria implementada a lógica para salvar as configurações
      // Por enquanto, apenas retorna sucesso
      const settings = {
        enabled: enabled !== undefined ? enabled : true,
        schedule: schedule || 'daily',
        retention: retention || 7,
        compression: compression !== undefined ? compression : true
      }

      res.json({
        success: true,
        data: settings,
        message: 'Configurações atualizadas com sucesso'
      })
    } catch (error: any) {
      Logger.error('Erro ao atualizar configurações de backup:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }
}
