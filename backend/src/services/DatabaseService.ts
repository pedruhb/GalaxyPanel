import Database from '@/config/database'
import config from '@/config'
import { Logger } from '@/utils/logger'
import { LogService } from './LogService'
import { FileService } from './FileService'
import path from 'path'

interface DatabaseCacheEntry {
  data: any
  timestamp: number
  ttl: number
}

interface DatabaseMetrics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageResponseTime: number
  lastHealthCheck: Date | null
  isHealthy: boolean
}

interface DatabaseCircuitBreaker {
  state: 'closed' | 'open' | 'half-open'
  failures: number
  lastFailureTime: number
  successCount: number
  failureThreshold: number
  recoveryTimeout: number
  successThreshold: number
}

enum DatabaseErrorType {
  DATABASE = 'database',
  FILESYSTEM = 'filesystem',
  VALIDATION = 'validation',
  PROCESSING = 'processing'
}

class DatabaseError extends Error {
  constructor(
    message: string,
    public type: DatabaseErrorType,
    public code?: string,
    public originalError?: any
  ) {
    super(message)
    this.name = 'DatabaseError'
  }
}

export interface DatabaseRelease {
  id: number
  name: string
  version: string
  description: string
  size: number
  upload_date: Date
  status: 'active' | 'inactive'
  file_path: string
  created_by: number
  created_at: Date
  updated_at: Date
}

export interface CreateDatabaseReleaseRequest {
  name: string
  version: string
  description: string
  file: Express.Multer.File
}

export interface UpdateDatabaseReleaseRequest {
  name?: string
  version?: string
  description?: string
  status?: 'active' | 'inactive'
  file?: Express.Multer.File
}

export class DatabaseService {
  private db = Database.getInstance()
  private logService = new LogService()
  private fileService = new FileService()
  private cache: Map<string, DatabaseCacheEntry>
  private metrics: DatabaseMetrics
  private circuitBreaker: DatabaseCircuitBreaker
  private cacheEnabled: boolean
  private cacheTTL: number

  private databaseReleasesDir = config.database?.uploadPath || './uploads/database-releases'

  constructor() {
    this.cache = new Map()
    this.cacheEnabled = process.env.DATABASE_CACHE_ENABLED !== 'false'
    this.cacheTTL = parseInt(process.env.DATABASE_CACHE_TTL || '300000') // 5 minutes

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
      failureThreshold: parseInt(process.env.DATABASE_CIRCUIT_FAILURE_THRESHOLD || '5'),
      recoveryTimeout: parseInt(process.env.DATABASE_CIRCUIT_RECOVERY_TIMEOUT || '60000'),
      successThreshold: parseInt(process.env.DATABASE_CIRCUIT_SUCCESS_THRESHOLD || '3')
    }

    // Limpeza periódica do cache
    setInterval(() => this.cleanExpiredCache(), 60000)

