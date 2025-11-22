import api from './api'

export interface AuditLog {
  id: number
  user_id?: number
  user_type: 'admin' | 'reseller' | 'user'
  user_name?: string
  action: string
  resource_type: string
  resource_id?: string
  resource_name?: string
  description: string
  old_values?: Record<string, any>
  new_values?: Record<string, any>
  ip_address?: string
  user_agent?: string
  session_id?: string
  reseller_id?: number
  reseller_name?: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  status: 'success' | 'failed' | 'warning'
  metadata?: Record<string, any>
  created_at: string
  updated_at: string
}

export interface AuditStats {
  total_entries: number
  entries_today: number
  entries_this_week: number
  entries_this_month: number
  by_severity: Record<string, number>
  by_action: Record<string, number>
  by_user_type: Record<string, number>
  by_status: Record<string, number>
  recent_activity: AuditLog[]
  suspicious_activity: AuditLog[]
}

export interface AuditQuery {
  user_id?: number
  user_type?: 'admin' | 'reseller' | 'user'
  reseller_id?: number
  action?: string
  resource_type?: string
  resource_id?: string
  severity?: 'low' | 'medium' | 'high' | 'critical'
  status?: 'success' | 'failed' | 'warning'
  date_from?: string
  date_to?: string
  ip_address?: string
  search?: string
  page?: number
  limit?: number
  sort_by?: 'created_at' | 'severity' | 'action' | 'user_name'
  sort_order?: 'asc' | 'desc'
}

export interface ImpersonationSession {
  id: number
  impersonator_id: number
  impersonator_type: 'admin' | 'reseller'
  target_user_id: number
  target_user_type: 'reseller' | 'user'
  session_token: string
  started_at: string
  expires_at: string
  ip_address: string
  user_agent: string
  is_active: boolean
  actions_performed: number
}

class AuditService {
  /**
   * Buscar logs de auditoria
   */
  async getAuditLogs(params: AuditQuery = {}): Promise<{
    data: {
      entries: AuditLog[]
      total: number
      page: number
      pages: number
      has_next: boolean
      has_prev: boolean
    }
    success: boolean
    message?: string
  }> {
    try {
      const response = await api.get('/audit', { params })

      return {
        data: {
          entries: response.data.data || [],
          total: response.data.pagination?.total || 0,
          page: response.data.pagination?.page || 1,
          pages: response.data.pagination?.pages || 0,
          has_next: response.data.pagination?.has_next || false,
          has_prev: response.data.pagination?.has_prev || false
        },
        success: response.data.success,
        message: response.data.message
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erro ao buscar logs de auditoria')
    }
  }

  /**
   * Obter estatísticas de auditoria
   */
  async getStats(params: Partial<AuditQuery> = {}): Promise<{
    data: AuditStats
    success: boolean
    message?: string
  }> {
    try {
      const response = await api.get('/audit/stats', { params })

      return {
        data: response.data.data,
        success: response.data.success,
        message: response.data.message
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erro ao obter estatísticas')
    }
  }

  /**
   * Gerar relatório de auditoria
   */
  async generateReport(params: {
    type?: 'summary' | 'detailed' | 'security' | 'activity'
    date_from?: string
    date_to?: string
  } = {}): Promise<{
    data: any
    success: boolean
    message?: string
  }> {
    try {
      const response = await api.get('/audit/report', { params })

      return {
        data: response.data.data,
        success: response.data.success,
        message: response.data.message
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erro ao gerar relatório')
    }
  }

  /**
   * Exportar logs de auditoria
   */
  async exportAuditLogs(params: AuditQuery = {}): Promise<{
    data: any
    success: boolean
    message?: string
  }> {
    try {
      const response = await api.get('/audit/export', {
        params,
        responseType: 'blob'
      })

      return {
        data: response.data,
        success: true
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erro ao exportar logs')
    }
  }

  /**
   * Iniciar personificação (login como outro usuário)
   */
  async startImpersonation(data: {
    target_user_id: number
    target_user_type: 'reseller' | 'user'
  }): Promise<{
    data: {
      session: ImpersonationSession
      impersonation_token: string
      target_user: {
        id: number
        username: string
        email: string
        server?: {
          id: number
          hotel_name: string
          hotel_url: string
        }
      }
    }
    success: boolean
    message?: string
  }> {
    try {
      const response = await api.post('/admin/servers/0/impersonate', data)

      return {
        data: response.data.data,
        success: response.data.success,
        message: response.data.message
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erro ao iniciar personificação')
    }
  }

  /**
   * Iniciar personificação via servidor específico
   */
  async startImpersonationViaServer(serverId: number): Promise<{
    data: {
      session: ImpersonationSession
      impersonation_token: string
      target_user: {
        id: number
        username: string
        email: string
        server: {
          id: number
          hotel_name: string
          hotel_url: string
        }
      }
    }
    success: boolean
    message?: string
  }> {
    try {
      const response = await api.post(`/admin/servers/${serverId}/impersonate`)

      return {
        data: response.data.data,
        success: response.data.success,
        message: response.data.message
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erro ao iniciar personificação')
    }
  }

  /**
   * Finalizar personificação
   */
  async endImpersonation(sessionToken: string): Promise<{
    success: boolean
    message?: string
  }> {
    try {
      const response = await api.post('/audit/impersonate/end', {
        session_token: sessionToken
      })

      return {
        success: response.data.success,
        message: response.data.message
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erro ao finalizar personificação')
    }
  }

  /**
   * Listar sessões ativas de personificação
   */
  async getImpersonationSessions(): Promise<{
    data: ImpersonationSession[]
    success: boolean
    message?: string
  }> {
    try {
      const response = await api.get('/audit/impersonate/sessions')

      return {
        data: response.data.data || [],
        success: response.data.success,
        message: response.data.message
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erro ao listar sessões')
    }
  }

  /**
   * Limpar logs antigos (admin only)
   */
  async cleanupLogs(daysToKeep: number = 90): Promise<{
    success: boolean
    message?: string
    data?: any
  }> {
    try {
      const response = await api.post('/audit/cleanup', { days: daysToKeep })

      return {
        success: response.data.success,
        message: response.data.message,
        data: response.data.data
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erro ao limpar logs')
    }
  }
}

export const auditService = new AuditService()
