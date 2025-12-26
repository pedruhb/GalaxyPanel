import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { FileService } from './FileService'
import { HestiaCPService } from './HestiaCPService'
import { ServerService } from './ServerService'
import { LogService } from './LogService'
import * as fs from 'fs'
import * as path from 'path'
import { promisify } from 'util'

const mkdir = promisify(fs.mkdir)
const stat = promisify(fs.stat)

interface BackupCacheEntry {
  data: any
  timestamp: number
  ttl: number
}

interface BackupMetrics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageResponseTime: number
  lastHealthCheck: Date | null
  isHealthy: boolean
}

interface BackupCircuitBreaker {
  state: 'closed' | 'open' | 'half-open'
  failures: number
  lastFailureTime: number
  successCount: number
  failureThreshold: number
  recoveryTimeout: number
  successThreshold: number
}

enum BackupErrorType {
  DATABASE = 'database',
  FILESYSTEM = 'filesystem',
  VALIDATION = 'validation',
  PROCESSING = 'processing'
}

class BackupError extends Error {
  constructor(
    message: string,
    public type: BackupErrorType,
    public code?: string,
    public originalError?: any
  ) {
    super(message)
    this.name = 'BackupError'
  }
}

export interface BackupRequest {
  server_id: number
  type: 'database' | 'files' | 'full'
  description?: string
  admin_id?: number
}

export interface BackupInfo {
  id: number
  server_id: number
  type: string
  filename: string
  size: number
  status: 'pending' | 'running' | 'completed' | 'failed'
  description?: string
  created_by: number
  created_at: Date
  completed_at?: Date
  error_message?: string
}

export interface RestoreRequest {
  backup_id: number
  admin_id: number
  description?: string
}

export class BackupService {
  private db = Database.getInstance()
  private fileService = new FileService()
  private hestiaService = new HestiaCPService()
  private serverService = new ServerService()
  private logService = new LogService()
  private cache: Map<string, BackupCacheEntry>
  private metrics: BackupMetrics
  private circuitBreaker: BackupCircuitBreaker
  private cacheEnabled: boolean
  private cacheTTL: number

  private backupDir = process.env.BACKUP_DIR || './backups'

  constructor() {
    this.cache = new Map()
    this.cacheEnabled = process.env.BACKUP_CACHE_ENABLED !== 'false'
    this.cacheTTL = parseInt(process.env.BACKUP_CACHE_TTL || '600000') // 10 minutes

    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      lastHealthCheck: null,
      isHealthy: false
    }

    this.circuitBreaker = {
      state: 'closed',
      failures: 0,
      lastFailureTime: 0,
      successCount: 0,
      failureThreshold: parseInt(process.env.BACKUP_CIRCUIT_FAILURE_THRESHOLD || '3'),
      recoveryTimeout: parseInt(process.env.BACKUP_CIRCUIT_RECOVERY_TIMEOUT || '30000'),
      successThreshold: parseInt(process.env.BACKUP_CIRCUIT_SUCCESS_THRESHOLD || '2')
    }

