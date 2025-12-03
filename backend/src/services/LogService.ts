import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogEntry } from '@/types'

export interface CreateLogRequest {
  server_id?: number
  user_id?: number
  action: string
  details?: string
  ip_address?: string
  user_agent?: string
}

export interface LogFilters {
  server_id?: number
  user_id?: number
  action?: string
  ip_address?: string
  date_from?: Date
  date_to?: Date
  limit?: number
  offset?: number
}

export interface AdminLogFilters extends LogFilters {
  admin_id?: number
}

export class LogService {
  private db = Database.getInstance()

  /**
   * Criar um novo log
   */
  async create(logData: CreateLogRequest): Promise<number> {
    try {
      const sql = `
        INSERT INTO logs (server_id, user_id, action, details, ip_address, user_agent, created_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW())
      `

      const result = await this.db.query(sql, [
        logData.server_id || null,
        logData.user_id || null,
        logData.action,
        logData.details || null,
        logData.ip_address || null,
        logData.user_agent || null
      ]) as any

      return result.insertId
    } catch (error) {
      Logger.error('Erro ao criar log:', error)
      throw error
    }
  }

  /**
   * Criar um log de administrador
   */
  async createAdminLog(logData: CreateLogRequest & { admin_id?: number }): Promise<number> {
    try {
      const sql = `
        INSERT INTO admin_logs (admin_id, server_id, action, details, ip_address, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
      `

      const result = await this.db.query(sql, [
        logData.admin_id || logData.user_id || null,
        logData.server_id || null,
        logData.action,
        logData.details || null,
        logData.ip_address || null
      ]) as any

      return result.insertId
    } catch (error) {
      Logger.error('Erro ao criar log de admin:', error)
      throw error
    }
  }

  /**
   * Buscar logs com filtros
   */
  async findLogs(filters: LogFilters = {}): Promise<LogEntry[]> {
    try {
      let sql = `
        SELECT l.*, u.username as user_username, s.hotel_name as server_name
        FROM logs l
        LEFT JOIN users u ON l.user_id = u.id
        LEFT JOIN servers s ON l.server_id = s.id
        WHERE 1=1
      `

      const params: any[] = []

      if (filters.server_id) {
        sql += ' AND l.server_id = ?'
        params.push(filters.server_id)
      }

      if (filters.user_id) {
        sql += ' AND l.user_id = ?'
        params.push(filters.user_id)
      }

      if (filters.action) {
        sql += ' AND l.action LIKE ?'
        params.push(`%${filters.action}%`)
      }

      if (filters.ip_address) {
        sql += ' AND l.ip_address LIKE ?'
        params.push(`%${filters.ip_address}%`)
      }

      if (filters.date_from) {
        sql += ' AND l.created_at >= ?'
        params.push(filters.date_from)
      }

      if (filters.date_to) {
        sql += ' AND l.created_at <= ?'
        params.push(filters.date_to)
      }

      sql += ' ORDER BY l.created_at DESC'

      if (filters.limit) {
        sql += ' LIMIT ?'
        params.push(filters.limit)
      }

      if (filters.offset) {
        sql += ' OFFSET ?'
        params.push(filters.offset)
      }

      const rows = await this.db.query(sql, params)

      return rows.map(row => ({
        id: row.id,
        servidor: row.server_id,
        ip: row.ip_address,
        log: `${row.action}${row.details ? `: ${row.details}` : ''}`,
        data: new Date(row.created_at),
        user_username: row.user_username,
        server_name: row.server_name
      }))
    } catch (error) {
      Logger.error('Erro ao buscar logs:', error)
      return []
    }
  }

  /**
   * Buscar logs de admin com filtros
   */
  async findAdminLogs(filters: AdminLogFilters = {}): Promise<any[]> {
    try {
      let sql = `
        SELECT al.*, a.username as admin_username, s.hotel_name as server_name
        FROM admin_logs al
        LEFT JOIN administrators a ON al.admin_id = a.id
        LEFT JOIN servers s ON al.server_id = s.id
        WHERE 1=1
      `

      const params: any[] = []

      if (filters.admin_id) {
        sql += ' AND al.admin_id = ?'
        params.push(filters.admin_id)
      }

      if (filters.server_id) {
        sql += ' AND al.server_id = ?'
        params.push(filters.server_id)
      }

      if (filters.action) {
        sql += ' AND al.action LIKE ?'
        params.push(`%${filters.action}%`)
      }

      if (filters.ip_address) {
        sql += ' AND al.ip_address LIKE ?'
        params.push(`%${filters.ip_address}%`)
      }

      if (filters.date_from) {
        sql += ' AND al.created_at >= ?'
        params.push(filters.date_from)
      }

      if (filters.date_to) {
        sql += ' AND al.created_at <= ?'
        params.push(filters.date_to)
      }

      sql += ' ORDER BY al.created_at DESC'

      if (filters.limit) {
        sql += ' LIMIT ?'
        params.push(filters.limit)
      }

      if (filters.offset) {
        sql += ' OFFSET ?'
        params.push(filters.offset)
      }

      const rows = await this.db.query(sql, params)

      return rows.map(row => ({
        id: row.id,
        admin_id: row.admin_id,
        server_id: row.server_id,
        admin_username: row.admin_username,
        server_name: row.server_name,
        action: row.action,
        details: row.details,
        ip_address: row.ip_address,
        created_at: new Date(row.created_at)
      }))
    } catch (error) {
      Logger.error('Erro ao buscar logs de admin:', error)
      return []
    }
  }

