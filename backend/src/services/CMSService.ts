import Database from '@/config/database'
import { CMS, CMSCreateInput, CMSUpdateInput } from '@/models/CMS'
import Logger from '@/utils/logger'
import path from 'path'
import fs from 'fs/promises'
import crypto from 'crypto'

interface CMSCacheEntry {
  data: any
  timestamp: number
  ttl: number
}

interface CMSMetrics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageResponseTime: number
  lastHealthCheck: Date | null
  isHealthy: boolean
}

interface CMSCircuitBreaker {
  state: 'closed' | 'open' | 'half-open'
  failures: number
  lastFailureTime: number
  successCount: number
  failureThreshold: number
  recoveryTimeout: number
  successThreshold: number
}

enum CMSErrorType {
  DATABASE = 'database',
  FILESYSTEM = 'filesystem',
  VALIDATION = 'validation',
  PROCESSING = 'processing'
}

class CMSError extends Error {
  constructor(
    message: string,
    public type: CMSErrorType,
    public code?: string,
    public originalError?: any
  ) {
    super(message)
    this.name = 'CMSError'
  }
}

export class CMSService {
  private db = Database.getInstance()
  private cache: Map<string, CMSCacheEntry>
  private metrics: CMSMetrics
  private circuitBreaker: CMSCircuitBreaker
  private cacheEnabled: boolean
  private cacheTTL: number

  constructor() {
    this.cache = new Map()
    this.cacheEnabled = process.env.CMS_CACHE_ENABLED !== 'false'
    this.cacheTTL = parseInt(process.env.CMS_CACHE_TTL || '300000') // 5 minutes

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
      failureThreshold: parseInt(process.env.CMS_CIRCUIT_FAILURE_THRESHOLD || '5'),
      recoveryTimeout: parseInt(process.env.CMS_CIRCUIT_RECOVERY_TIMEOUT || '60000'),
      successThreshold: parseInt(process.env.CMS_CIRCUIT_SUCCESS_THRESHOLD || '3')
    }

    // Limpeza periódica do cache
    setInterval(() => this.cleanExpiredCache(), 60000)

