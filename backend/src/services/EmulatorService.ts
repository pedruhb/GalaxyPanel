import { EmulatorInstance, EmulatorConfig } from '@/types'
import { Logger } from '@/utils/logger'
import Database from '@/config/database'
import { LinuxProcessService } from './LinuxProcessService'
import { FileService } from './FileService'
import path from 'path'
import * as fs from 'fs/promises'
import * as net from 'net'

interface ServerPlanInfo {
  emulator_ram: number
  disk_space: number
  plan_name: string
  vcores: number
}

interface EmulatorCacheEntry {
  data: any
  timestamp: number
  ttl: number
}

interface EmulatorMetrics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageResponseTime: number
  lastHealthCheck: Date | null
  isHealthy: boolean
}

interface EmulatorCircuitBreaker {
  state: 'closed' | 'open' | 'half-open'
  failures: number
  lastFailureTime: number
  successCount: number
  failureThreshold: number
  recoveryTimeout: number
  successThreshold: number
}

enum EmulatorErrorType {
  DATABASE = 'database',
  FILESYSTEM = 'filesystem',
  PROCESS = 'process',
  CONFIGURATION = 'configuration',
  VALIDATION = 'validation'
}

class EmulatorError extends Error {
  constructor(
    message: string,
    public type: EmulatorErrorType,
    public code?: string,
    public originalError?: any
  ) {
    super(message)
    this.name = 'EmulatorError'
  }
}

export class EmulatorService {
  private db = Database.getInstance()
  private linuxService = new LinuxProcessService()
  private fileService = new FileService()
  private emulatorDir = '/home/emulator'
  private cache: Map<string, EmulatorCacheEntry>
  private metrics: EmulatorMetrics
  private circuitBreaker: EmulatorCircuitBreaker
  private cacheEnabled: boolean
  private cacheTTL: number

  constructor() {
    this.cache = new Map()
    this.cacheEnabled = process.env.EMULATOR_CACHE_ENABLED !== 'false'
    this.cacheTTL = parseInt(process.env.EMULATOR_CACHE_TTL || '60000') // 1 minute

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
      failureThreshold: parseInt(process.env.EMULATOR_CIRCUIT_FAILURE_THRESHOLD || '5'),
      recoveryTimeout: parseInt(process.env.EMULATOR_CIRCUIT_RECOVERY_TIMEOUT || '30000'),
      successThreshold: parseInt(process.env.EMULATOR_CIRCUIT_SUCCESS_THRESHOLD || '2')
    }

    // Limpeza periódica do cache
    setInterval(() => this.cleanExpiredCache(), 30000)