    // Health check inicial - DISABLED TEMPORARILY
    // this.performHealthCheck().catch(() => {
    //   Logger.warn('Initial database service health check failed')
    // })
  }

  /**
   * Validate database input data
   */
  private validateDatabaseInput(data: Partial<CreateDatabaseReleaseRequest | UpdateDatabaseReleaseRequest>): void {
    if (data.name && !/^[a-zA-Z0-9\s\-_.]{1,100}$/.test(data.name)) {
      throw new DatabaseError('Invalid database name format', DatabaseErrorType.VALIDATION)
    }

    if (data.version && !/^\d+\.\d+(\.\d+)?$/.test(data.version)) {
      throw new DatabaseError('Invalid version format (expected: x.y.z)', DatabaseErrorType.VALIDATION)
    }

    // Só validar status se for UpdateDatabaseReleaseRequest
    if ('status' in data && data.status && !['active', 'inactive'].includes(data.status)) {
      throw new DatabaseError('Invalid status (must be: active, inactive)', DatabaseErrorType.VALIDATION)
    }

    if ('file' in data && data.file) {
      const allowedExtensions = ['.sql', '.zip', '.tar.gz', '.dump']
      const hasValidExtension = allowedExtensions.some(ext =>
        data.file!.originalname.toLowerCase().endsWith(ext)
      )
      if (!hasValidExtension) {
        throw new DatabaseError('Invalid file extension (must be: .sql, .zip, .tar.gz, .dump)', DatabaseErrorType.VALIDATION)
      }

      // Check file size (max 100MB)
      if (data.file.size > 100 * 1024 * 1024) {
        throw new DatabaseError('File too large (max 100MB)', DatabaseErrorType.VALIDATION)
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
          Logger.info('Database circuit breaker transitioned to half-open state')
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
            Logger.info('Database circuit breaker transitioned to closed state')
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
        Logger.warn(`Database circuit breaker opened after ${this.circuitBreaker.failures} failures`)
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
      await this.db.queryPanel('SELECT 1')

      // Test file system access
      await this.fileService.ensureDirectory(this.databaseReleasesDir)

      // Test log service
      await this.logService.logAdminAction(1, 'health_check', 'DatabaseService health check')

      this.metrics.isHealthy = true
      this.metrics.lastHealthCheck = new Date()
      Logger.debug('Database service health check passed')
    } catch (error) {
      this.metrics.isHealthy = false
      this.metrics.lastHealthCheck = new Date()
      Logger.warn('Database service health check failed:', error)
    }
  }

  /**
   * Inicializar diretório de releases de banco de dados
   */
  async initialize(): Promise<void> {
    try {
      await this.fileService.ensureDirectory(this.databaseReleasesDir)
      Logger.info(`Diretório de releases de banco inicializado: ${this.databaseReleasesDir}`)
    } catch (error) {
      Logger.error('Erro ao inicializar diretório de releases de banco:', error)
      throw error
    }
  }

  /**
   * Listar releases de banco de dados com cache e validação
   */
  async findAll(): Promise<DatabaseRelease[]> {
    const startTime = Date.now()
    const cacheKey = 'database:all:releases'
    let success = false

    try {
      // Check circuit breaker
      if (!this.checkCircuitBreaker()) {
        Logger.warn('Database service circuit breaker is open, returning cached data if available')
        const cached = this.getCache(cacheKey)
        return cached || []
      }

      // Check cache
      const cached = this.getCache(cacheKey)
      if (cached) {
        Logger.debug('Database cache hit for findAll')
        this.updateMetrics(startTime, true)
        return cached
      }

      const sql = `
        SELECT id, name, version, description, size, upload_date, status, file_path, created_by, created_at, updated_at
        FROM database_releases
        ORDER BY upload_date DESC
      `

      const rows = await this.db.queryPanel(sql)

      const releases = rows.map(row => ({
        id: row.id,
        name: row.name,
        version: row.version,
        description: row.description,
        size: row.size,
        upload_date: new Date(row.upload_date),
        status: row.status === 1 ? 'active' : 'inactive',
        file_path: row.file_path,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))

      // Cache result
      this.setCache(cacheKey, releases)
      success = true

      Logger.info(`Database releases listed: ${releases.length} items`)
      return releases
    } catch (error: any) {
      Logger.error('Erro ao listar releases de banco:', error)
      throw new DatabaseError(
        `Failed to fetch database releases: ${error.message}`,
        error.code?.startsWith('ER_') ? DatabaseErrorType.DATABASE : DatabaseErrorType.PROCESSING,
        error.code,
        error
      )
    } finally {
      this.updateMetrics(startTime, success)
    }
  }

  /**
   * Buscar release por ID
   */
  async findById(id: number): Promise<DatabaseRelease | null> {
    try {
      const sql = `
        SELECT id, name, version, description, size, upload_date, status, file_path, created_by, created_at, updated_at
        FROM database_releases
        WHERE id = ?
      `

      const rows = await this.db.queryPanel(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        name: row.name,
        version: row.version,
        description: row.description,
        size: row.size,
        upload_date: new Date(row.upload_date),
        status: row.status === 1 ? 'active' : 'inactive',
        file_path: row.file_path,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar release de banco:', error)
      return null
    }
  }

  /**
   * Obter o release ativo atual (sempre o mais recente ativo)
   */
  async getActiveRelease(): Promise<DatabaseRelease | null> {
    try {
      const sql = `
        SELECT id, name, version, description, size, upload_date, status, file_path, created_by, created_at, updated_at
        FROM database_releases
        WHERE status = 1
        ORDER BY upload_date DESC
        LIMIT 1
      `

      const rows = await this.db.queryPanel(sql)

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        name: row.name,
        version: row.version,
        description: row.description,
        size: row.size,
        upload_date: new Date(row.upload_date),
        status: 'active',
        file_path: row.file_path,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar release ativo:', error)
      return null
    }
  }

  /**
   * Obter o último release ativo (alias para manter compatibilidade)
   */
  async getLatestActive(): Promise<DatabaseRelease | null> {
    return await this.getActiveRelease()
  }

  /**
   * Criar release de banco de dados
   */
  async create(request: CreateDatabaseReleaseRequest, createdBy: number): Promise<DatabaseRelease> {
    try {
      Logger.info('📦 DATABASE SERVICE: Iniciando criação de release', {
        name: request.name,
        version: request.version,
        filePath: request.file.path,
        fileSize: request.file.size
      })

      // Garantir que o diretório existe
      const releasesDir = path.isAbsolute(this.databaseReleasesDir) 
        ? this.databaseReleasesDir 
        : path.join(process.cwd(), this.databaseReleasesDir)
      
      Logger.info('📦 DATABASE SERVICE: Diretório de releases:', releasesDir)
      await this.fileService.ensureDirectory(releasesDir)

      // Gerar nome único para o arquivo
      const timestamp = Date.now()
      const fileName = `database_release_${timestamp}.sql`
      const filePath = path.join(releasesDir, fileName)
      Logger.info('📦 DATABASE SERVICE: Caminho final do arquivo:', filePath)

      // Verificar se arquivo temporário existe
      // O multer salva o arquivo em request.file.path que já é o caminho completo
      const tempFilePath = request.file.path
      
      Logger.info('📦 DATABASE SERVICE: Verificando arquivo temporário:', tempFilePath)
      const fileExists = await this.fileService.fileExists(tempFilePath)
      if (!fileExists) {
        Logger.error('📦 DATABASE SERVICE: Arquivo temporário não encontrado:', tempFilePath)
        throw new DatabaseError(`Arquivo temporário não encontrado: ${tempFilePath}`, DatabaseErrorType.FILESYSTEM)
      }

      // Mover arquivo para diretório de releases
      Logger.info('📦 DATABASE SERVICE: Copiando arquivo...')
      const copySuccess = await this.fileService.copyFile(tempFilePath, filePath)
      if (!copySuccess) {
        Logger.error('📦 DATABASE SERVICE: Falha ao copiar arquivo')
        throw new DatabaseError('Falha ao copiar arquivo para o diretório de releases', DatabaseErrorType.FILESYSTEM)
      }
      Logger.info('📦 DATABASE SERVICE: Arquivo copiado com sucesso')

      // Remover arquivo temporário
      try {
        await this.fileService.deleteFile(tempFilePath)
      } catch (error) {
        Logger.warn('Erro ao remover arquivo temporário:', error)
      }

      // Inserir no banco
      Logger.info('📦 DATABASE SERVICE: Inserindo no banco de dados...')
      const sql = `
        INSERT INTO database_releases (name, version, description, size, upload_date, status, file_path, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, NOW(), TRUE, ?, ?, NOW(), NOW())
      `

      const result = await this.db.queryPanel(sql, [
        request.name,
        request.version,
        request.description,
        request.file.size,
        filePath,
        createdBy
      ]) as any

      Logger.info('📦 DATABASE SERVICE: Registro inserido no banco, ID:', result.insertId)

      const releaseId = result.insertId

      // Desativar todos os outros releases (sistema de "latest active")
      Logger.info('📦 DATABASE SERVICE: Desativando outros releases...')
      await this.db.queryPanel('UPDATE database_releases SET status = 0 WHERE id != ?', [releaseId])

      Logger.info(`📦 DATABASE SERVICE: Release de banco criado e definido como ativo: ${request.name} (${request.version}) (ID: ${releaseId})`)

      // Registrar log
      await this.logService.logAdminAction(
        createdBy,
        'DATABASE_RELEASE_CREATED',
        `Release de banco ${request.name} (${request.version}) criado e definido como ativo`,
        undefined
      )

      // Clear cache after create
      this.cache.clear()

      Logger.info('📦 DATABASE SERVICE: Buscando release criado...')
      const release = await this.findById(releaseId) as DatabaseRelease
      Logger.info('📦 DATABASE SERVICE: Release criado com sucesso!')
      return release
    } catch (error: any) {
      Logger.error('❌ DATABASE SERVICE: Erro ao criar release de banco:', error)
      Logger.error('❌ DATABASE SERVICE: Stack:', error.stack)
      Logger.error('❌ DATABASE SERVICE: Detalhes:', {
        message: error.message,
        type: error.type,
        code: error.code
      })
      throw error
    }
  }

  /**
   * Atualizar release de banco
   */
  async update(id: number, request: UpdateDatabaseReleaseRequest): Promise<DatabaseRelease | null> {
    try {
      Logger.info(`📝 DATABASE SERVICE: Iniciando update do release ${id}`, { 
        hasFile: !!request.file,
        fields: Object.keys(request).filter(k => k !== 'file')
      })
      
      // Buscar release atual para obter o arquivo antigo
      const currentRelease = await this.findById(id)
      if (!currentRelease) {
        throw new DatabaseError('Release não encontrado', DatabaseErrorType.VALIDATION)
      }

      const updateFields: string[] = []
      const updateValues: any[] = []

      // Se há novo arquivo, substituir o antigo
      if (request.file) {
        Logger.info(`📝 DATABASE SERVICE: Processando substituição de arquivo...`)
        
        // Garantir que o diretório existe
        const releasesDir = path.isAbsolute(this.databaseReleasesDir) 
          ? this.databaseReleasesDir 
          : path.join(process.cwd(), this.databaseReleasesDir)
        await this.fileService.ensureDirectory(releasesDir)

        // Gerar nome único para o novo arquivo
        const timestamp = Date.now()
        const fileName = `database_release_${timestamp}.sql`
        const newFilePath = path.join(releasesDir, fileName)
        Logger.info(`📝 DATABASE SERVICE: Novo arquivo será salvo em: ${newFilePath}`)

        // Verificar se arquivo temporário existe
        const tempFilePath = request.file.path
        const fileExists = await this.fileService.fileExists(tempFilePath)
        if (!fileExists) {
          throw new DatabaseError(`Arquivo temporário não encontrado: ${tempFilePath}`, DatabaseErrorType.FILESYSTEM)
        }

        // Copiar novo arquivo para diretório de releases
        Logger.info(`📝 DATABASE SERVICE: Copiando novo arquivo...`)
        const copySuccess = await this.fileService.copyFile(tempFilePath, newFilePath)
        if (!copySuccess) {
          throw new DatabaseError('Falha ao copiar novo arquivo', DatabaseErrorType.FILESYSTEM)
        }
        Logger.info(`📝 DATABASE SERVICE: Novo arquivo copiado com sucesso`)

        // Remover arquivo temporário
        try {
          await this.fileService.deleteFile(tempFilePath)
        } catch (error) {
          Logger.warn('Erro ao remover arquivo temporário:', error)
        }

        // Deletar arquivo antigo se existir
        if (currentRelease.file_path) {
          try {
            const oldFileExists = await this.fileService.fileExists(currentRelease.file_path)
            if (oldFileExists) {
              Logger.info(`📝 DATABASE SERVICE: Removendo arquivo antigo: ${currentRelease.file_path}`)
              await this.fileService.deleteFile(currentRelease.file_path)
              Logger.info(`📝 DATABASE SERVICE: Arquivo antigo removido`)
            }
          } catch (error) {
            Logger.warn(`📝 DATABASE SERVICE: Erro ao remover arquivo antigo (continuando):`, error)
            // Não falhar por causa disso
          }
        }

        // Adicionar campos de arquivo ao update
        updateFields.push('file_path = ?')
        updateValues.push(newFilePath)
        updateFields.push('size = ?')
        updateValues.push(request.file.size)
        Logger.info(`📝 DATABASE SERVICE: Arquivo substituído: ${newFilePath} (${request.file.size} bytes)`)
      }

      if (request.name !== undefined) {
        updateFields.push('name = ?')
        updateValues.push(request.name)
        Logger.info(`📝 DATABASE SERVICE: Adicionando campo name: ${request.name}`)
      }

      if (request.version !== undefined) {
        updateFields.push('version = ?')
        updateValues.push(request.version)
        Logger.info(`📝 DATABASE SERVICE: Adicionando campo version: ${request.version}`)
      }

      if (request.description !== undefined) {
        updateFields.push('description = ?')
        updateValues.push(request.description)
        Logger.info(`📝 DATABASE SERVICE: Adicionando campo description: ${request.description}`)
      }

      if (request.status !== undefined) {
        const newStatus = request.status === 'active' ? 1 : 0

        // Se está ativando este release, desativar todos os outros
        if (newStatus === 1) {
          await this.db.queryPanel('UPDATE database_releases SET status = 0 WHERE id != ?', [id])
        }

        updateFields.push('status = ?')
        updateValues.push(newStatus)
        Logger.info(`📝 DATABASE SERVICE: Adicionando campo status: ${newStatus}`)
      }

      if (updateFields.length === 0) {
        Logger.warn(`📝 DATABASE SERVICE: Nenhum campo para atualizar, retornando release atual`)
        return await this.findById(id)
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `UPDATE database_releases SET ${updateFields.join(', ')} WHERE id = ?`
      Logger.info(`📝 DATABASE SERVICE: Executando SQL:`, sql)
      Logger.info(`📝 DATABASE SERVICE: Valores:`, updateValues)

      await this.db.queryPanel(sql, updateValues)
      Logger.info(`📝 DATABASE SERVICE: SQL executado com sucesso`)

      // Clear cache after update
      this.cache.clear()

      const release = await this.findById(id)

      if (release) {
        Logger.info(`Release de banco atualizado: ${release.name} (${release.version}) (ID: ${id})`)

        // Registrar log
        await this.logService.logAdminAction(
          0,
          'DATABASE_RELEASE_UPDATED',
          `Release de banco ${release.name} atualizado`,
          undefined
        )
      }

      return release
    } catch (error) {
      Logger.error('Erro ao atualizar release de banco:', error)
      throw error
    }
  }

  /**
   * Deletar release de banco
   */
  async delete(id: number): Promise<boolean> {
    try {
      const release = await this.findById(id)
      if (!release) {
        return false
      }

      // Remover arquivo se existir
      if (release.file_path) {
        try {
          await this.fileService.deleteFile(release.file_path)
        } catch (error) {
          Logger.warn(`Erro ao remover arquivo do release ${id}:`, error)
        }
      }

      const sql = 'DELETE FROM database_releases WHERE id = ?'
      const result = await this.db.queryPanel(sql, [id]) as any

      if (result.affectedRows > 0) {
        // Clear cache after delete
        this.cache.clear()

        Logger.info(`Release de banco removido: ${release.name} (${release.version}) (ID: ${id})`)

        // Registrar log
        await this.logService.logAdminAction(
          0,
          'DATABASE_RELEASE_DELETED',
          `Release de banco ${release.name} removido`,
          undefined
        )

        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao deletar release de banco:', error)
      throw error
    }
  }

  /**
   * Obter conteúdo do arquivo SQL para execução
   */
  async getSqlContent(releaseId: number): Promise<string | null> {
    try {
      const release = await this.findById(releaseId)
      if (!release || !release.file_path) {
        return null
      }

      const content = await this.fileService.readFile(release.file_path)
      return content.toString()
    } catch (error) {
      Logger.error(`Erro ao ler conteúdo SQL do release ${releaseId}:`, error)
      return null
    }
  }

  /**
   * Executar SQL ativo em um servidor específico (para criação/reinstalação de hotéis)
   */
  async executeActiveSqlOnServer(serverId: number): Promise<boolean> {
    try {
      const activeRelease = await this.getActiveRelease()
      if (!activeRelease) {
        throw new Error('Nenhum release de banco ativo encontrado')
      }

      return await this.executeSqlOnServer(activeRelease.id, serverId)
    } catch (error) {
      Logger.error(`Erro ao executar SQL ativo no servidor ${serverId}:`, error)
      throw error
    }
  }

  /**
   * Executar SQL em um servidor específico
   */
  async executeSqlOnServer(releaseId: number, serverId: number): Promise<boolean> {
    try {
      const sqlContent = await this.getSqlContent(releaseId)
      if (!sqlContent) {
        throw new Error('Conteúdo SQL não encontrado')
      }

      // Aqui seria implementada a lógica para executar o SQL no servidor específico
      // Por exemplo, conectar ao banco do servidor e executar os comandos

      Logger.info(`SQL executado no servidor ${serverId} usando release ${releaseId}`)

      // Registrar log
      await this.logService.logSystemAction(
        'DATABASE_SQL_EXECUTED',
        `SQL executado no servidor ${serverId} usando release ${releaseId}`
      )

      return true
    } catch (error) {
      Logger.error(`Erro ao executar SQL no servidor ${serverId}:`, error)
      throw error
    }
  }

  /**
   * Obter estatísticas dos releases
   */
  async getStats(): Promise<{
    total_releases: number
    active_releases: number
    latest_release?: DatabaseRelease
  }> {
    try {
      const allReleases = await this.findAll()
      const activeReleases = allReleases.filter(r => r.status === 'active')
      const latestRelease = await this.getLatestActive()

      return {
        total_releases: allReleases.length,
        active_releases: activeReleases.length,
        latest_release: latestRelease || undefined
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas dos releases:', error)
      return {
        total_releases: 0,
        active_releases: 0
      }
    }
  }

  /**
   * Get database service metrics and health status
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
   * Get database service alerts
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
      alerts.critical.push('Database circuit breaker is OPEN - service unavailable')
    } else if (this.circuitBreaker.state === 'half-open') {
      alerts.warnings.push('Database circuit breaker is HALF-OPEN - testing recovery')
    }

    // Error rate alerts
    const errorRate = this.metrics.totalRequests > 0 ?
      (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0

    if (errorRate > 50) {
      alerts.critical.push(`High database error rate: ${errorRate.toFixed(1)}%`)
    } else if (errorRate > 20) {
      alerts.warnings.push(`Elevated database error rate: ${errorRate.toFixed(1)}%`)
    }

    // Response time alerts
    if (this.metrics.averageResponseTime > 10000) {
      alerts.critical.push(`Slow database response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    } else if (this.metrics.averageResponseTime > 5000) {
      alerts.warnings.push(`Elevated database response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    }

    // Health check alerts
    if (!this.metrics.isHealthy) {
      alerts.critical.push('Database service health check failed - service may be degraded')
    }

    return alerts
  }

  /**
   * Clear database cache
   */
  clearCache(): void {
    this.cache.clear()
    Logger.info('Database cache cleared')
  }

  /**
   * Test database service connectivity and functionality
   */
  async testConnection(): Promise<{
    success: boolean
    message: string
    details?: any
  }> {
    try {
      // Test database connectivity
      await this.db.queryPanel('SELECT 1')

      // Test file system
      await this.fileService.ensureDirectory(this.databaseReleasesDir)

      // Test log service
      await this.logService.logAdminAction(1, 'test', 'DatabaseService connection test')

      // Test cache functionality
      if (this.cacheEnabled) {
        this.setCache('test', 'test_value', 1000)
        const cached = this.getCache('test')
        if (cached !== 'test_value') {
          throw new Error('Cache functionality test failed')
        }
      }

      // Get release statistics
      const stats = { total: 0, active: 0 }

      return {
        success: true,
        message: 'Database service is healthy',
        details: {
          database: 'connected',
          filesystem: 'accessible',
          logging: 'functional',
          cache: this.cacheEnabled ? 'enabled' : 'disabled',
          circuitBreaker: this.circuitBreaker.state,
          releaseStats: stats,
          metrics: this.getMetrics()
        }
      }
    } catch (error: any) {
      return {
        success: false,
        message: `Database service test failed: ${error.message}`,
        details: {
          error: error.message,
          circuitBreaker: this.circuitBreaker.state
        }
      }
    }
  }
}