    setInterval(() => this.cleanExpiredCache(), 60000)
    // Health check inicial - DISABLED TEMPORARILY
    // this.performHealthCheck().catch(() => {
    //   Logger.warn('Initial backup service health check failed')
    // })
  }

  /**
   * Clean expired cache entries
   */
  private cleanExpiredCache(): void {
    const now = Date.now()
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.timestamp + entry.ttl) {
        this.cache.delete(key)
      }
    }
  }

  /**
   * Get cached data if valid
   */
  private getCache(key: string): any | null {
    if (!this.cacheEnabled) return null

    const entry = this.cache.get(key)
    if (!entry) return null

    if (Date.now() > entry.timestamp + entry.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.data
  }

  /**
   * Set cache data
   */
  private setCache(key: string, data: any, ttl?: number): void {
    if (!this.cacheEnabled) return

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.cacheTTL
    })
  }

  /**
   * Update circuit breaker state
   */
  private updateCircuitBreaker(success: boolean): void {
    if (success) {
      switch (this.circuitBreaker.state) {
        case 'half-open':
          this.circuitBreaker.successCount++
          if (this.circuitBreaker.successCount >= this.circuitBreaker.successThreshold) {
            this.circuitBreaker.state = 'closed'
            this.circuitBreaker.failures = 0
            Logger.info('Backup circuit breaker transitioned to closed state')
          }
          break

        case 'closed':
          this.circuitBreaker.failures = Math.max(0, this.circuitBreaker.failures - 1)
          break
      }
    } else {
      this.circuitBreaker.failures++
      this.circuitBreaker.lastFailureTime = Date.now()

      if (this.circuitBreaker.failures >= this.circuitBreaker.failureThreshold) {
        this.circuitBreaker.state = 'open'
        Logger.warn(`Backup circuit breaker opened after ${this.circuitBreaker.failures} failures`)
      }
    }
  }

  /**
   * Update metrics
   */
  private updateMetrics(startTime: number, success: boolean): void {
    const responseTime = Date.now() - startTime
    this.metrics.totalRequests++
    if (success) {
      this.metrics.successfulRequests++
    } else {
      this.metrics.failedRequests++
    }

    this.metrics.averageResponseTime =
      (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / this.metrics.totalRequests

    this.updateCircuitBreaker(success)
  }

  /**
   * Perform comprehensive health check
   */
  private async performHealthCheck(): Promise<void> {
    try {
      // Test database connectivity
      await this.db.queryPanel('SELECT 1')

      // Test file system access
      await this.fileService.ensureDirectory(this.backupDir)

      // Test log service
      await this.logService.logAdminAction(1, 'health_check', 'BackupService health check')

      this.metrics.isHealthy = true
      this.metrics.lastHealthCheck = new Date()
      Logger.debug('Backup service health check passed')
    } catch (error) {
      this.metrics.isHealthy = false
      this.metrics.lastHealthCheck = new Date()
      Logger.warn('Backup service health check failed:', error)
    }
  }

  /**
   * Inicializar diretório de backups
   */
  async initialize(): Promise<void> {
    try {
      await mkdir(this.backupDir, { recursive: true })
      Logger.info(`Diretório de backups inicializado: ${this.backupDir}`)
    } catch (error) {
      Logger.error('Erro ao inicializar diretório de backups:', error)
      throw error
    }
  }

  /**
   * Criar backup
   */
  async createBackup(request: BackupRequest): Promise<BackupInfo> {
    try {
      // Verificar se o servidor existe
      const server = await this.serverService.findById(request.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      Logger.info(`Iniciando backup via HestiaCP para servidor ${request.server_id} (usuário: ${server.username})`)

      // Criar backup usando API do HestiaCP
      const backupSuccess = await this.hestiaService.backupAccount(server.username)
      if (!backupSuccess) {
        throw new Error('Falha ao criar backup via HestiaCP')
      }

      // Aguardar um pouco para o backup ser processado
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Obter lista atualizada de backups do HestiaCP
      const hestiaBackups = await this.hestiaService.listBackups(server.username)

      // Encontrar o backup mais recente (deve ser o que acabamos de criar)
      let latestBackupName = null
      let latestBackupDate = null

      for (const [backupName, backupData] of Object.entries(hestiaBackups)) {
        const backupDate = new Date((backupData as any).DATE || 0)
        if (!latestBackupDate || backupDate > latestBackupDate) {
          latestBackupDate = backupDate
          latestBackupName = backupName
        }
      }

      if (!latestBackupName) {
        throw new Error('Backup criado mas não encontrado na lista do HestiaCP')
      }

      // Registrar no banco local
      const sql = `
        INSERT INTO backups (server_id, type, filename, size, status, description, created_by, created_at, completed_at)
        VALUES (?, ?, ?, ?, 'completed', ?, ?, NOW(), NOW())
      `

      const backupData = hestiaBackups[latestBackupName] as any
      const size = backupData.SIZE ? parseInt(backupData.SIZE) * 1024 * 1024 : 0

      const result = await this.db.queryPanel(sql, [
        request.server_id,
        request.type,
        latestBackupName,
        size,
        request.description || `Backup criado via HestiaCP - ${new Date().toLocaleString('pt-BR')}`,
        request.admin_id || null
      ]) as any

      const backupId = result.insertId

      Logger.info(`Backup criado com sucesso via HestiaCP: ${latestBackupName} (ID: ${backupId})`)

      // Registrar log
      await this.logService.logAdminAction(
        request.admin_id || 0,
        'BACKUP_CREATED',
        `Backup criado via HestiaCP: ${latestBackupName}`,
        request.server_id
      )

      // Retornar informações do backup
      return {
        id: backupId,
        server_id: request.server_id,
        type: request.type,
        filename: latestBackupName,
        size: size,
        status: 'completed',
        description: request.description,
        created_by: request.admin_id || 0,
        created_at: new Date(),
        completed_at: new Date()
      }
    } catch (error) {
      Logger.error('Erro ao criar backup:', error)
      throw error
    }
  }

  // Métodos de backup manual removidos - agora usamos apenas API do HestiaCP

  /**
   * Restaurar backup usando API do HestiaCP
   */
  async restoreBackup(request: RestoreRequest): Promise<void> {
    try {
      // Buscar informações do backup
      const backup = await this.findById(request.backup_id)
      if (!backup) {
        throw new Error('Backup não encontrado')
      }

      // Buscar servidor
      const server = await this.serverService.findById(backup.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Obter lista de backups disponíveis do HestiaCP
      const backups = await this.hestiaService.listBackups(server.username)
      
      // O backupName deve ser passado no request ou extraído do filename
      // Por enquanto, vamos usar o nome do arquivo sem extensão
      const backupName = backup.filename.replace(/\.(tar|tar\.gz)$/, '')

      // Verificar se o backup existe na lista do HestiaCP
      if (!backups[backupName]) {
        throw new Error(`Backup ${backupName} não encontrado no HestiaCP`)
      }

      // Registrar início da restauração
      await this.logService.logAdminAction(
        request.admin_id,
        'RESTORE_STARTED',
        `Iniciando restauração do backup ${backup.id} via HestiaCP`,
        backup.server_id
      )

      // Restaurar backup via API do HestiaCP
      const result = await this.hestiaService.restoreAccount(server.username, backupName)
      if (!result.success) {
        throw new Error('Falha ao restaurar backup via HestiaCP')
      }

      // Registrar sucesso
      await this.logService.logAdminAction(
        request.admin_id,
        'RESTORE_COMPLETED',
        `Restauração do backup ${backup.id} concluída via HestiaCP`,
        backup.server_id
      )

      Logger.info(`Restauração do backup ${request.backup_id} concluída via HestiaCP`)
    } catch (error: any) {
      Logger.error('Erro na restauração:', error)

      // Registrar falha
      await this.logService.logAdminAction(
        request.admin_id,
        'RESTORE_FAILED',
        `Falha na restauração: ${error.message}`,
        undefined
      )

      throw error
    }
  }

  /**
   * Listar backups - obtém da API do HestiaCP e sincroniza com banco local
   */
  async findAll(serverId?: number, limit: number = 50, offset: number = 0): Promise<BackupInfo[]> {
    try {
      // Se serverId foi fornecido, buscar backups do HestiaCP
      if (serverId) {
        const server = await this.serverService.findById(serverId)
        if (server) {
          const hestiaBackups = await this.hestiaService.listBackups(server.username)
          
          // Converter backups do HestiaCP para formato BackupInfo
          const backups: BackupInfo[] = []
          let index = 0
          
          for (const [backupName, backupData] of Object.entries(hestiaBackups)) {
            if (index >= offset && backups.length < limit) {
              backups.push({
                id: index + 1, // ID temporário
                server_id: serverId,
                type: 'full', // HestiaCP faz backup completo
                filename: backupName,
                size: (backupData as any).SIZE ? parseInt((backupData as any).SIZE) * 1024 * 1024 : 0, // Converter MB para bytes
                status: 'completed',
                description: `Backup do HestiaCP - ${(backupData as any).DATE || ''}`,
                created_by: 0,
                created_at: new Date((backupData as any).DATE || new Date()),
                completed_at: new Date((backupData as any).DATE || new Date())
              })
            }
            index++
          }
          
          return backups
        }
      }

      // Caso contrário, buscar do banco local
      let sql = `
        SELECT id, server_id, type, filename, size, status, description, created_by, created_at, completed_at, error_message
        FROM backups
        WHERE 1=1
      `
      const params: any[] = []

      if (serverId) {
        sql += ' AND server_id = ?'
        params.push(serverId)
      }

      sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const rows = await this.db.queryPanel(sql, params)

      return rows.map(row => ({
        id: row.id,
        server_id: row.server_id,
        type: row.type,
        filename: row.filename,
        size: row.size || 0,
        status: row.status,
        description: row.description,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        completed_at: row.completed_at ? new Date(row.completed_at) : undefined,
        error_message: row.error_message
      }))
    } catch (error) {
      Logger.error('Erro ao listar backups:', error)
      return []
    }
  }

  /**
   * Buscar backup por ID
   */
  async findById(id: number): Promise<BackupInfo | null> {
    try {
      const sql = `
        SELECT id, server_id, type, filename, size, status, description, created_by, created_at, completed_at, error_message
        FROM backups
        WHERE id = ?
      `

      const rows = await this.db.queryPanel(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        server_id: row.server_id,
        type: row.type,
        filename: row.filename,
        size: row.size || 0,
        status: row.status,
        description: row.description,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        completed_at: row.completed_at ? new Date(row.completed_at) : undefined,
        error_message: row.error_message
      }
    } catch (error) {
      Logger.error('Erro ao buscar backup:', error)
      return null
    }
  }

  /**
   * Atualizar status do backup
   */
  private async updateBackupStatus(
    id: number,
    status: 'pending' | 'running' | 'completed' | 'failed',
    size?: number,
    errorMessage?: string
  ): Promise<void> {
    try {
      const sql = `
        UPDATE backups
        SET status = ?, size = ?, completed_at = ?, error_message = ?
        WHERE id = ?
      `

      await this.db.queryPanel(sql, [
        status,
        size || null,
        status === 'completed' || status === 'failed' ? new Date() : null,
        errorMessage || null,
        id
      ])
    } catch (error) {
      Logger.error('Erro ao atualizar status do backup:', error)
    }
  }

  /**
   * Deletar backup
   */
  async deleteBackup(id: number): Promise<boolean> {
    try {
      // Buscar informações do backup
      const backup = await this.findById(id)
      if (!backup) {
        return false
      }

      // Deletar arquivo físico
      const filePath = path.join(this.backupDir, backup.filename)
      try {
        await this.fileService.deleteFile(filePath)
      } catch (error) {
        Logger.warn(`Não foi possível deletar arquivo físico do backup ${id}:`, error)
      }

      // Deletar registro do banco
      const sql = 'DELETE FROM backups WHERE id = ?'
      const result = await this.db.queryPanel(sql, [id]) as any

      return result.affectedRows > 0
    } catch (error) {
      Logger.error('Erro ao deletar backup:', error)
      return false
    }
  }

  /**
   * Limpar backups antigos
   */
  async cleanOldBackups(daysToKeep: number = 30): Promise<number> {
    try {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep)

      // Buscar backups antigos
      const sql = 'SELECT id, filename FROM backups WHERE created_at < ? AND status = "completed"'
      const oldBackups = await this.db.queryPanel(sql, [cutoffDate]) as any[]

      let deletedCount = 0

      for (const backup of oldBackups) {
        if (await this.deleteBackup(backup.id)) {
          deletedCount++
        }
      }

      Logger.info(`${deletedCount} backups antigos removidos`)
      return deletedCount
    } catch (error) {
      Logger.error('Erro ao limpar backups antigos:', error)
      throw error
    }
  }

  /**
   * Obter estatísticas de backups
   */
  async getBackupStats(): Promise<{
    total_backups: number
    total_size: number
    backups_by_status: Record<string, number>
    backups_by_type: Record<string, number>
    recent_backups: BackupInfo[]
  }> {
    try {
      const [totalResult] = await this.db.queryPanel('SELECT COUNT(*) as count FROM backups') as any[]
      const [sizeResult] = await this.db.queryPanel('SELECT SUM(size) as total_size FROM backups WHERE status = "completed"') as any[]

      const statusResult = await this.db.queryPanel('SELECT status, COUNT(*) as count FROM backups GROUP BY status') as any[]
      const typeResult = await this.db.queryPanel('SELECT type, COUNT(*) as count FROM backups GROUP BY type') as any[]

      const backupsByStatus: Record<string, number> = {}
      statusResult.forEach((row: any) => {
        backupsByStatus[row.status] = row.count
      })

      const backupsByType: Record<string, number> = {}
      typeResult.forEach((row: any) => {
        backupsByType[row.type] = row.count
      })

      const recentBackups = await this.findAll(undefined, 10, 0)

      return {
        total_backups: totalResult.count || 0,
        total_size: sizeResult.total_size || 0,
        backups_by_status: backupsByStatus,
        backups_by_type: backupsByType,
        recent_backups: recentBackups
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas de backups:', error)
      return {
        total_backups: 0,
        total_size: 0,
        backups_by_status: {},
        backups_by_type: {},
        recent_backups: []
      }
    }
  }

  /**
   * Download de backup - os backups estão no HestiaCP, não localmente
   * Retorna null pois o download deve ser feito diretamente do HestiaCP
   */
  async getBackupDownloadPath(id: number): Promise<string | null> {
    try {
      const backup = await this.findById(id)

      if (!backup || backup.status !== 'completed') {
        return null
      }

      // Backups estão no HestiaCP, não localmente
      // O download deve ser feito via SSH/SCP do diretório /backup/ do HestiaCP
      // Retornar null indica que o arquivo não está disponível localmente
      return null
    } catch (error) {
      Logger.error('Erro ao obter caminho de download do backup:', error)
      return null
    }
  }

  /**
   * Get backup service metrics and health status
   */
  getMetrics(): any {
    return {
      totalRequests: this.metrics.totalRequests,
      successfulRequests: this.metrics.successfulRequests,
      failedRequests: this.metrics.failedRequests,
      successRate: this.metrics.totalRequests > 0 ?
        (this.metrics.successfulRequests / this.metrics.totalRequests) * 100 : 0,
      errorRate: this.metrics.totalRequests > 0 ?
        (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0,
      averageResponseTime: this.metrics.averageResponseTime,
      circuitBreaker: {
        state: this.circuitBreaker.state,
        failures: this.circuitBreaker.failures,
        failureThreshold: this.circuitBreaker.failureThreshold,
        recoveryTimeout: this.circuitBreaker.recoveryTimeout,
        timeSinceLastFailure: Date.now() - this.circuitBreaker.lastFailureTime
      },
      cache: {
        size: this.cache.size,
        enabled: this.cacheEnabled
      },
      health: {
        status: this.metrics.isHealthy,
        lastCheck: this.metrics.lastHealthCheck
      }
    }
  }

  /**
   * Get backup service alerts
   */
  getAlerts(): any {
    const alerts = {
      critical: [] as string[],
      warnings: [] as string[],
      info: [] as string[]
    }

    if (this.circuitBreaker.state === 'open') {
      alerts.critical.push('Backup circuit breaker is OPEN - service unavailable')
    } else if (this.circuitBreaker.state === 'half-open') {
      alerts.warnings.push('Backup circuit breaker is HALF-OPEN - testing recovery')
    }

    const errorRate = this.metrics.totalRequests > 0 ?
      (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0

    if (errorRate > 50) {
      alerts.critical.push(`High backup error rate: ${errorRate.toFixed(1)}%`)
    } else if (errorRate > 20) {
      alerts.warnings.push(`Elevated backup error rate: ${errorRate.toFixed(1)}%`)
    }

    if (this.metrics.averageResponseTime > 10000) {
      alerts.critical.push(`Slow backup response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    } else if (this.metrics.averageResponseTime > 5000) {
      alerts.warnings.push(`Elevated backup response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    }

    if (!this.metrics.isHealthy) {
      alerts.critical.push('Backup service health check failed')
    }

    return alerts
  }

  /**
   * Clear backup cache
   */
  clearCache(): void {
    this.cache.clear()
    Logger.info('Backup cache cleared')
  }

  /**
   * Test backup service connectivity
   */
  async testConnection(): Promise<any> {
    try {
      await this.db.queryPanel('SELECT 1')
      await this.fileService.ensureDirectory(this.backupDir)
      await this.logService.logAdminAction(1, 'test', 'BackupService connection test')

      return {
        success: true,
        message: 'Backup service is healthy',
        details: {
          database: 'connected',
          filesystem: 'accessible',
          logging: 'functional',
          circuitBreaker: this.circuitBreaker.state,
          metrics: this.getMetrics()
        }
      }
    } catch (error: any) {
      return {
        success: false,
        message: `Backup service test failed: ${error.message}`,
        details: {
          error: error.message,
          circuitBreaker: this.circuitBreaker.state
        }
      }
    }
  }
}