  /**
   * Contar logs com filtros
   */
  async countLogs(filters: Omit<LogFilters, 'limit' | 'offset'> = {}): Promise<number> {
    try {
      let sql = 'SELECT COUNT(*) as count FROM logs WHERE 1=1'
      const params: any[] = []

      if (filters.server_id) {
        sql += ' AND server_id = ?'
        params.push(filters.server_id)
      }

      if (filters.user_id) {
        sql += ' AND user_id = ?'
        params.push(filters.user_id)
      }

      if (filters.action) {
        sql += ' AND action LIKE ?'
        params.push(`%${filters.action}%`)
      }

      if (filters.ip_address) {
        sql += ' AND ip_address LIKE ?'
        params.push(`%${filters.ip_address}%`)
      }

      if (filters.date_from) {
        sql += ' AND created_at >= ?'
        params.push(filters.date_from)
      }

      if (filters.date_to) {
        sql += ' AND created_at <= ?'
        params.push(filters.date_to)
      }

      const rows = await this.db.query(sql, params) as any[]
      return rows[0].count || 0
    } catch (error) {
      Logger.error('Erro ao contar logs:', error)
      return 0
    }
  }

  /**
   * Contar logs de admin com filtros
   */
  async countAdminLogs(filters: Omit<AdminLogFilters, 'limit' | 'offset'> = {}): Promise<number> {
    try {
      let sql = 'SELECT COUNT(*) as count FROM admin_logs WHERE 1=1'
      const params: any[] = []

      if (filters.admin_id) {
        sql += ' AND admin_id = ?'
        params.push(filters.admin_id)
      }

      if (filters.server_id) {
        sql += ' AND server_id = ?'
        params.push(filters.server_id)
      }

      if (filters.action) {
        sql += ' AND action LIKE ?'
        params.push(`%${filters.action}%`)
      }

      if (filters.ip_address) {
        sql += ' AND ip_address LIKE ?'
        params.push(`%${filters.ip_address}%`)
      }

      if (filters.date_from) {
        sql += ' AND created_at >= ?'
        params.push(filters.date_from)
      }

      if (filters.date_to) {
        sql += ' AND created_at <= ?'
        params.push(filters.date_to)
      }

      const rows = await this.db.query(sql, params) as any[]
      return rows[0].count || 0
    } catch (error) {
      Logger.error('Erro ao contar logs de admin:', error)
      return 0
    }
  }