    // Health check inicial - DISABLED TEMPORARILY
    // this.performHealthCheck().catch(() => {
    //   Logger.warn('Initial CMS health check failed')
    // })
  }

  /**
   * Validate CMS input data
   */
  private validateCMSInput(data: Partial<CMSCreateInput | CMSUpdateInput>): void {
    if (data.nome && !/^[a-zA-Z0-9\s\-_.]{1,100}$/.test(data.nome)) {
      throw new CMSError('Invalid CMS name format', CMSErrorType.VALIDATION)
    }

    if (data.versao && !/^\d+\.\d+(\.\d+)?$/.test(data.versao)) {
      throw new CMSError('Invalid version format (expected: x.y.z)', CMSErrorType.VALIDATION)
    }

    if (data.tipo && !['php', 'node', 'static'].includes(data.tipo.toLowerCase())) {
      throw new CMSError('Invalid CMS type (must be: php, node, static)', CMSErrorType.VALIDATION)
    }

    if (data.tamanho && !/^\d+\s*(MB|GB|KB)$/i.test(data.tamanho)) {
      throw new CMSError('Invalid size format (expected: 123 MB)', CMSErrorType.VALIDATION)
    }

    if (data.arquivo_path) {
      const allowedExtensions = ['.zip', '.tar.gz', '.tar.bz2']
      const hasValidExtension = allowedExtensions.some(ext =>
        data.arquivo_path!.toLowerCase().endsWith(ext)
      )
      if (!hasValidExtension) {
        throw new CMSError('Invalid file extension (must be: .zip, .tar.gz, .tar.bz2)', CMSErrorType.VALIDATION)
      }
    }
  }

  /**
   * Check circuit breaker state
   */
  private checkCircuitBreaker(): boolean {
    const now = Date.now()

    switch (this.circuitBreaker.state) {
      case 'open':
        if (now - this.circuitBreaker.lastFailureTime > this.circuitBreaker.recoveryTimeout) {
          this.circuitBreaker.state = 'half-open'
          this.circuitBreaker.successCount = 0
          Logger.info('CMS circuit breaker transitioned to half-open state')
          return true
        }
        return false

      case 'half-open':
        return true

      case 'closed':
      default:
        return true
    }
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
            Logger.info('CMS circuit breaker transitioned to closed state')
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
        Logger.warn(`CMS circuit breaker opened after ${this.circuitBreaker.failures} failures`)
      }
    }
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

    // Update rolling average response time
    this.metrics.averageResponseTime =
      (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / this.metrics.totalRequests

    // Update circuit breaker
    this.updateCircuitBreaker(success)
  }

  /**
   * Perform comprehensive health check
   */
  private async performHealthCheck(): Promise<void> {
    try {
      // Test database connectivity
      await this.db.query('SELECT 1')

      // Test file system access
      const cmsDir = path.join(process.cwd(), 'uploads', 'cms')
      await fs.access(cmsDir).catch(async () => {
        // Try to create directory if it doesn't exist
        await fs.mkdir(cmsDir, { recursive: true })
      })

      this.metrics.isHealthy = true
      this.metrics.lastHealthCheck = new Date()
      Logger.debug('CMS health check passed')
    } catch (error) {
      this.metrics.isHealthy = false
      this.metrics.lastHealthCheck = new Date()
      Logger.warn('CMS health check failed:', error)
    }
  }

  /**
   * Define uma CMS como padrão (remove padrão das outras)
   */
  async setAsDefault(id: number): Promise<boolean> {
    try {
      // Primeiro, remove o padrão de todas as CMS
      await this.db.query('UPDATE cms SET is_default = FALSE')

      // Define a CMS selecionada como padrão
      const sql = 'UPDATE cms SET is_default = TRUE, updated_at = NOW() WHERE id = ?'
      await this.db.query(sql, [id])

      // Clear cache after changing default CMS
      this.cache.clear()

      Logger.info(`CMS ${id} definida como padrão`, { service: 'CMSService', method: 'setAsDefault', cmsId: id })
      return true
    } catch (error) {
      Logger.error(`Erro ao definir CMS ${id} como padrão:`, error)
      throw error
    }
  }

  /**
   * Busca CMS padrão
   */
  async getDefault(): Promise<CMS | null> {
    try {
      const sql = `
        SELECT
          id,
          type as tipo,
          name as nome,
          filename as nome_arquivo,
          versao,
          tamanho,
          data_upload,
          status,
          is_default,
          screenshot1 as print1,
          screenshot2 as print2,
          screenshot3 as print3,
          min_plan_id as plano_minimo,
          file_path as arquivo_path,
          config_path,
          config_content,
          is_active as ativo,
          created_at,
          updated_at
        FROM cms
        WHERE is_default = TRUE AND is_active = 1
        LIMIT 1
      `

      const rows = await this.db.query(sql) as any[]

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        tipo: row.tipo,
        nome: row.nome,
        nome_arquivo: row.nome_arquivo,
        versao: row.versao || '1.0',
        tamanho: row.tamanho || '0 MB',
        data_upload: row.data_upload || row.created_at,
        status: row.status || (row.ativo ? 'ativo' : 'inativo'),
        is_default: Boolean(row.is_default),
        print1: row.print1,
        print2: row.print2,
        print3: row.print3,
        plano_minimo: row.plano_minimo,
        arquivo_path: row.arquivo_path,
        config_path: row.config_path,
        config_content: row.config_content,
        runComposerInstall: Boolean(row.run_composer_install),
        ativo: Boolean(row.ativo),
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar CMS padrão:', error)
      throw error
    }
  }

  /**
   * Busca todas as CMS ativas com cache e validação
   */
  async findAll(): Promise<CMS[]> {
    const startTime = Date.now()
    const cacheKey = 'cms:all:active'
    let success = false

    try {
      // Check circuit breaker
      if (!this.checkCircuitBreaker()) {
        throw new CMSError('Circuit breaker is open', CMSErrorType.PROCESSING)
      }

      // Check cache
      const cached = this.getCache(cacheKey)
      if (cached) {
        Logger.debug('CMS cache hit for findAll')
        this.updateMetrics(startTime, true)
        return cached
      }

      const sql = `
        SELECT
          id,
          type as tipo,
          name as nome,
          filename as nome_arquivo,
          versao,
          tamanho,
          data_upload,
          status,
          is_default,
          screenshot1 as print1,
          screenshot2 as print2,
          screenshot3 as print3,
          min_plan_id as plano_minimo,
          file_path as arquivo_path,
          config_path,
          config_content,
          run_composer_install,
          is_active as ativo,
          created_at,
          updated_at
        FROM cms
        WHERE is_active = 1
        ORDER BY name ASC
      `

      const rows = await this.db.query(sql) as any[]

      const cmsList = rows.map(row => ({
        id: row.id,
        tipo: row.tipo,
        nome: row.nome,
        nome_arquivo: row.nome_arquivo,
        versao: row.versao || '1.0',
        tamanho: row.tamanho || '0 MB',
        data_upload: row.data_upload || row.created_at,
        status: row.status || (row.ativo ? 'ativo' : 'inativo'),
        is_default: Boolean(row.is_default),
        print1: row.print1,
        print2: row.print2,
        print3: row.print3,
        plano_minimo: row.plano_minimo,
        arquivo_path: row.arquivo_path,
        config_path: row.config_path,
        config_content: row.config_content,
        runComposerInstall: Boolean(row.run_composer_install),
        ativo: Boolean(row.ativo),
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))

      // Cache result
      this.setCache(cacheKey, cmsList)
      success = true

      Logger.info(`CMS findAll completed: ${cmsList.length} items`, {
        service: 'CMSService',
        method: 'findAll',
        count: cmsList.length,
        cacheHit: false,
        duration: Date.now() - startTime
      })
      return cmsList
    } catch (error: any) {
      Logger.error('Erro ao buscar CMS:', error)
      throw new CMSError(
        `Failed to fetch CMS list: ${error.message}`,
        error.code === 'ER_NO_SUCH_TABLE' ? CMSErrorType.DATABASE : CMSErrorType.PROCESSING,
        error.code,
        error
      )
    } finally {
      this.updateMetrics(startTime, success)
    }
  }

  /**
   * Busca CMS por ID
   */
  async findById(id: number): Promise<CMS | null> {
    try {
      const sql = `
        SELECT
          id,
          type as tipo,
          name as nome,
          filename as nome_arquivo,
          versao,
          tamanho,
          data_upload,
          status,
          is_default,
          screenshot1 as print1,
          screenshot2 as print2,
          screenshot3 as print3,
          min_plan_id as plano_minimo,
          file_path as arquivo_path,
          config_path,
          config_content,
          is_active as ativo,
          created_at,
          updated_at
        FROM cms
        WHERE id = ? AND is_active = 1
      `

      const rows = await this.db.query(sql, [id]) as any[]

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        tipo: row.tipo,
        nome: row.nome,
        nome_arquivo: row.nome_arquivo,
        versao: row.versao || '1.0',
        tamanho: row.tamanho || '0 MB',
        data_upload: row.data_upload || row.created_at,
        status: row.status || (row.ativo ? 'ativo' : 'inativo'),
        is_default: Boolean(row.is_default),
        print1: row.print1,
        print2: row.print2,
        print3: row.print3,
        plano_minimo: row.plano_minimo,
        arquivo_path: row.arquivo_path,
        config_path: row.config_path,
        config_content: row.config_content,
        runComposerInstall: Boolean(row.run_composer_install),
        ativo: Boolean(row.ativo),
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar CMS por ID:', error)
      throw error
    }
  }

  /**
   * Cria uma nova CMS com validação e rollback
   */
  async create(data: CMSCreateInput): Promise<CMS> {
    const startTime = Date.now()
    let success = false

    try {
      // Check circuit breaker
      if (!this.checkCircuitBreaker()) {
        throw new CMSError('Circuit breaker is open', CMSErrorType.PROCESSING)
      }

      // Validate input
      this.validateCMSInput(data)

      // Check if CMS with same name already exists
      const existing = await this.db.query('SELECT id FROM cms WHERE name = ? AND is_active = 1', [data.nome])
      if (existing.length > 0) {
        throw new CMSError('CMS with this name already exists', CMSErrorType.VALIDATION)
      }

      // Validate file exists if path provided
      if (data.arquivo_path) {
        const cmsDir = path.join(process.cwd(), 'uploads', 'cms')
        const filePath = path.join(cmsDir, data.arquivo_path)
        try {
          await fs.access(filePath)
        } catch (error) {
          throw new CMSError(`CMS file not found: ${filePath}`, CMSErrorType.FILESYSTEM)
        }
      }

      const sql = `
        INSERT INTO cms (type, name, filename, versao, tamanho, status, screenshot1, screenshot2, screenshot3,
                        min_plan_id, file_path, config_path, config_content, run_composer_install, is_active, is_default, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, NOW(), NOW())
      `

      const result = await this.db.query(sql, [
        data.tipo,
        data.nome,
        data.nome_arquivo,
        data.versao || '1.0',
        data.tamanho || '0 MB',
        data.status || 'ativo',
        data.print1 || null,
        data.print2 || null,
        data.print3 || null,
        data.plano_minimo,
        data.arquivo_path,
        data.config_path,
        data.config_content,
        data.runComposerInstall || false,
        data.is_default || false
      ]) as any

      const cmsId = result.insertId
      const cms = await this.findById(cmsId) as CMS

      // If this is set as default, remove default from others
      if (data.is_default) {
        await this.setAsDefault(cmsId)
      }

      // Clear cache
      this.cache.clear()

      success = true
      Logger.info(`CMS created successfully: ${cms.nome} (ID: ${cmsId})`)
      return cms
    } catch (error: any) {
      Logger.error('Erro ao criar CMS:', error)

      if (error instanceof CMSError) {
        throw error
      }

      throw new CMSError(
        `Failed to create CMS: ${error.message}`,
        error.code?.startsWith('ER_') ? CMSErrorType.DATABASE : CMSErrorType.PROCESSING,
        error.code,
        error
      )
    } finally {
      this.updateMetrics(startTime, success)
    }
  }

  /**
   * Atualiza uma CMS existente
   */
  async update(id: number, data: CMSUpdateInput): Promise<CMS | null> {
    try {
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (data.tipo !== undefined) {
        updateFields.push('tipo = ?')
        updateValues.push(data.tipo)
      }
      if (data.nome !== undefined) {
        updateFields.push('nome = ?')
        updateValues.push(data.nome)
      }
      if (data.nome_arquivo !== undefined) {
        updateFields.push('nome_arquivo = ?')
        updateValues.push(data.nome_arquivo)
      }
      if (data.print1 !== undefined) {
        updateFields.push('print1 = ?')
        updateValues.push(data.print1)
      }
      if (data.print2 !== undefined) {
        updateFields.push('print2 = ?')
        updateValues.push(data.print2)
      }
      if (data.print3 !== undefined) {
        updateFields.push('print3 = ?')
        updateValues.push(data.print3)
      }
      if (data.plano_minimo !== undefined) {
        updateFields.push('plano_minimo = ?')
        updateValues.push(data.plano_minimo)
      }
      if (data.arquivo_path !== undefined) {
        updateFields.push('arquivo_path = ?')
        updateValues.push(data.arquivo_path)
      }
      if (data.config_path !== undefined) {
        updateFields.push('config_path = ?')
        updateValues.push(data.config_path)
      }
      if (data.config_content !== undefined) {
        updateFields.push('config_content = ?')
        updateValues.push(data.config_content)
      }
      if (data.ativo !== undefined) {
        updateFields.push('ativo = ?')
        updateValues.push(data.ativo ? 1 : 0)
      }
      if (data.status !== undefined) {
        updateFields.push('status = ?')
        updateValues.push(data.status)
      }

      if (updateFields.length === 0) {
        return await this.findById(id)
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `
        UPDATE cms
        SET ${updateFields.join(', ')}
        WHERE id = ?
      `

      await this.db.query(sql, updateValues)

      // Clear cache after update
      this.cache.clear()

      return await this.findById(id)
    } catch (error) {
      Logger.error('Erro ao atualizar CMS:', error)
      throw error
    }
  }

  /**
   * Remove uma CMS (soft delete)
   */
  async delete(id: number): Promise<boolean> {
    try {
      const sql = 'UPDATE cms SET is_active = FALSE, updated_at = NOW() WHERE id = ?'
      const result = await this.db.query(sql, [id]) as any

      // Clear cache after delete
      this.cache.clear()

      return result.affectedRows > 0
    } catch (error) {
      Logger.error('Erro ao remover CMS:', error)
      throw error
    }
  }

  /**
   * Processa o conteúdo da configuração com variáveis
   */
  processConfigContent(configContent: string, variables: Record<string, string>): string {
    let processed = configContent

    // Substituir todas as variáveis {{variable}}
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, 'g')
      processed = processed.replace(regex, value)
    })

    return processed
  }

  /**
   * Verifica se o arquivo da CMS existe
   */
  async checkCMSFile(cms: CMS): Promise<boolean> {
    try {
      const cmsDir = path.join(process.cwd(), 'uploads', 'cms')
      const filePath = path.join(cmsDir, cms.arquivo_path)
      await fs.access(filePath)
      return true
    } catch (error) {
      return false
    }
  }

  /**
   * Busca CMS por tipo e plano mínimo com cache
   */
  async findByTypeAndPlan(tipo: string, planoMinimo: string): Promise<CMS[]> {
    const startTime = Date.now()
    const cacheKey = `cms:type:${tipo}:plan:${planoMinimo}`
    let success = false

    try {
      // Check circuit breaker
      if (!this.checkCircuitBreaker()) {
        throw new CMSError('Circuit breaker is open', CMSErrorType.PROCESSING)
      }

      // Check cache
      const cached = this.getCache(cacheKey)
      if (cached) {
        Logger.debug(`CMS cache hit for type:${tipo} plan:${planoMinimo}`)
        this.updateMetrics(startTime, true)
        return cached
      }

      const sql = `
        SELECT id, tipo, nome, nome_arquivo, versao, tamanho, print1, print2, print3, plano_minimo,
               arquivo_path, config_path, config_content, run_composer_install, ativo, created_at, updated_at
        FROM cms
        WHERE tipo = ? AND plano_minimo <= ? AND ativo = 1
        ORDER BY nome ASC
      `

      const rows = await this.db.query(sql, [tipo, planoMinimo]) as any[]

      const cmsList = rows.map(row => ({
        id: row.id,
        tipo: row.tipo,
        nome: row.nome,
        nome_arquivo: row.nome_arquivo,
        versao: row.versao || '1.0',
        tamanho: row.tamanho || '0 MB',
        print1: row.print1,
        print2: row.print2,
        print3: row.print3,
        plano_minimo: row.plano_minimo,
        arquivo_path: row.arquivo_path,
        config_path: row.config_path,
        config_content: row.config_content,
        runComposerInstall: Boolean(row.run_composer_install),
        ativo: Boolean(row.ativo),
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))

      // Cache result
      this.setCache(cacheKey, cmsList)
      success = true

      Logger.info(`CMS findByTypeAndPlan completed: ${cmsList.length} items for ${tipo}/${planoMinimo}`)
      return cmsList
    } catch (error: any) {
      Logger.error('Erro ao buscar CMS por tipo e plano:', error)
      throw new CMSError(
        `Failed to fetch CMS by type/plan: ${error.message}`,
        error.code === 'ER_NO_SUCH_TABLE' ? CMSErrorType.DATABASE : CMSErrorType.PROCESSING,
        error.code,
        error
      )
    } finally {
      this.updateMetrics(startTime, success)
    }
  }

  /**
   * Get CMS service metrics and health status
   */
  getMetrics(): {
    totalRequests: number
    successfulRequests: number
    failedRequests: number
    successRate: number
    errorRate: number
    averageResponseTime: number
    circuitBreaker: {
      state: string
      failures: number
      failureThreshold: number
      recoveryTimeout: number
      timeSinceLastFailure: number
    }
    cache: {
      size: number
      enabled: boolean
    }
    health: {
      status: boolean
      lastCheck: Date | null
    }
  } {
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
   * Get CMS service alerts
   */
  getAlerts(): {
    critical: string[]
    warnings: string[]
    info: string[]
  } {
    const alerts = {
      critical: [] as string[],
      warnings: [] as string[],
      info: [] as string[]
    }

    // Circuit breaker alerts
    if (this.circuitBreaker.state === 'open') {
      alerts.critical.push('CMS circuit breaker is OPEN - service unavailable')
    } else if (this.circuitBreaker.state === 'half-open') {
      alerts.warnings.push('CMS circuit breaker is HALF-OPEN - testing recovery')
    }

    // Error rate alerts
    const errorRate = this.metrics.totalRequests > 0 ?
      (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0

    if (errorRate > 50) {
      alerts.critical.push(`High CMS error rate: ${errorRate.toFixed(1)}%`)
    } else if (errorRate > 20) {
      alerts.warnings.push(`Elevated CMS error rate: ${errorRate.toFixed(1)}%`)
    }

    // Response time alerts
    if (this.metrics.averageResponseTime > 5000) {
      alerts.critical.push(`Slow CMS response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    } else if (this.metrics.averageResponseTime > 2000) {
      alerts.warnings.push(`Elevated CMS response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    }

    // Health check alerts
    if (!this.metrics.isHealthy) {
      alerts.critical.push('CMS health check failed - service may be degraded')
    }

    // Cache alerts
    if (this.cache.size > 100) {
      alerts.warnings.push(`Large CMS cache size: ${this.cache.size} entries`)
    }

    return alerts
  }

  /**
   * Clear CMS cache
   */
  clearCache(): void {
    this.cache.clear()
    Logger.info('CMS cache cleared')
  }

  /**
   * Test CMS service connectivity and functionality
   */
  async testConnection(): Promise<{
    success: boolean
    message: string
    details?: any
  }> {
    try {
      // Test database connectivity
      await this.db.query('SELECT 1')

      // Test file system
      const cmsDir = path.join(process.cwd(), 'uploads', 'cms')
      await fs.access(cmsDir)

      // Test cache functionality
      if (this.cacheEnabled) {
        this.setCache('test', 'test_value', 1000)
        const cached = this.getCache('test')
        if (cached !== 'test_value') {
          throw new Error('Cache functionality test failed')
        }
      }

      // Test circuit breaker
      const breakerState = this.checkCircuitBreaker()

      return {
        success: true,
        message: 'CMS service is healthy',
        details: {
          database: 'connected',
          filesystem: 'accessible',
          cache: this.cacheEnabled ? 'enabled' : 'disabled',
          circuitBreaker: this.circuitBreaker.state,
          cacheSize: this.cache.size,
          metrics: this.getMetrics()
        }
      }
    } catch (error: any) {
      return {
        success: false,
        message: `CMS service test failed: ${error.message}`,
        details: {
          error: error.message,
          circuitBreaker: this.circuitBreaker.state
        }
      }
    }
  }
}