    // Health check inicial - DISABLED TEMPORARILY
    // this.performHealthCheck().catch(() => {
    //   Logger.warn('Initial emulator health check failed')
    // })
  }

  /**
   * Validate emulator input data
   */
  private validateEmulatorInput(type: 'username' | 'serverId' | 'config', value: any): void {
    switch (type) {
      case 'username':
        if (!/^[a-zA-Z0-9_-]{1,32}$/.test(value)) {
          throw new EmulatorError('Invalid username format', EmulatorErrorType.VALIDATION)
        }
        break

      case 'serverId':
        if (!Number.isInteger(value) || value <= 0) {
          throw new EmulatorError('Invalid server ID', EmulatorErrorType.VALIDATION)
        }
        break

      case 'config':
        if (!value || typeof value !== 'object') {
          throw new EmulatorError('Invalid configuration object', EmulatorErrorType.VALIDATION)
        }
        // Validate required config fields
        const requiredFields = ['database', 'game', 'hotel_name']
        for (const field of requiredFields) {
          if (!value[field]) {
            throw new EmulatorError(`Missing required config field: ${field}`, EmulatorErrorType.VALIDATION)
          }
        }
        break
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
          Logger.info('Emulator circuit breaker transitioned to half-open state')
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
            Logger.info('Emulator circuit breaker transitioned to closed state')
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
        Logger.warn(`Emulator circuit breaker opened after ${this.circuitBreaker.failures} failures`)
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
      await this.db.queryPanel('SELECT 1 FROM emulator_instances LIMIT 1').catch(() => {
        // Table might not exist yet, that's ok
      })

      // Test file system access
      const emulatorBaseDir = path.join(process.cwd(), 'emulators')
      await fs.access(emulatorBaseDir).catch(async () => {
        // Try to create directory if it doesn't exist
        await fs.mkdir(emulatorBaseDir, { recursive: true })
      })

      // Test Linux process service
      await this.linuxService.listProcesses().catch(() => {
        Logger.warn('Linux process service health check failed')
      })

      this.metrics.isHealthy = true
      this.metrics.lastHealthCheck = new Date()
      Logger.debug('Emulator health check passed')
    } catch (error) {
      this.metrics.isHealthy = false
      this.metrics.lastHealthCheck = new Date()
      Logger.warn('Emulator health check failed:', error)
    }
  }

  /**
   * Cria uma nova instância de emulador com validação e circuit breaker
   */
  async createInstance(serverId: number, username: string): Promise<EmulatorInstance> {
    const startTime = Date.now()
    let success = false

    try {
      Logger.info(`Criando instância de emulador para servidor ${serverId}`)

      // Check circuit breaker
      if (!this.checkCircuitBreaker()) {
        throw new EmulatorError('Circuit breaker is open', EmulatorErrorType.PROCESS)
      }

      // Validate inputs
      this.validateEmulatorInput('serverId', serverId)
      this.validateEmulatorInput('username', username)

      // Verifica se já existe (com cache)
      const existing = await this.findByServerId(serverId)
      if (existing) {
        throw new EmulatorError('Instância de emulador já existe para este servidor', EmulatorErrorType.VALIDATION)
      }

      // Verifica se o servidor existe
      const serverCheck = await this.db.queryPanel('SELECT id FROM servers WHERE id = ?', [serverId])
      if (serverCheck.length === 0) {
        throw new EmulatorError('Servidor não encontrado', EmulatorErrorType.VALIDATION)
      }

      // Estrutura: /emulator/default e /emulator/clients/{username}
      const emulatorBaseDir = path.join(process.cwd(), 'emulator')
      const defaultDir = path.join(emulatorBaseDir, 'default')
      const clientsDir = path.join(emulatorBaseDir, 'clients')
      const emulatorDir = path.join(clientsDir, username)

      // Verificar e criar estrutura de diretórios se necessário
      Logger.info(`Verificando estrutura de diretórios do emulador...`)

      // Verificar se o diretório base existe
      try {
        await fs.access(emulatorBaseDir)
      } catch (error) {
        Logger.info(`Criando diretório base do emulador: ${emulatorBaseDir}`)
        await this.fileService.createDirectory(emulatorBaseDir)
      }

      // Verificar se o diretório default existe (obrigatório)
      let defaultExists = false
      try {
        await fs.access(defaultDir)
        defaultExists = true
        Logger.info(`✅ Diretório default encontrado: ${defaultDir}`)
      } catch (error) {
        Logger.warn(`⚠️ Diretório default do emulador não encontrado: ${defaultDir}`)
        Logger.info(`Criando diretório default...`)
        await this.fileService.createDirectory(defaultDir)
        Logger.warn(`⚠️ ATENÇÃO: A pasta ${defaultDir} foi criada, mas está vazia. Adicione os arquivos do emulador antes de criar hotéis.`)
      }

      // Criar diretório do cliente se não existir
      try {
        await fs.access(clientsDir)
      } catch (error) {
        Logger.info(`Criando diretório de clientes: ${clientsDir}`)
        await this.fileService.createDirectory(clientsDir)
      }

      // Criar diretório do cliente específico
      try {
        await this.fileService.createDirectory(emulatorDir)
        Logger.info(`✅ Diretório do cliente criado: ${emulatorDir}`)
      } catch (error) {
        throw new EmulatorError(
          `Falha ao criar diretório do emulador do cliente: ${emulatorDir}`,
          EmulatorErrorType.FILESYSTEM,
          undefined,
          error
        )
      }

      // Copiar todo conteúdo de default para clients/{username} se default existe e não está vazio
      if (defaultExists) {
        try {
          const defaultFiles = await fs.readdir(defaultDir)
          if (defaultFiles.length === 0) {
            Logger.warn(`⚠️ Diretório default está vazio. Nenhum arquivo será copiado.`)
          } else {
            Logger.info(`Copiando ${defaultFiles.length} item(ns) de ${defaultDir} para ${emulatorDir}`)
            await this.copyDirectoryRecursive(defaultDir, emulatorDir)
            Logger.info(`✅ Arquivos copiados com sucesso`)
          }
        } catch (copyError) {
          Logger.error(`❌ Erro ao copiar arquivos de default:`, copyError)
          // Não falhar a criação, mas logar o erro
        }
      } else {
        Logger.warn(`⚠️ Diretório default não existe ou está vazio. Emulador será criado sem arquivos base.`)
      }

      const instance: Partial<EmulatorInstance> = {
        server_id: serverId,
        username,
        status: 'stopped',
        screen_name: `emu_${username}`,
        config_path: path.join(emulatorDir, 'config.ini'),
        log_file: path.join(emulatorDir, 'logging', 'debug.txt'),
        created_at: new Date(),
        updated_at: new Date()
      }

      // Copiar todo conteúdo de default para clients/{username} se ainda não foi copiado
      try {
        const defaultExists = await this.fileService.exists(defaultDir)
        if (defaultExists) {
          Logger.info(`Copiando arquivos de ${defaultDir} para ${emulatorDir}`)
          await this.copyDirectoryRecursive(defaultDir, emulatorDir)
          Logger.info(`Arquivos copiados com sucesso para ${emulatorDir}`)
        } else {
          Logger.warn(`Diretório default não encontrado em ${defaultDir}. A pasta será criada, mas você precisa adicionar os arquivos do emulador.`)
        }
      } catch (copyError) {
        Logger.error(`Erro ao copiar arquivos de default:`, copyError)
        // Não falhar a criação por causa disso, mas logar o erro
      }

      // Insere no banco com rollback em caso de erro
      let instanceId: number
      try {
        const sql = `
          INSERT INTO emulator_instances
          (server_id, username, status, screen_name, config_path, log_file, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `

        const result = await this.db.queryPanel(sql, [
          instance.server_id,
          instance.username,
          instance.status,
          instance.screen_name,
          instance.config_path,
          instance.log_file,
          instance.created_at,
          instance.updated_at
        ]) as any

        instanceId = result.insertId
        if (!instanceId || typeof instanceId !== 'number' || instanceId <= 0) {
          throw new Error('Falha ao obter ID da instância de emulador criada')
        }
        instance.id = instanceId
      } catch (error) {
        // Rollback: remove diretório criado
        try {
          await fs.rm(emulatorDir, { recursive: true, force: true })
        } catch (cleanupError) {
          Logger.warn('Falha ao fazer rollback do diretório:', cleanupError)
        }
        throw error
      }

      // Clear cache
      this.cache.clear()

      success = true
      Logger.info(`Instância de emulador criada: ${instanceId}`)
      return instance as EmulatorInstance
    } catch (error: any) {
      Logger.error('Erro ao criar instância de emulador:', error)

      if (error instanceof EmulatorError) {
        throw error
      }

      throw new EmulatorError(
        `Failed to create emulator instance: ${error.message}`,
        error.code?.startsWith('ER_') ? EmulatorErrorType.DATABASE : EmulatorErrorType.PROCESS,
        error.code,
        error
      )
    } finally {
      this.updateMetrics(startTime, success)
    }
  }

  /**
   * Copia diretório recursivamente
   */
  private async copyDirectoryRecursive(source: string, dest: string): Promise<void> {
    try {
      // Criar diretório de destino
      await this.fileService.createDirectory(dest)

      // Ler conteúdo do diretório fonte
      const entries = await fs.readdir(source, { withFileTypes: true })

      for (const entry of entries) {
        const sourcePath = path.join(source, entry.name)
        const destPath = path.join(dest, entry.name)

        if (entry.isDirectory()) {
          // Se é diretório, copiar recursivamente
          await this.copyDirectoryRecursive(sourcePath, destPath)
        } else {
          // Se é arquivo, copiar
          await this.fileService.copy(sourcePath, destPath)
        }
      }
    } catch (error) {
      Logger.error(`Erro ao copiar diretório ${source} para ${dest}:`, error)
      throw error
    }
  }

  /**
   * Copia arquivos base do emulador
   */
  async copyEmulatorFiles(instance: EmulatorInstance, basePath: string): Promise<boolean> {
    try {
      Logger.info(`Copiando arquivos base para ${instance.username}`)

      const emulatorDir = path.dirname(instance.config_path)

      // Arquivos essenciais
      const essentialFiles = [
        'Habbo.jar',
        'allandesign.ini',
        'Arcturus.exe',
        'run.bat'
      ]

      for (const file of essentialFiles) {
        const source = path.join(basePath, file)
        const dest = path.join(emulatorDir, file)

        if (await this.fileService.exists(source)) {
          await this.fileService.copy(source, dest)
        }
      }

      // Copia plugins
      const pluginsSource = path.join(basePath, 'plugins')
      const pluginsDest = path.join(emulatorDir, 'plugins')

      if (await this.fileService.exists(pluginsSource)) {
        await this.fileService.createDirectory(pluginsDest)

        const pluginFiles = await this.fileService.listDirectory(pluginsSource)
        for (const file of pluginFiles) {
          const source = path.join(pluginsSource, file)
          const dest = path.join(pluginsDest, file)
          await this.fileService.copy(source, dest)
        }
      }

      // Copia SSL se existir
      const sslSource = path.join(basePath, 'ssl')
      const sslDest = path.join(emulatorDir, 'ssl')

      if (await this.fileService.exists(sslSource)) {
        await this.fileService.createDirectory(sslDest)

        const sslFiles = await this.fileService.listDirectory(sslSource)
        for (const file of sslFiles) {
          const source = path.join(sslSource, file)
          const dest = path.join(sslDest, file)
          await this.fileService.copy(source, dest)
        }
      }

      Logger.info(`Arquivos base copiados para ${instance.username}`)
      return true
    } catch (error) {
      Logger.error(`Erro ao copiar arquivos base para ${instance.username}:`, error)
      return false
    }
  }

  /**
   * Gera configuração do emulador
   */
  async generateConfig(instance: EmulatorInstance): Promise<boolean> {
    try {
      Logger.info(`Gerando configuração para ${instance.username}`)

      // Busca dados do servidor
      const serverSql = `
        SELECT s.*, p.disk_space
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        WHERE s.id = ?
      `
      const serverRows = await this.db.queryPanel(serverSql, [instance.server_id])
      const server = serverRows[0]

      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      const config: EmulatorConfig = {
        database: {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '3306'),
          name: `${server.username}_h`,
          username: `${server.username}_h`,
          password: server.password
        },
        game: {
          host: process.env.EMULATOR_IP || '0.0.0.0',
          port: server.tcp_port,
          maxConnections: 1000
        },
        mus: {
          host: process.env.EMULATOR_IP || '0.0.0.0',
          port: server.mus_port,
          enabled: true
        },
        nitro: {
          host: process.env.EMULATOR_IP || '0.0.0.0',
          port: server.nitro_port
        },
        hotel_name: server.hotel_name,
        hotel_url: server.hotel_url,
        max_users: 1000,
        max_rooms: 500
      }

      const configContent = this.buildConfigFile(config)

      // Escreve arquivo de configuração
      await fs.writeFile(instance.config_path, configContent, 'utf8')

      // Atualiza porta Nitro no banco do hotel
      await this.updateNitroPort(server.id, server.nitro_port)

      Logger.info(`Configuração gerada para ${instance.username}`)
      return true
    } catch (error) {
      Logger.error(`Erro ao gerar configuração para ${instance.username}:`, error)
      return false
    }
  }

  /**
   * Inicia o emulador
   */
  async startEmulator(instance: EmulatorInstance | number): Promise<boolean> {
    if (typeof instance === 'number') {
      const server = await this.db.queryPanel('SELECT * FROM servers WHERE id = ?', [instance])
      if (server.length === 0) return false
      const serverData = server[0]
      instance = {
        id: serverData.id,
        server_id: serverData.id,
        username: serverData.username,
        status: 'stopped'
      } as EmulatorInstance
    }
    try {
      Logger.info(`Iniciando emulador para ${instance.username}`)

      await this.updateStatus(instance.id, 'starting')

      // Obter informações do servidor e plano para configurar a RAM e vCores
      const serverInfo = await this.getServerPlanInfo(instance.server_id)
      const memoryMB = serverInfo?.emulator_ram || 256 // RAM em MB, padrão 256MB
      const vcores = serverInfo?.vcores || 1 // vCores, padrão 1

      const emulatorDir = path.dirname(instance.config_path)
      const javaCommand = `java -Xms${memoryMB}m -Xmx${memoryMB}m -XX:ParallelGCThreads=${vcores} -Dfile.encoding=UTF-8 -jar Habbo.jar`

      const success = await this.linuxService.startScreenSession(
        instance.screen_name,
        javaCommand,
        emulatorDir
      )

      if (success) {
        await this.updateStatus(instance.id, 'running')
        await this.updateStartedAt(instance.id)

        Logger.info(`Emulador iniciado para ${instance.username}`)
        return true
      } else {
        await this.updateStatus(instance.id, 'error', 'Falha ao iniciar')
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao iniciar emulador para ${instance.username}:`, error)
      await this.updateStatus(instance.id, 'error', error.message)
      return false
    }
  }

  /**
   * Para o emulador
   */
  async stopEmulator(instance: EmulatorInstance | number): Promise<boolean> {
    if (typeof instance === 'number') {
      const server = await this.db.queryPanel('SELECT * FROM servers WHERE id = ?', [instance])
      if (server.length === 0) return false
      const serverData = server[0]
      instance = {
        id: serverData.id,
        server_id: serverData.id,
        username: serverData.username,
        status: 'running'
      } as EmulatorInstance
    }
    try {
      Logger.info(`Parando emulador para ${instance.username}`)

      await this.updateStatus(instance.id, 'stopping')

      const success = await this.linuxService.stopScreenSession(instance.screen_name)

      if (success) {
        await this.updateStatus(instance.id, 'stopped')
        await this.updateStoppedAt(instance.id)

        Logger.info(`Emulador parado para ${instance.username}`)
        return true
      } else {
        await this.updateStatus(instance.id, 'error', 'Falha ao parar')
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao parar emulador para ${instance.username}:`, error)
      await this.updateStatus(instance.id, 'error', error.message)
      return false
    }
  }

  /**
   * Reinicia o emulador
   */
  async restartEmulator(instance: EmulatorInstance): Promise<boolean> {
    const stopped = await this.stopEmulator(instance)
    if (!stopped) {
      return false
    }

    // Pequena pausa
    await new Promise(resolve => setTimeout(resolve, 2000))

    return await this.startEmulator(instance)
  }

  /**
   * Obtém status do emulador
   */
  async getStatus(instance: EmulatorInstance): Promise<string> {
    const sessionExists = await this.linuxService.screenSessionExists(instance.screen_name)

    if (!sessionExists) {
      if (instance.status !== 'stopped') {
        await this.updateStatus(instance.id, 'stopped')
      }
      return 'stopped'
    }

    return instance.status
  }

  /**
   * Obtém logs do emulador
   */
  async getLogs(instance: EmulatorInstance, lines: number = 100): Promise<string> {
    try {
      return await this.linuxService.getScreenOutput(instance.screen_name, lines)
    } catch (error) {
      Logger.error(`Erro ao obter logs de ${instance.username}:`, error)
      return ''
    }
  }

  /**
   * Envia comando para o emulador
   */
  async sendCommand(instance: EmulatorInstance, command: string): Promise<boolean> {
    try {
      return await this.linuxService.sendCommandToScreen(instance.screen_name, command)
    } catch (error) {
      Logger.error(`Erro ao enviar comando para ${instance.username}:`, error)
      return false
    }
  }

  /**
   * Lista plugins do emulador
   */
  async listPlugins(instance: EmulatorInstance): Promise<string[]> {
    try {
      return await this.fileService.listDirectory(path.join(this.emulatorDir, 'plugins'))
    } catch (error) {
      Logger.error(`Erro ao listar plugins de ${instance.username}:`, error)
      return []
    }
  }

  /**
   * Remove instância de emulador
   */
  async removeInstance(instance: EmulatorInstance): Promise<boolean> {
    try {
      Logger.info(`Removendo instância de emulador para ${instance.username}`)

      // Para o emulador se estiver rodando
      if (instance.status === 'running') {
        await this.stopEmulator(instance)
      }

      // Remove arquivos
      const emulatorDir = path.dirname(instance.config_path)
      await this.fileService.removeDirectory(emulatorDir)

      // Remove do banco
      const sql = 'DELETE FROM emulator_instances WHERE id = ?'
      await this.db.queryPanel(sql, [instance.id])

      Logger.info(`Instância de emulador removida: ${instance.username}`)
      return true
    } catch (error) {
      Logger.error(`Erro ao remover instância de emulador ${instance.username}:`, error)
      return false
    }
  }

  /**
   * Busca instância por servidor ID
   */
  async findByServerId(serverId: number): Promise<EmulatorInstance | null> {
    try {
      const sql = 'SELECT * FROM emulator_instances WHERE server_id = ?'
      const rows = await this.db.queryPanel(sql, [serverId])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        server_id: row.server_id,
        username: row.username,
        status: row.status,
        screen_name: row.screen_name,
        config_path: row.config_path,
        log_file: row.log_file,
        pid: row.pid,
        started_at: row.started_at ? new Date(row.started_at) : undefined,
        stopped_at: row.stopped_at ? new Date(row.stopped_at) : undefined,
        last_error: row.last_error,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar instância por servidor ID:', error)
      return null
    }
  }

  /**
   * Lista todas as instâncias
   */
  async findAll(): Promise<EmulatorInstance[]> {
    try {
      const sql = 'SELECT * FROM emulator_instances ORDER BY created_at DESC'
      const rows = await this.db.queryPanel(sql)

      return rows.map(row => ({
        id: row.id,
        server_id: row.server_id,
        username: row.username,
        status: row.status,
        screen_name: row.screen_name,
        config_path: row.config_path,
        log_file: row.log_file,
        pid: row.pid,
        started_at: row.started_at ? new Date(row.started_at) : undefined,
        stopped_at: row.stopped_at ? new Date(row.stopped_at) : undefined,
        last_error: row.last_error,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))
    } catch (error) {
      Logger.error('Erro ao listar instâncias:', error)
      return []
    }
  }

  /**
   * Atualiza status da instância
   */
  private async updateStatus(id: number, status: EmulatorInstance['status'], error?: string): Promise<void> {
    const sql = 'UPDATE emulator_instances SET status = ?, last_error = ?, updated_at = NOW() WHERE id = ?'
    await this.db.queryPanel(sql, [status, error || null, id])
  }

  /**
   * Atualiza data de início
   */
  private async updateStartedAt(id: number): Promise<void> {
    const sql = 'UPDATE emulator_instances SET started_at = NOW() WHERE id = ?'
    await this.db.queryPanel(sql, [id])
  }

  /**
   * Atualiza data de parada
   */
  private async updateStoppedAt(id: number): Promise<void> {
    const sql = 'UPDATE emulator_instances SET stopped_at = NOW() WHERE id = ?'
    await this.db.queryPanel(sql, [id])
  }

  /**
   * Atualiza porta Nitro no banco do hotel
   */
  private async updateNitroPort(serverId: number, nitroPort: number): Promise<void> {
    try {
      // Busca dados do servidor para conectar no banco do hotel
      const serverSql = 'SELECT username, password FROM servers WHERE id = ?'
      const serverRows = await this.db.queryPanel(serverSql, [serverId])
      const server = serverRows[0]

      if (!server) {
        return
      }

      // Conecta no banco do hotel e atualiza
      const hotelDbConfig = {
        host: process.env.DB_HOST || 'localhost',
        user: `${server.username}_h`,
        password: server.password,
        database: `${server.username}_h`
      }

      const mysql = require('mysql2/promise')
      const connection = await mysql.createConnection(hotelDbConfig)

      const updateSql = "UPDATE emulator_settings SET `value` = ? WHERE `key` = 'ws.nitro.port'"
      await connection.execute(updateSql, [nitroPort.toString()])

      await connection.end()
    } catch (error) {
      Logger.error('Erro ao atualizar porta Nitro:', error)
    }
  }

  /**
   * Obtém informações do plano do servidor (RAM, espaço, etc.)
   */
  private async getServerPlanInfo(serverId: number): Promise<ServerPlanInfo | null> {
    try {
      const sql = `
        SELECT
          COALESCE(p.emulator_ram, 256) as emulator_ram,
          COALESCE(p.disk_space, 1024) as disk_space,
          COALESCE(p.name, p.name) as plan_name,
          COALESCE(p.vcores, 1) as vcores
        FROM servers s
        LEFT JOIN plans p ON s.plan_id = p.id
        WHERE s.id = ?
      `

      const rows = await this.db.queryPanel(sql, [serverId])

      if (rows.length === 0) {
        Logger.warn(`Servidor ${serverId} não encontrado para obter informações do plano`)
        return null
      }

      return {
        emulator_ram: parseInt(rows[0].emulator_ram) || 256,
        disk_space: parseInt(rows[0].disk_space) || 1024,
        plan_name: rows[0].plan_name || 'Default Plan',
        vcores: parseInt(rows[0].vcores) || 1
      }
    } catch (error) {
      Logger.error(`Erro ao obter informações do plano para servidor ${serverId}:`, error)
      return null
    }
  }

  /**
   * Reconfigura o emulador após mudança de senha
   */
  async reconfigureAfterPasswordChange(serverId: number, newPassword: string): Promise<boolean> {
    try {
      Logger.info(`Reconfigurando emulador após mudança de senha para servidor ${serverId}`)

      // Buscar instância do emulador
      const instance = await this.findByServerId(serverId)
      if (!instance) {
        Logger.warn(`Instância do emulador não encontrada para servidor ${serverId}`)
        return false
      }

      // Atualizar senha no banco de dados do servidor
      const updateSql = 'UPDATE servers SET password = ? WHERE id = ?'
      await this.db.queryPanel(updateSql, [newPassword, serverId])

      // Regenerar configuração
      const configGenerated = await this.generateConfig(instance)
      if (!configGenerated) {
        Logger.error(`Falha ao gerar configuração para servidor ${serverId}`)
        return false
      }

      // Se o emulador estiver rodando, reiniciar
      if (instance.status === 'running') {
        Logger.info(`Reiniciando emulador para servidor ${serverId} após reconfiguração`)
        const stopped = await this.stopEmulator(instance)
        if (stopped) {
          // Pequena pausa antes de reiniciar
          await new Promise(resolve => setTimeout(resolve, 2000))
          await this.startEmulator(instance)
        }
      }

      Logger.info(`Emulador reconfigurado com sucesso para servidor ${serverId}`)
      return true
    } catch (error) {
      Logger.error(`Erro ao reconfigurar emulador para servidor ${serverId}:`, error)
      return false
    }
  }

  /**
   * Constrói arquivo de configuração
   */
  private buildConfigFile(config: EmulatorConfig): string {
    return `#Database Configuration
db.hostname=${config.database.host}
db.port=${config.database.port}
db.database=${config.database.name}
db.username=${config.database.username}
db.password=${config.database.password}
db.params=
db.pool.minsize=25
db.pool.maxsize=100

#Game Configuration
game.host=${config.game.host}
game.port=${config.game.port}

#RCON Configuration
rcon.host=${config.mus.host}
rcon.port=${config.mus.port}
rcon.allowed=${config.mus.host}

#Encryption
enc.enabled=true
enc.e=3
enc.n=86851dd364d5c5cece3c883171cc6ddc5760779b992482bd1e20dd296888df91b33b936a7b93f06d29e8870f703a216257dec7c81de0058fea4cc5116f75e6efc4e9113513e45357dc3fd43d4efab5963ef178b78bd61e81a14c603b24c8bcce0a12230b320045498edc29282ff0603bc7b7dae8fc1b05b52b2f301a9dc783b7
enc.d=59ae13e243392e89ded305764bdd9e92e4eafa67bb6dac7e1415e8c645b0950bccd26246fd0d4af37145af5fa026c0ec3a94853013eaae5ff1888360f4f9449ee023762ec195dff3f30ca0b08b8c947e3859877b5d7dced5c8715c58b53740b84e11fbc71349a27c31745fcefeeea57cff291099205e230e0c7c27e8e1c0512b`
  }

  /**
   * Get emulator service metrics and health status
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
   * Get emulator service alerts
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
      alerts.critical.push('Emulator circuit breaker is OPEN - service unavailable')
    } else if (this.circuitBreaker.state === 'half-open') {
      alerts.warnings.push('Emulator circuit breaker is HALF-OPEN - testing recovery')
    }

    // Error rate alerts
    const errorRate = this.metrics.totalRequests > 0 ?
      (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0

    if (errorRate > 50) {
      alerts.critical.push(`High emulator error rate: ${errorRate.toFixed(1)}%`)
    } else if (errorRate > 20) {
      alerts.warnings.push(`Elevated emulator error rate: ${errorRate.toFixed(1)}%`)
    }

    // Response time alerts
    if (this.metrics.averageResponseTime > 10000) {
      alerts.critical.push(`Slow emulator response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    } else if (this.metrics.averageResponseTime > 5000) {
      alerts.warnings.push(`Elevated emulator response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    }

    // Health check alerts
    if (!this.metrics.isHealthy) {
      alerts.critical.push('Emulator health check failed - service may be degraded')
    }

    return alerts
  }

  /**
   * Clear emulator cache
   */
  clearCache(): void {
    this.cache.clear()
    Logger.info('Emulator cache cleared')
  }

  /**
   * Test emulator service connectivity and functionality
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
      const emulatorBaseDir = path.join(process.cwd(), 'emulators')
      await fs.access(emulatorBaseDir)

      // Test Linux process service
      const processes = await this.linuxService.listProcesses()

      // Test cache functionality
      if (this.cacheEnabled) {
        this.setCache('test', 'test_value', 1000)
        const cached = this.getCache('test')
        if (cached !== 'test_value') {
          throw new Error('Cache functionality test failed')
        }
      }

      // Count active instances
      const instances = await this.db.queryPanel('SELECT COUNT(*) as count FROM emulator_instances WHERE status = ?', ['running'])

      return {
        success: true,
        message: 'Emulator service is healthy',
        details: {
          database: 'connected',
          filesystem: 'accessible',
          linuxProcesses: processes.length,
          activeInstances: instances[0]?.count || 0,
          cache: this.cacheEnabled ? 'enabled' : 'disabled',
          circuitBreaker: this.circuitBreaker.state,
          metrics: this.getMetrics()
        }
      }
    } catch (error: any) {
      return {
        success: false,
        message: `Emulator service test failed: ${error.message}`,
        details: {
          error: error.message,
          circuitBreaker: this.circuitBreaker.state
        }
      }
    }
  }

  // ========== SOCKET COMMUNICATION FUNCTIONS ==========

  /**
   * Envia mensagem via socket para o emulador
   */
  async sendMessage(message: string, serverId?: number): Promise<string | false> {
    return new Promise(async (resolve) => {
      try {
        let servicePort: number
        let address: string

        if (serverId) {
          // Para servidor específico
          const sql = 'SELECT mus_port FROM servers WHERE id = ?'
          const rows = await this.db.queryPanel(sql, [serverId]) as any[]

          if (rows.length === 0) {
            resolve(false)
            return
          }

          servicePort = rows[0].mus_port
          address = '127.0.0.1' // Local para servidores específicos
        } else {
          // Para o servidor atual do usuário
          // Aqui você precisaria obter o contexto do usuário atual
          // Por enquanto, assumimos que é passado o serverId
          resolve(false)
          return
        }

        const client = new net.Socket()

        client.connect(servicePort, address, () => {
          Logger.info(`Conectado ao emulador ${address}:${servicePort}`)
          client.write(message)
        })

        client.on('data', (data) => {
          const response = data.toString()
          Logger.info('Resposta do emulador:', response)
          client.destroy()
          resolve(response)
        })

        client.on('error', (error) => {
          Logger.error('Erro na conexão socket:', error)
          resolve(false)
        })

        client.on('timeout', () => {
          Logger.error('Timeout na conexão socket')
          client.destroy()
          resolve(false)
        })

        // Timeout de 5 segundos
        client.setTimeout(5000)

      } catch (error) {
        Logger.error('Erro ao enviar mensagem via socket:', error)
        resolve(false)
      }
    })
  }

  /**
   * Envia mensagem para um hotel específico
   */
  async sendMessageToHotel(message: string, hotelId: number): Promise<string | false> {
    return this.sendMessage(message, hotelId)
  }

  /**
   * Comando para parar o emulador
   */
  async stopEmulatorViaSocket(hotelId: number): Promise<boolean> {
    const response = await this.sendMessageToHotel('stop', hotelId)
    return response !== false
  }

  /**
   * Comando para reiniciar o emulador
   */
  async restartEmulatorViaSocket(hotelId: number): Promise<boolean> {
    const response = await this.sendMessageToHotel('restart', hotelId)
    return response !== false
  }

  /**
   * Comando para obter status do emulador
   */
  async getEmulatorStatusViaSocket(hotelId: number): Promise<string | false> {
    return await this.sendMessageToHotel('status', hotelId)
  }

  /**
   * Verifica se o emulador está respondendo
   */
  async checkEmulatorConnection(hotelId: number): Promise<boolean> {
    const response = await this.getEmulatorStatusViaSocket(hotelId)
    return response !== false && response !== 'offline'
  }

  /**
   * Envia comando personalizado para o emulador
   */
  async sendCustomCommand(hotelId: number, command: string): Promise<string | false> {
    return await this.sendMessageToHotel(command, hotelId)
  }

  /**
   * Comando para alertar usuários no hotel
   */
  async sendHotelAlert(hotelId: number, message: string, username?: string): Promise<boolean> {
    const command = username
      ? `alert_user ${username} ${message}`
      : `alert_hotel ${message}`

    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para dar créditos a um usuário
   */
  async giveCredits(hotelId: number, username: string, amount: number): Promise<boolean> {
    const command = `give_credits ${username} ${amount}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para dar duckets a um usuário
   */
  async giveDuckets(hotelId: number, username: string, amount: number): Promise<boolean> {
    const command = `give_duckets ${username} ${amount}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para dar diamonds a um usuário
   */
  async giveDiamonds(hotelId: number, username: string, amount: number): Promise<boolean> {
    const command = `give_diamonds ${username} ${amount}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para banir usuário
   */
  async banUser(hotelId: number, username: string, reason: string, hours: number): Promise<boolean> {
    const command = `ban_user ${username} ${reason} ${hours}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para desbanir usuário
   */
  async unbanUser(hotelId: number, username: string): Promise<boolean> {
    const command = `unban_user ${username}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para kickar usuário
   */
  async kickUser(hotelId: number, username: string, reason?: string): Promise<boolean> {
    const command = reason ? `kick_user ${username} ${reason}` : `kick_user ${username}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para atualizar motd (mensagem do dia)
   */
  async updateMOTD(hotelId: number, message: string): Promise<boolean> {
    const command = `update_motd ${message}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para executar manutenção no hotel
   */
  async setMaintenance(hotelId: number, enabled: boolean): Promise<boolean> {
    const command = `maintenance ${enabled ? 'on' : 'off'}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para atualizar configurações do emulador
   */
  async reloadConfig(hotelId: number): Promise<boolean> {
    const response = await this.sendMessageToHotel('reload_config', hotelId)
    return response !== false
  }

  /**
   * Comando para obter estatísticas do hotel
   */
  async getHotelStats(hotelId: number): Promise<any | false> {
    const response = await this.sendMessageToHotel('stats', hotelId)

    if (response === false) {
      return false
    }

    try {
      // Assumindo que o emulador retorna JSON
      return JSON.parse(response as string)
    } catch (error) {
      Logger.error('Erro ao parsear estatísticas:', error)
      return false
    }
  }

  /**
   * Comando para executar housekeeping (limpeza)
   */
  async runHousekeeping(hotelId: number): Promise<boolean> {
    const response = await this.sendMessageToHotel('housekeeping', hotelId)
    return response !== false
  }

  /**
   * Inicia emulador por ID do servidor
   */
  async startEmulatorByServerId(serverId: number): Promise<boolean> {
    try {
      Logger.info(`Iniciando emulador para servidor ID: ${serverId}`)

      // Buscar instância do emulador pelo server_id
      const instance = await this.findByServerId(serverId)
      if (!instance) {
        Logger.warn(`Instância do emulador não encontrada para servidor ${serverId}`)
        return false
      }

      return await this.startEmulator(instance)
    } catch (error) {
      Logger.error(`Erro ao iniciar emulador para servidor ${serverId}:`, error)
      return false
    }
  }

  /**
   * Para emulador por ID do servidor
   */
  async stopEmulatorByServerId(serverId: number): Promise<boolean> {
    try {
      Logger.info(`Parando emulador para servidor ID: ${serverId}`)

      // Buscar instância do emulador pelo server_id
      const instance = await this.findByServerId(serverId)
      if (!instance) {
        Logger.warn(`Instância do emulador não encontrada para servidor ${serverId}`)
        return false
      }

      return await this.stopEmulator(instance)
    } catch (error) {
      Logger.error(`Erro ao parar emulador para servidor ${serverId}:`, error)
      return false
    }
  }
}
