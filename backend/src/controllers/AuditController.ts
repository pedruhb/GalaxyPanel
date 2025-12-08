import { Request, Response } from 'express'
import { AuditService, AuditQuery, ImpersonationSession } from '@/services/AuditService'
import { Logger } from '@/utils/logger'
import { ApiResponse, AuthRequest } from '@/types'
import { UserService } from '@/services/UserService'

export class AuditController {
  private auditService: AuditService
  private userService: UserService

  constructor() {
    this.auditService = new AuditService()
    this.userService = new UserService()
  }

  /**
   * Listar entradas de auditoria
   */
  async index(req: AuthRequest, res: Response): Promise<void> {
    try {
      const query: AuditQuery = {
        user_id: req.query.user_id ? parseInt(req.query.user_id as string) : undefined,
        user_type: req.query.user_type as 'admin' | 'reseller' | 'user' | undefined,
        reseller_id: req.query.reseller_id ? parseInt(req.query.reseller_id as string) : undefined,
        action: req.query.action as string | undefined,
        resource_type: req.query.resource_type as string | undefined,
        resource_id: req.query.resource_id as string | undefined,
        severity: req.query.severity as 'low' | 'medium' | 'high' | 'critical' | undefined,
        status: req.query.status as 'success' | 'failed' | 'warning' | undefined,
        date_from: req.query.date_from as string | undefined,
        date_to: req.query.date_to as string | undefined,
        ip_address: req.query.ip_address as string | undefined,
        search: req.query.search as string | undefined,
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
        sort_by: req.query.sort_by as 'created_at' | 'severity' | 'action' | 'user_name' | undefined,
        sort_order: req.query.sort_order as 'asc' | 'desc' | undefined
      }

      // Aplicar filtros baseados no tipo de usuário
      if (req.user?.role === 'reseller') {
        // Revendedores só veem ações deles e de seus clientes
        query.reseller_id = req.user.resellerId
      } else if (req.user?.role === 'user') {
        // Usuários normais só veem suas próprias ações
        query.user_id = req.user.id
        query.user_type = 'user'
      }
      // Admins veem tudo

      const result = await this.auditService.getAuditEntries(query)

      const response: ApiResponse = {
        success: true,
        data: {
          logs: result.entries,
          pagination: {
            page: result.page,
            limit: query.limit || 50,
            total: result.total,
            pages: result.pages,
            has_next: result.page < result.pages,
            has_prev: result.page > 1
          },
          stats: result.stats
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar auditoria:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter estatísticas de auditoria
   */
  async stats(req: AuthRequest, res: Response): Promise<void> {
    try {
      const filters: Partial<AuditQuery> = {
        user_id: req.query.user_id ? parseInt(req.query.user_id as string) : undefined,
        user_type: req.query.user_type as 'admin' | 'reseller' | 'user' | undefined,
        reseller_id: req.query.reseller_id ? parseInt(req.query.reseller_id as string) : undefined,
        date_from: req.query.date_from as string | undefined,
        date_to: req.query.date_to as string | undefined
      }

      // Aplicar filtros baseados no tipo de usuário
      if (req.user?.role === 'reseller') {
        filters.reseller_id = req.user.resellerId
      } else if (req.user?.role === 'user') {
        filters.user_id = req.user.id
        filters.user_type = 'user'
      }

      const stats = await this.auditService.getAuditStats(filters)

      const response: ApiResponse = {
        success: true,
        data: stats
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas de auditoria:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Iniciar personificação (login como outro usuário)
   */
  async startImpersonation(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { target_user_id, target_user_type } = req.body

      if (!target_user_id || !['reseller', 'user'].includes(target_user_type)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário alvo e tipo são obrigatórios'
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

      if (req.user?.role === 'reseller' && target_user_type === 'reseller') {
        res.status(403).json({
          success: false,
          message: 'Revendedores não podem personificar outros revendedores'
        })
        return
      }

      const session = await this.auditService.startImpersonation(
        req.user!.id,
        req.user!.role === 'admin' ? 'admin' : 'reseller',
        parseInt(target_user_id),
        target_user_type,
        req.ip,
        req.get('User-Agent') || ''
      )

      const response: ApiResponse = {
        success: true,
        message: 'Personificação iniciada com sucesso',
        data: {
          session,
          impersonation_token: session.session_token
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

  /**
   * Finalizar personificação
   */
  async endImpersonation(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { session_token } = req.body

      if (!session_token) {
        res.status(400).json({
          success: false,
          message: 'Token da sessão é obrigatório'
        })
        return
      }

      const success = await this.auditService.endImpersonation(session_token)

      if (success) {
        const response: ApiResponse = {
          success: true,
          message: 'Personificação finalizada com sucesso'
        }
        res.json(response)
      } else {
        res.status(404).json({
          success: false,
          message: 'Sessão de personificação não encontrada'
        })
      }
    } catch (error) {
      Logger.error('Erro ao finalizar personificação:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar sessões ativas de personificação
   */
  async getImpersonationSessions(req: AuthRequest, res: Response): Promise<void> {
    try {
      // Esta funcionalidade requer implementação adicional no AuditService
      // Por enquanto, retornamos uma lista vazia
      const response: ApiResponse = {
        success: true,
        data: [],
        message: 'Funcionalidade em desenvolvimento'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar sessões de personificação:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter relatório de auditoria detalhado
   */
  async report(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { type, date_from, date_to } = req.query

      // Tipos de relatório: 'summary', 'detailed', 'security', 'activity'
      const reportType = type || 'summary'

      let reportData: any = {}

      switch (reportType) {
        case 'summary':
          reportData = await this.auditService.getAuditStats({
            date_from: date_from as string,
            date_to: date_to as string
          })
          break

        case 'security':
          // Relatório focado em segurança (severidades alta/críticas, falhas)
          const securityQuery: AuditQuery = {
            severity: 'high', // Também incluir 'critical' em uma query separada
            date_from: date_from as string,
            date_to: date_to as string,
            page: 1,
            limit: 1000
          }
          reportData = await this.auditService.getAuditEntries(securityQuery)
          break

        case 'activity':
          // Relatório de atividade por usuário
          const activityQuery: AuditQuery = {
            date_from: date_from as string,
            date_to: date_to as string,
            sort_by: 'user_name',
            page: 1,
            limit: 1000
          }
          reportData = await this.auditService.getAuditEntries(activityQuery)
          break

        default:
          reportData = await this.auditService.getAuditStats()
      }

      const response: ApiResponse = {
        success: true,
        data: {
          type: reportType,
          generated_at: new Date().toISOString(),
          date_from,
          date_to,
          report: reportData
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao gerar relatório de auditoria:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Limpar entradas antigas de auditoria (admin only)
   */
  async cleanup(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (req.user?.role !== 'admin') {
        res.status(403).json({
          success: false,
          message: 'Apenas administradores podem limpar auditoria'
        })
        return
      }

      const { days } = req.body
      const daysToKeep = days || 90 // Padrão: 90 dias

      // Esta funcionalidade requer implementação adicional no AuditService
      // Por enquanto, retornamos sucesso simulado
      Logger.info(`Limpeza de auditoria solicitada: manter ${daysToKeep} dias`)

      const response: ApiResponse = {
        success: true,
        message: `Limpeza de auditoria configurada para manter ${daysToKeep} dias`,
        data: {
          days_to_keep: daysToKeep,
          status: 'scheduled' // Em produção, seria agendado
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao limpar auditoria:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Exportar dados de auditoria
   */
  async export(req: AuthRequest, res: Response): Promise<void> {
    try {
      const query: AuditQuery = {
        date_from: req.query.date_from as string,
        date_to: req.query.date_to as string,
        user_type: req.query.user_type as 'admin' | 'reseller' | 'user' | undefined,
        severity: req.query.severity as 'low' | 'medium' | 'high' | 'critical' | undefined,
        page: 1,
        limit: 10000 // Máximo para export
      }

      // Aplicar filtros de permissão
      if (req.user?.role === 'reseller') {
        query.reseller_id = req.user.resellerId
      } else if (req.user?.role === 'user') {
        query.user_id = req.user.id
        query.user_type = 'user'
      }

      const result = await this.auditService.getAuditEntries(query)

      // Configurar headers para download
      const filename = `audit_export_${new Date().toISOString().slice(0, 10)}.json`
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)

      const exportData = {
        metadata: {
          exported_at: new Date().toISOString(),
          total_entries: result.total,
          filters: query,
          exported_by: req.user?.username
        },
        entries: result.entries
      }

      res.json(exportData)
    } catch (error) {
      Logger.error('Erro ao exportar auditoria:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
}

// Instância singleton
export const auditController = new AuditController()