  /**
   * Limpar logs antigos
   */
  async cleanOldLogs(daysToKeep: number = 90): Promise<number> {
    try {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep)

      // Limpar logs normais
      const sql1 = 'DELETE FROM logs WHERE created_at < ?'
      const result1 = await this.db.query(sql1, [cutoffDate]) as any

      // Limpar logs de admin
      const sql2 = 'DELETE FROM admin_logs WHERE created_at < ?'
      const result2 = await this.db.query(sql2, [cutoffDate]) as any

      const totalDeleted = (result1.affectedRows || 0) + (result2.affectedRows || 0)

      Logger.info(`Logs antigos removidos: ${totalDeleted} registros`)

      return totalDeleted
    } catch (error) {
      Logger.error('Erro ao limpar logs antigos:', error)
      throw error
    }
  }

  /**
   * Obter estatísticas de logs
   */
  async getLogStats(): Promise<{
    total_logs: number
    total_admin_logs: number
    logs_by_action: Record<string, number>
    logs_by_server: Record<number, number>
    recent_activity: any[]
  }> {
    try {
      // Contagens totais
      const [totalLogsResult] = await this.db.query('SELECT COUNT(*) as count FROM logs') as any[]
      const [totalAdminLogsResult] = await this.db.query('SELECT COUNT(*) as count FROM admin_logs') as any[]

      // Logs por ação (últimos 30 dias)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      const logsByActionResult = await this.db.query(`
        SELECT action, COUNT(*) as count
        FROM logs
        WHERE created_at >= ?
        GROUP BY action
        ORDER BY count DESC
        LIMIT 10
      `, [thirtyDaysAgo]) as any[]

      const logsByAction: Record<string, number> = {}
      logsByActionResult.forEach(row => {
        logsByAction[row.action] = row.count
      })

      // Logs por servidor
      const logsByServerResult = await this.db.query(`
        SELECT server_id, COUNT(*) as count
        FROM logs
        WHERE server_id IS NOT NULL
        GROUP BY server_id
        ORDER BY count DESC
        LIMIT 10
      `) as any[]

      const logsByServer: Record<number, number> = {}
      logsByServerResult.forEach(row => {
        logsByServer[row.server_id] = row.count
      })

      // Atividade recente
      const recentActivity = await this.findLogs({ limit: 10 })

      return {
        total_logs: totalLogsResult.count || 0,
        total_admin_logs: totalAdminLogsResult.count || 0,
        logs_by_action: logsByAction,
        logs_by_server: logsByServer,
        recent_activity: recentActivity
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas de logs:', error)
      return {
        total_logs: 0,
        total_admin_logs: 0,
        logs_by_action: {},
        logs_by_server: {},
        recent_activity: []
      }
    }
  }

  /**
   * Exportar logs para CSV
   */
  async exportLogsToCSV(filters: LogFilters = {}): Promise<string> {
    try {
      const logs = await this.findLogs({ ...filters, limit: 10000 })

      const csvHeader = 'ID,Server,User,Action,Details,IP,Date\n'
      const csvRows = logs.map(log =>
        `"${log.id}","${log.servidor || ''}","${log.user_username || ''}","${log.log}","${log.ip || ''}","${log.data.toISOString()}"`
      ).join('\n')

      return csvHeader + csvRows
    } catch (error) {
      Logger.error('Erro ao exportar logs para CSV:', error)
      throw error
    }
  }

  /**
   * Registrar ação do usuário
   */
  async logUserAction(userId: number, action: string, details?: string, serverId?: number, ipAddress?: string): Promise<void> {
    try {
      await this.create({
        user_id: userId,
        server_id: serverId,
        action,
        details,
        ip_address: ipAddress
      })
    } catch (error) {
      Logger.error('Erro ao registrar ação do usuário:', error)
    }
  }

  /**
   * Registrar ação do admin
   */
  async logAdminAction(adminId: number, action: string, details?: string, serverId?: number, ipAddress?: string): Promise<void> {
    try {
      // Importação dinâmica para evitar dependência circular
      const { AuditService } = await import('./AuditService')
      const auditService = new AuditService()

      const description = details || action
      const resourceId = serverId?.toString()

      await auditService.logAdminAction(adminId, action, description, resourceId, 'medium')
    } catch (error) {
      Logger.error('Erro ao registrar ação do admin:', error)
    }
  }

  /**
   * Registrar ação do revendedor
   */
  async logResellerAction(resellerId: number, action: string, details?: string, serverId?: number, ipAddress?: string): Promise<void> {
    try {
      // Importação dinâmica para evitar dependência circular
      const { AuditService } = await import('./AuditService')
      const auditService = new AuditService()
      await auditService.logAuditEntry({
        user_id: resellerId,
        user_type: 'reseller',
        action: `RESELLER_${action.toUpperCase()}`,
        resource_type: 'reseller',
        resource_id: serverId?.toString(),
        description: details || '',
        ip_address: ipAddress,
        severity: 'medium'
      })
    } catch (error) {
      Logger.error('Erro ao registrar ação do revendedor:', error)
    }
  }

  /**
   * Registrar ação do usuário
   */
  async logUserAction(userId: number, action: string, details?: string, serverId?: number, ipAddress?: string): Promise<void> {
    try {
      // Importação dinâmica para evitar dependência circular
      const { AuditService } = await import('./AuditService')
      const auditService = new AuditService()
      await auditService.logAuditEntry({
        user_id: userId,
        user_type: 'user',
        action: `USER_${action.toUpperCase()}`,
        resource_type: 'user',
        resource_id: serverId?.toString(),
        description: details || '',
        ip_address: ipAddress,
        severity: 'low'
      })
    } catch (error) {
      Logger.error('Erro ao registrar ação do usuário:', error)
    }
  }

  /**
   * Registrar ação do sistema
   */
  async logSystemAction(action: string, details?: string, serverId?: number): Promise<void> {
    try {
      await this.create({
        server_id: serverId,
        action: `SYSTEM: ${action}`,
        details
      })
    } catch (error) {
      Logger.error('Erro ao registrar ação do sistema:', error)
    }
  }
}
