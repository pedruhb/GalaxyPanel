import axios, { AxiosInstance, AxiosError } from 'axios'
import { Logger } from '@/utils/logger'
import * as crypto from 'crypto'
import { exec, spawn } from 'child_process'
import { promisify } from 'util'
import * as path from 'path'

interface HestiaCPConfig {
  host: string
  port: number
  username: string
  password: string
  protocol: 'http' | 'https'
  useDirectExecution: boolean
  vBinPath: string
  maxRetries: number
  retryDelay: number
  cacheEnabled: boolean
  cacheTTL: number
  timeout: number
}

interface HestiaCPAccount {
  username: string
  domain: string
  email: string
  package: string
  password: string
}

interface HestiaCPDatabase {
  username: string
  password: string
}

interface RetryConfig {
  maxRetries: number
  baseDelay: number
  maxDelay: number
  backoffFactor: number
}

interface CacheEntry {
  data: any
  timestamp: number
  ttl: number
}

enum HestiaCPErrorType {
  NETWORK = 'network',
  AUTHENTICATION = 'authentication',
  VALIDATION = 'validation',
  SERVER = 'server',
  TIMEOUT = 'timeout'
}

class HestiaCPError extends Error {
  constructor(
    message: string,
    public type: HestiaCPErrorType,
    public code?: string,
    public originalError?: any
  ) {
    super(message)
    this.name = 'HestiaCPError'
  }
}

export class HestiaCPService {
  private client: AxiosInstance
  private config: HestiaCPConfig
  private cache: Map<string, CacheEntry>
  private metrics: {
    totalRequests: number
    successfulRequests: number
    failedRequests: number
    averageResponseTime: number
    lastHealthCheck: Date | null
    isHealthy: boolean
  }
  private retryConfig: RetryConfig
  private circuitBreaker: {
    state: 'closed' | 'open' | 'half-open'
    failures: number
    lastFailureTime: number
    successCount: number
    failureThreshold: number
    recoveryTimeout: number
    successThreshold: number
  }
  private rateLimiter: {
    tokens: number
    lastRefill: number
    maxTokens: number
    refillRate: number // tokens per second
  }

  constructor() {
    this.config = {
      host: process.env.HESTIA_HOST || 'localhost',
      port: parseInt(process.env.HESTIA_PORT || '8083'),
      username: process.env.HESTIA_USERNAME || 'admin',
      password: process.env.HESTIA_PASSWORD || '',
      protocol: (process.env.HESTIA_PROTOCOL || 'https') as 'http' | 'https',
      useDirectExecution: process.env.HESTIA_USE_DIRECT_EXECUTION === 'true',
      vBinPath: process.env.HESTIA_V_BIN_PATH || '/usr/local/hestia/bin',
      maxRetries: parseInt(process.env.HESTIA_MAX_RETRIES || '3'),
      retryDelay: parseInt(process.env.HESTIA_RETRY_DELAY || '1000'),
      cacheEnabled: process.env.HESTIA_CACHE_ENABLED !== 'false',
      cacheTTL: parseInt(process.env.HESTIA_CACHE_TTL || '300000'), // 5 minutes
      timeout: parseInt(process.env.HESTIA_TIMEOUT || '30000') // 30 seconds
    }

    this.retryConfig = {
      maxRetries: this.config.maxRetries,
      baseDelay: this.config.retryDelay,
      maxDelay: 30000, // 30 seconds max delay
      backoffFactor: 2
    }

    this.cache = new Map()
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
      failureThreshold: parseInt(process.env.HESTIA_CIRCUIT_FAILURE_THRESHOLD || '5'),
      recoveryTimeout: parseInt(process.env.HESTIA_CIRCUIT_RECOVERY_TIMEOUT || '60000'), // 1 minute
      successThreshold: parseInt(process.env.HESTIA_CIRCUIT_SUCCESS_THRESHOLD || '3')
    }

    this.rateLimiter = {
      tokens: parseInt(process.env.HESTIA_RATE_LIMIT_TOKENS || '10'),
      lastRefill: Date.now(),
      maxTokens: parseInt(process.env.HESTIA_RATE_LIMIT_TOKENS || '10'),
      refillRate: parseFloat(process.env.HESTIA_RATE_LIMIT_REFILL_RATE || '0.5') // 0.5 tokens per second = 30 per minute
    }

    this.client = axios.create({
      baseURL: `${this.config.protocol}://${this.config.host}:${this.config.port}/api/`,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    })

    // Health check inicial - DISABLED TEMPORARILY
    // this.performHealthCheck().catch(() => {
    //   Logger.warn('Initial HestiaCP health check failed')
    // })

    // Limpeza periódica do cache
    setInterval(() => this.cleanExpiredCache(), 60000) // 1 minute
  }

  /**
   * Generate authentication hash for HestiaCP API
   */
  private generateAuthHash(): string {
    const timestamp = Math.floor(Date.now() / 1000)
    const hash = crypto.createHash('sha256')
      .update(`${timestamp}${this.config.password}`)
      .digest('hex')
    return `${this.config.username}:${hash}:${timestamp}`
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  private calculateRetryDelay(attempt: number): number {
    const delay = Math.min(
      this.retryConfig.baseDelay * Math.pow(this.retryConfig.backoffFactor, attempt),
      this.retryConfig.maxDelay
    )
    return delay + Math.random() * 1000 // Add jitter
  }

  /**
   * Determine if error is retryable
   */
  private isRetryableError(error: any): boolean {
    if (error instanceof AxiosError) {
      // Retry on network errors, timeouts, 5xx server errors
      if (!error.response) return true // Network error
      const status = error.response.status
      return status >= 500 || status === 429 // Server errors or rate limit
    }
    return false
  }

  /**
   * Classify error type
   */
  private classifyError(error: any): HestiaCPErrorType {
    if (error instanceof AxiosError) {
      if (!error.response) {
        return error.code === 'ECONNABORTED' ? HestiaCPErrorType.TIMEOUT : HestiaCPErrorType.NETWORK
      }
      const status = error.response.status
      if (status === 401 || status === 403) return HestiaCPErrorType.AUTHENTICATION
      if (status === 400 || status === 422) return HestiaCPErrorType.VALIDATION
      if (status >= 500) return HestiaCPErrorType.SERVER
    }
    return HestiaCPErrorType.SERVER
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
    if (!this.config.cacheEnabled) return null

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
    if (!this.config.cacheEnabled) return

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.config.cacheTTL
    })
  }

  /**
   * Check rate limit
   */
  private checkRateLimit(): boolean {
    const now = Date.now()
    const timePassed = (now - this.rateLimiter.lastRefill) / 1000 // seconds
    const tokensToAdd = Math.floor(timePassed * this.rateLimiter.refillRate)

    if (tokensToAdd > 0) {
      this.rateLimiter.tokens = Math.min(
        this.rateLimiter.maxTokens,
        this.rateLimiter.tokens + tokensToAdd
      )
      this.rateLimiter.lastRefill = now
    }

    if (this.rateLimiter.tokens >= 1) {
      this.rateLimiter.tokens -= 1
      return true
    }

    return false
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
          Logger.info('Circuit breaker transitioned to half-open state')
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
   * DESABILITADO: Não atualiza o circuit breaker para não bloquear operações válidas
   * Erros de validação (usuário já existe, etc) não devem abrir o circuit breaker
   */
  private updateCircuitBreaker(success: boolean): void {
    // Circuit breaker desabilitado - não bloqueia operações
    // Se necessário reativar, descomente o código abaixo e ajuste a lógica
    // para não contar erros de validação como falhas
    return

    // const now = Date.now()
    //
    // if (success) {
    //   switch (this.circuitBreaker.state) {
    //     case 'half-open':
    //       this.circuitBreaker.successCount++
    //       if (this.circuitBreaker.successCount >= this.circuitBreaker.successThreshold) {
    //         this.circuitBreaker.state = 'closed'
    //         this.circuitBreaker.failures = 0
    //         Logger.info('Circuit breaker transitioned to closed state')
    //       }
    //       break
    //
    //     case 'closed':
    //       this.circuitBreaker.failures = Math.max(0, this.circuitBreaker.failures - 1)
    //       break
    //   }
    // } else {
    //   this.circuitBreaker.failures++
    //   this.circuitBreaker.lastFailureTime = now
    //
    //   if (this.circuitBreaker.failures >= this.circuitBreaker.failureThreshold) {
    //     this.circuitBreaker.state = 'open'
    //     Logger.warn(`Circuit breaker opened after ${this.circuitBreaker.failures} failures`)
    //   }
    // }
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
   * Validate input parameters
   */
  private validateInput(type: 'username' | 'domain' | 'email' | 'password', value: string): void {
    const validations = {
      username: /^[a-zA-Z0-9_-]{1,32}$/,
      domain: /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      password: /^.{8,}$/
    }

    if (!validations[type].test(value)) {
      throw new HestiaCPError(
        `Invalid ${type}: ${value}`,
        HestiaCPErrorType.VALIDATION
      )
    }
  }

  /**
   * Make API request to HestiaCP with retry logic and circuit breaker
   */
  private async makeRequest(cmd: string, params: Record<string, any> = {}): Promise<any> {
    const startTime = Date.now()
    const cacheKey = `${cmd}:${JSON.stringify(params)}`
    let success = false

    try {
      // Check rate limit
      const rateLimitAllowed = this.checkRateLimit()
      if (!rateLimitAllowed) {
        // Não atualizar métricas quando o rate limit bloqueia a requisição
        Logger.warn(`Rate limit exceeded - blocking request for ${cmd}`)
        throw new HestiaCPError(
          'Rate limit exceeded - too many requests',
          HestiaCPErrorType.SERVER
        )
      }

      // Circuit breaker DESABILITADO - estava bloqueando operações válidas
      // Erros de validação (usuário já existe, etc) não devem abrir o circuit breaker
      // const circuitBreakerAllowed = this.checkCircuitBreaker()
      // if (!circuitBreakerAllowed) {
      //   Logger.warn(`Circuit breaker is open - blocking request for ${cmd}`)
      //   throw new HestiaCPError(
      //     'Circuit breaker is open - service temporarily unavailable',
      //     HestiaCPErrorType.SERVER
      //   )
      // }

      // Check cache first
      const cached = this.getCache(cacheKey)
      if (cached) {
        Logger.debug(`HestiaCP cache hit for: ${cmd}`)
        this.updateMetrics(startTime, true)
        return cached
      }

      let lastError: any

      for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
        try {
          const formData = new URLSearchParams()
          formData.append('hash', this.generateAuthHash())
          formData.append('cmd', cmd)

          // Add parameters
          Object.entries(params).forEach(([key, value]) => {
            formData.append(key, String(value))
          })

          const response = await this.client.post('', formData, {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded'
            }
          })

          if (response.data && response.data.error) {
            const errorType = this.classifyError({ response })
            throw new HestiaCPError(
              `HestiaCP API Error: ${response.data.error}`,
              errorType,
              response.data.error_code
            )
          }

          success = true
          const result = response.data

          // Cache successful responses (only for read operations)
          if (cmd.startsWith('v-list') || cmd.startsWith('v-get')) {
            this.setCache(cacheKey, result)
          }

          Logger.info(`HestiaCP API call successful: ${cmd}`, {
            params,
            responseTime: Date.now() - startTime,
            attempt: attempt + 1
          })

          return result

        } catch (error: any) {
          lastError = error

          if (attempt < this.retryConfig.maxRetries && this.isRetryableError(error)) {
            const delay = this.calculateRetryDelay(attempt)
            Logger.warn(`HestiaCP API retry ${attempt + 1}/${this.retryConfig.maxRetries} for ${cmd}:`, {
              error: error.message,
              delay,
              nextAttempt: attempt + 2
            })
            await this.sleep(delay)
            continue
          }

          // Final failure
          const errorType = this.classifyError(error)
          throw new HestiaCPError(
            `HestiaCP API Error: ${error.message}`,
            errorType,
            error.code,
            error
          )
        }
      }

      // If we get here, all retries failed
      throw lastError

    } finally {
      this.updateMetrics(startTime, success)
    }
  }

  /**
   * Execute HestiaCP command using configured method (API or direct execution)
   */
  private async executeCommand(cmd: string, params: Record<string, any> = {}): Promise<any> {
    if (this.config.useDirectExecution) {
      Logger.debug(`Using direct execution for HestiaCP command: ${cmd}`)
      return this.executeCommandDirect(cmd, params)
    } else {
      Logger.debug(`Using API for HestiaCP command: ${cmd}`)
      return this.makeRequest(cmd, params)
    }
  }

  /**
   * Execute HestiaCP command directly via CLI
   */
  private async executeCommandDirect(cmd: string, params: Record<string, any> = {}): Promise<any> {
    const startTime = Date.now()
    let success = false

    try {
      // Check rate limit
      const rateLimitAllowed = this.checkRateLimit()
      if (!rateLimitAllowed) {
        // Não atualizar métricas quando o rate limit bloqueia a requisição
        Logger.warn(`Rate limit exceeded - blocking request for ${cmd}`)
        throw new HestiaCPError(
          'Rate limit exceeded - too many requests',
          HestiaCPErrorType.SERVER
        )
      }

      // Circuit breaker DESABILITADO - estava bloqueando operações válidas
      // Erros de validação (usuário já existe, etc) não devem abrir o circuit breaker
      // const circuitBreakerAllowed = this.checkCircuitBreaker()
      // if (!circuitBreakerAllowed) {
      //   Logger.warn(`Circuit breaker is open - blocking request for ${cmd}`)
      //   throw new HestiaCPError(
      //     'Circuit breaker is open - service temporarily unavailable',
      //     HestiaCPErrorType.SERVER
      //   )
      // }

      // Build command arguments
      const args = [cmd]

      // When using direct execution (CLI), no need to pass admin credentials
      // The commands are executed locally with proper permissions
      // Only API calls need authentication via hash

      // Add parameters in the correct order for each command
      // HestiaCP commands require positional arguments, not named parameters
      const orderedArgs = this.buildCommandArgs(cmd, params)
      args.push(...orderedArgs)

      // Mascarar senhas nos logs (segundo argumento para comandos que têm senha)
      const shouldMaskArg = (index: number, command: string): boolean => {
        const passwordCommands = ['v-add-user', 'v-change-user-password', 'v-add-database']
        return passwordCommands.includes(command) && index === 1
      }
      const maskedArgs = orderedArgs.map((a, i) => shouldMaskArg(i, cmd) ? '***' : a)
      Logger.info(`🔧 HestiaCP: Comando ${cmd} com argumentos ordenados: ${maskedArgs.join(' ')}`)

      // Execute command
      const result = await this.runHestiaCommand(args)

      if (result.code !== 0) {
        const errorMessage = result.stderr.trim() || result.stdout.trim() || 'Comando falhou sem mensagem de erro'
        Logger.error(`❌ HestiaCP comando ${cmd} falhou com código ${result.code}: ${errorMessage}`)

        // Se for código 4 e mensagem indicar que usuário já existe, tratar como erro de validação
        if (result.code === 4 && (
          errorMessage.toLowerCase().includes('user') &&
          errorMessage.toLowerCase().includes('exists')
        )) {
          throw new HestiaCPError(
            `User already exists: ${errorMessage}`,
            HestiaCPErrorType.VALIDATION,
            String(result.code)
          )
        }

        throw new HestiaCPError(
          `HestiaCP command failed (code ${result.code}): ${errorMessage}`,
          HestiaCPErrorType.SERVER,
          String(result.code)
        )
      }

      // Parse JSON response if available
      try {
        const parsed = JSON.parse(result.stdout.trim())
        success = true
        return parsed
      } catch (parseError) {
        // If not JSON, return raw output
        success = true
        return { output: result.stdout.trim(), code: result.code }
      }

    } finally {
      this.updateMetrics(startTime, success)
    }
  }

  /**
   * Run HestiaCP command using child_process
   */
  private async runHestiaCommand(args: string[]): Promise<{ stdout: string, stderr: string, code: number }> {
    return new Promise((resolve, reject) => {
      const command = args[0]
      const commandArgs = args.slice(1)

      // Find the correct binary path
      const binaryPath = this.findHestiaBinary(command)

      // Log comando completo (sem senha visível)
      const safeArgs = commandArgs.map((arg, index) => {
        // Ocultar senha (geralmente é o segundo argumento após username)
        if (index === 1 && args.length > 2) {
          return '***'
        }
        return arg
      })
      Logger.info(`🔧 HestiaCP: Executando comando: ${binaryPath} ${safeArgs.join(' ')}`)

      const child = spawn(binaryPath, commandArgs, {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env, PATH: `${this.config.vBinPath}:${process.env.PATH}` }
      })

      let stdout = ''
      let stderr = ''

      child.stdout?.on('data', (data) => {
        const output = data.toString()
        stdout += output
        if (output.trim()) {
          Logger.debug(`📤 HestiaCP stdout: ${output.trim()}`)
        }
      })

      child.stderr?.on('data', (data) => {
        const output = data.toString()
        stderr += output
        if (output.trim()) {
          Logger.warn(`⚠️ HestiaCP stderr: ${output.trim()}`)
        }
      })

      child.on('close', (code) => {
        Logger.info(`✅ HestiaCP comando finalizado com código: ${code}`)
        if (stdout.trim()) {
          Logger.info(`📥 HestiaCP stdout completo: ${stdout.trim()}`)
        }
        if (stderr.trim()) {
          Logger.warn(`⚠️ HestiaCP stderr completo: ${stderr.trim()}`)
        }
        resolve({ stdout, stderr, code: code || 0 })
      })

      child.on('error', (error) => {
        Logger.error(`❌ HestiaCP erro ao executar comando: ${error.message}`)
        reject(new HestiaCPError(
          `Failed to execute HestiaCP command: ${error.message}`,
          HestiaCPErrorType.SERVER,
          undefined,
          error
        ))
      })

      // Set timeout
      const timeoutId = setTimeout(() => {
        child.kill('SIGTERM')
        Logger.error(`⏱️ HestiaCP comando expirou após ${this.config.timeout}ms`)
        reject(new HestiaCPError(
          'HestiaCP command execution timeout',
          HestiaCPErrorType.TIMEOUT
        ))
      }, this.config.timeout)

      // Clear timeout on close
      child.on('close', () => {
        clearTimeout(timeoutId)
      })
    })
  }

  /**
   * Build command arguments in the correct order for HestiaCP commands
   * HestiaCP commands require positional arguments, not named parameters
   */
  private buildCommandArgs(cmd: string, params: Record<string, any>): string[] {
    const args: string[] = []

    switch (cmd) {
      case 'v-add-user':
        // v-add-user USER PASSWORD EMAIL PACKAGE FIRSTNAME LASTNAME
        args.push(
          params.user || '',
          params.password || '',
          params.email || '',
          params.package || 'default',
          params.fname || params.firstname || '',
          params.lname || params.lastname || ''
        )
        break

      case 'v-add-domain':
        // v-add-domain USER DOMAIN
        args.push(
          params.user || '',
          params.domain || ''
        )
        break

      case 'v-delete-domain':
        // v-delete-domain USER DOMAIN
        args.push(
          params.user || '',
          params.domain || ''
        )
        break

      case 'v-add-database':
        // v-add-database USER DB_NAME DB_USER DB_PASSWORD
        // database e dbuser sempre serão "h"
        args.push(
          params.user || '',
          params.db || 'h',
          params.dbuser || 'h',
          params.dbpass || params.password || ''
        )
        break

      case 'v-delete-database':
        // v-delete-database USER DB_NAME
        args.push(
          params.user || '',
          params.db || params.dbname || ''
        )
        break

      case 'v-delete-user':
        // v-delete-user USER CONFIRMED
        args.push(
          params.user || '',
          params.confirmed || params.restart || 'yes'
        )
        break

      case 'v-add-web-domain-backend':
        // v-add-web-domain-backend USER DOMAIN BACKEND
        args.push(
          params.user || '',
          params.domain || '',
          params.backend || ''
        )
        break

      case 'v-suspend-user':
      case 'v-unsuspend-user':
        // v-suspend-user USER / v-unsuspend-user USER
        args.push(params.user || '')
        break

      case 'v-change-user-password':
        // v-change-user-password USER PASSWORD
        args.push(
          params.user || '',
          params.password || ''
        )
        break

      case 'v-add-web-domain-ftp':
        // v-add-web-domain-ftp USER DOMAIN FTP_USER FTP_PASSWORD FTP_PATH
        args.push(
          params.user || '',
          params.domain || '',
          params.ftp_user || params.user || '',
          params.ftp_password || params.password || '',
          params.ftp_path || '/'
        )
        break

      case 'v-add-letsencrypt-domain':
        // v-add-letsencrypt-domain USER DOMAIN [EMAIL] [STAGING] [FORCE] [ALIASES]
        args.push(
          params.user || '',
          params.domain || ''
        )
        if (params.email) args.push(params.email)
        if (params.staging === 'yes') args.push('staging')
        if (params.force === 'yes') args.push('force')
        if (params.aliases) args.push(params.aliases)
        break

      case 'v-delete-letsencrypt-domain':
        // v-delete-letsencrypt-domain USER DOMAIN
        args.push(
          params.user || '',
          params.domain || ''
        )
        break

      case 'v-add-web-domain-redirect':
        // v-add-web-domain-redirect USER DOMAIN SRC TARGET TYPE
        args.push(
          params.user || '',
          params.domain || '',
          params.src || '',
          params.target || '',
          params.type || 'permanent'
        )
        break

      case 'v-delete-web-domain-redirect':
        // v-delete-web-domain-redirect USER DOMAIN SRC
        args.push(
          params.user || '',
          params.domain || '',
          params.src || ''
        )
        break

      case 'v-add-web-domain-alias':
        // v-add-web-domain-alias USER DOMAIN ALIAS
        args.push(
          params.user || '',
          params.domain || '',
          params.alias || ''
        )
        break

      case 'v-add-mail-domain':
        // v-add-mail-domain USER DOMAIN
        args.push(
          params.user || '',
          params.domain || ''
        )
        break

      case 'v-add-mail-account':
        // v-add-mail-account USER DOMAIN ACCOUNT PASSWORD
        args.push(
          params.user || '',
          params.domain || '',
          params.account || '',
          params.password || ''
        )
        break

      case 'v-backup-user':
        // v-backup-user USER [TYPE] [COMPRESSION] [EXCLUDE] [NOTIFICATION]
        args.push(params.user || '')
        if (params.type) args.push(params.type)
        if (params.compression) args.push(params.compression)
        if (params.exclude) args.push(params.exclude)
        if (params.notification === 'yes') args.push('notification')
        break

      case 'v-restore-user':
        // v-restore-user USER BACKUP [FORCE]
        args.push(
          params.user || '',
          params.backup || ''
        )
        if (params.force === 'yes') args.push('force')
        break

      case 'v-delete-user-backup':
        // v-delete-user-backup USER BACKUP
        args.push(
          params.user || '',
          params.backup || ''
        )
        break

      case 'v-list-user':
      case 'v-list-user-stats':
      case 'v-list-web-domains':
      case 'v-list-letsencrypt-domain':
      case 'v-list-user-backups':
      case 'v-list-user-packages':
      case 'v-list-sys-info':
      case 'v-list-sys-disk':
      case 'v-list-users':
        // Comandos de listagem geralmente têm USER e FORMAT
        if (params.user) args.push(params.user)
        if (params.domain) args.push(params.domain)
        if (params.format) args.push('json')
        break

      default:
        // For unknown commands, add parameters in the order they appear
        // This is a fallback and may not work for all commands
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            args.push(String(value))
          }
        })
        Logger.warn(`⚠️ Comando HestiaCP desconhecido: ${cmd}, usando ordem padrão de argumentos`)
    }

    return args.filter(arg => arg !== '')
  }

  /**
   * Find the correct HestiaCP binary path
   */
  private findHestiaBinary(command: string): string {
    // Remove 'v-' prefix if present to avoid duplication
    const cleanCommand = command.startsWith('v-') ? command.substring(2) : command

    const possiblePaths = [
      path.join(this.config.vBinPath, `v-${cleanCommand}`),
      path.join(this.config.vBinPath, `v-${cleanCommand}.sh`),
      `v-${cleanCommand}`,
      `/usr/local/hestia/bin/v-${cleanCommand}`,
      `/usr/bin/v-${cleanCommand}`
    ]

    // Try to find an existing binary
    for (const binaryPath of possiblePaths) {
      try {
        // Simple check if file exists (would need fs.access in real implementation)
        if (binaryPath.startsWith('/usr')) {
          // Assume system paths exist
          return binaryPath
        }
      } catch (error) {
        continue
      }
    }

    // Default fallback
    return `v-${command}`
  }

  /**
   * Validate configuration
   */
  private validateConfig(): void {
    if (!this.config.host || this.config.host === 'localhost') {
      Logger.warn('HestiaCP host not configured, using localhost')
    }

    if (!this.config.username || this.config.username === 'admin') {
      Logger.warn('HestiaCP username not configured, using default admin')
    }

    if (!this.config.password) {
      Logger.error('HestiaCP password not configured!')
      throw new HestiaCPError(
        'HestiaCP password is required',
        HestiaCPErrorType.VALIDATION
      )
    }

    if (this.config.port < 1 || this.config.port > 65535) {
      throw new HestiaCPError(
        'Invalid HestiaCP port',
        HestiaCPErrorType.VALIDATION
      )
    }
  }

  /**
   * Perform comprehensive health check
   */
  private async performHealthCheck(): Promise<void> {
    const startTime = Date.now()
    let systemInfo = null
    let diskUsage = null
    let userCount = 0

    try {
      // Test basic connectivity
      systemInfo = await this.executeCommand('v-list-sys-info')

      // Test disk usage
      try {
        diskUsage = await this.executeCommand('v-list-sys-disk')
      } catch (error) {
        Logger.warn('Disk usage check failed:', error)
      }

      // Test user listing (to check database connectivity)
      try {
        const users = await this.executeCommand('v-list-users', { format: 'json' })
        userCount = Object.keys(users || {}).length
      } catch (error) {
        Logger.warn('User listing check failed:', error)
      }

      const responseTime = Date.now() - startTime
      this.metrics.isHealthy = true
      this.metrics.lastHealthCheck = new Date()

      Logger.debug('HestiaCP comprehensive health check passed', {
        responseTime,
        userCount,
        systemLoad: systemInfo?.LOAD_AVERAGE
      })

    } catch (error: any) {
      this.metrics.isHealthy = false
      this.metrics.lastHealthCheck = new Date()

      Logger.error('HestiaCP health check failed:', {
        error: error.message,
        type: this.classifyError(error),
        responseTime: Date.now() - startTime
      })

      // Trigger alert if this is a critical failure
      this.handleHealthAlert(error)
    }
  }

  /**
   * Handle health alerts
   */
  private handleHealthAlert(error: any): void {
    const errorType = this.classifyError(error)

    // Log critical alerts
    if (errorType === HestiaCPErrorType.AUTHENTICATION) {
      Logger.error('CRITICAL: HestiaCP authentication failed - check API credentials')
    } else if (errorType === HestiaCPErrorType.NETWORK) {
      Logger.error('CRITICAL: HestiaCP network connectivity lost')
    } else if (this.circuitBreaker.failures >= this.circuitBreaker.failureThreshold) {
      Logger.error('CRITICAL: HestiaCP circuit breaker opened - service degraded')
    }

    // Could integrate with external monitoring systems here
    // e.g., send to DataDog, New Relic, or internal alerting system
  }

  /**
   * Get service metrics
   */
  getMetrics(): any {
    return {
      ...this.metrics,
      successRate: this.metrics.totalRequests > 0 ?
        (this.metrics.successfulRequests / this.metrics.totalRequests) * 100 : 0,
      errorRate: this.metrics.totalRequests > 0 ?
        (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0,
      cacheSize: this.cache.size,
      circuitBreaker: {
        state: this.circuitBreaker.state,
        failures: this.circuitBreaker.failures,
        failureThreshold: this.circuitBreaker.failureThreshold,
        recoveryTimeout: this.circuitBreaker.recoveryTimeout,
        successThreshold: this.circuitBreaker.successThreshold,
        timeSinceLastFailure: Date.now() - this.circuitBreaker.lastFailureTime
      },
      rateLimiter: {
        availableTokens: this.rateLimiter.tokens,
        maxTokens: this.rateLimiter.maxTokens,
        refillRate: this.rateLimiter.refillRate,
        timeToNextToken: Math.max(0, (1 / this.rateLimiter.refillRate) - ((Date.now() - this.rateLimiter.lastRefill) / 1000))
      },
      config: {
        host: this.config.host,
        port: this.config.port,
        protocol: this.config.protocol,
        cacheEnabled: this.config.cacheEnabled,
        maxRetries: this.config.maxRetries,
        timeout: this.config.timeout
      }
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear()
    Logger.info('HestiaCP cache cleared')
  }

  /**
   * Reset circuit breaker manually
   */
  resetCircuitBreaker(): void {
    this.circuitBreaker.state = 'closed'
    this.circuitBreaker.failures = 0
    this.circuitBreaker.lastFailureTime = 0
    this.circuitBreaker.successCount = 0
    Logger.info('HestiaCP circuit breaker reset manually')
  }

  /**
   * Get system alerts and warnings
   */
  async getAlerts(): Promise<{
    critical: string[]
    warnings: string[]
    info: string[]
  }> {
    const alerts = {
      critical: [] as string[],
      warnings: [] as string[],
      info: [] as string[]
    }

    // Circuit breaker alerts
    if (this.circuitBreaker.state === 'open') {
      alerts.critical.push('Circuit breaker is OPEN - service unavailable')
    } else if (this.circuitBreaker.state === 'half-open') {
      alerts.warnings.push('Circuit breaker is HALF-OPEN - testing recovery')
    }

    // Rate limiting alerts
    if (this.rateLimiter.tokens === 0) {
      alerts.warnings.push('Rate limit reached - requests throttled')
    }

    // Error rate alerts
    const errorRate = this.metrics.totalRequests > 0 ?
      (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0

    if (errorRate > 50) {
      alerts.critical.push(`High error rate: ${errorRate.toFixed(1)}%`)
    } else if (errorRate > 20) {
      alerts.warnings.push(`Elevated error rate: ${errorRate.toFixed(1)}%`)
    }

    // Response time alerts
    if (this.metrics.averageResponseTime > 10000) { // 10 seconds
      alerts.critical.push(`Slow response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    } else if (this.metrics.averageResponseTime > 5000) { // 5 seconds
      alerts.warnings.push(`Elevated response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    }

    // Health check alerts
    if (!this.metrics.isHealthy) {
      alerts.critical.push('Health check failed - service may be down')
    }

    // Cache alerts
    if (this.cache.size > 1000) {
      alerts.warnings.push(`Large cache size: ${this.cache.size} entries`)
    }

    return alerts
  }

  /**
   * Test connection to HestiaCP with detailed status
   */
  async testConnection(): Promise<{
    success: boolean
    message: string
    details?: any
  }> {
    try {
      this.validateConfig()
      const startTime = Date.now()
      const result = await this.executeCommand('v-list-sys-info')
      const responseTime = Date.now() - startTime

      // Get additional system information
      let diskInfo = null
      let userStats = null

      try {
        diskInfo = await this.executeCommand('v-list-sys-disk')
        userStats = await this.executeCommand('v-list-users', { format: 'json' })
      } catch (error) {
        Logger.warn('Additional system info check failed:', error)
      }

      return {
        success: true,
        message: 'Connection successful',
        details: {
          responseTime,
          systemInfo: result,
          diskInfo,
          userCount: userStats ? Object.keys(userStats).length : 'unknown',
          circuitBreakerState: this.circuitBreaker.state,
          cacheSize: this.cache.size,
          rateLimiterTokens: this.rateLimiter.tokens
        }
      }
    } catch (error: any) {
      const errorType = this.classifyError(error)
      return {
        success: false,
        message: `Connection failed: ${error.message}`,
        details: {
          errorType,
          code: error.code,
          circuitBreakerState: this.circuitBreaker.state,
          recentFailures: this.circuitBreaker.failures
        }
      }
    }
  }

  /**
   * Create a hosting account in HestiaCP with validation and rollback
   */
  async createAccount(account: HestiaCPAccount): Promise<any> {

    Logger.info(`Creating HestiaCP account: ${account.username}`)

    // Validate inputs
    this.validateInput('username', account.username)
    this.validateInput('domain', account.domain)
    this.validateInput('email', account.email)
    this.validateInput('password', account.password)

    let userCreated = false
    let domainAdded = false

    try {
      // Create user account
      await this.executeCommand('v-add-user', {
        user: account.username,
        password: account.password,
        email: account.email,
        package: account.package || 'default',
        fname: account.username,
        lname: 'User'
      })
      userCreated = true

      // Add domain
      await this.executeCommand('v-add-domain', {
        user: account.username,
        domain: account.domain
      })
      domainAdded = true

      Logger.info(`HestiaCP account created successfully: ${account.username}`)
      return { success: true, username: account.username, domain: account.domain }
    } catch (error: any) {
      // Se for erro de validação (usuário já existe - código 4), lançar imediatamente sem rollback
      if (error.type === HestiaCPErrorType.VALIDATION && error.message && (
        error.message.toLowerCase().includes('already exists') ||
        error.message.toLowerCase().includes('já existe')
      )) {
        Logger.error(`❌ Usuário ${account.username} já existe no HestiaCP`)
        throw new HestiaCPError(
          `Usuário ${account.username} já existe no HestiaCP`,
          HestiaCPErrorType.VALIDATION
        )
      }

      // Rollback on failure (apenas se usuário ou domínio foram criados)
      Logger.error(`Failed to create account ${account.username}, performing rollback`, error)

      if (domainAdded) {
        try {
          await this.executeCommand('v-delete-domain', {
            user: account.username,
            domain: account.domain
          })
        } catch (rollbackError) {
          Logger.error(`Domain rollback failed for ${account.username}`, rollbackError)
        }
      }

      if (userCreated) {
        try {
          await this.executeCommand('v-delete-user', {
            user: account.username,
            confirmed: 'yes'
          })
        } catch (rollbackError) {
          Logger.error(`User rollback failed for ${account.username}`, rollbackError)
        }
      }

      throw error
    }
  }

  /**
   * Suspend a hosting account
   */
  async suspendAccount(username: string): Promise<any> {
    Logger.info(`Suspending HestiaCP account: ${username}`)

    await this.executeCommand('v-suspend-user', {
      user: username
    })

    Logger.info(`HestiaCP account suspended: ${username}`)
    return { success: true }
  }

  /**
   * Unsuspend a hosting account
   */
  async unsuspendAccount(username: string): Promise<any> {
    Logger.info(`Unsuspending HestiaCP account: ${username}`)

    await this.executeCommand('v-unsuspend-user', {
      user: username
    })

    Logger.info(`HestiaCP account unsuspended: ${username}`)
    return { success: true }
  }

  /**
   * Terminate a hosting account
   */
  async terminateAccount(username: string): Promise<any> {
    Logger.info(`Terminating HestiaCP account: ${username}`)

    await this.executeCommand('v-delete-user', {
      user: username,
      confirmed: 'yes'
    })

    Logger.info(`HestiaCP account terminated: ${username}`)
    return { success: true }
  }

  /**
   * Change user password
   */
  async changeUserPassword(username: string, newPassword: string): Promise<any> {
    Logger.info(`Changing HestiaCP password for user: ${username}`)

    await this.executeCommand('v-change-user-password', {
      user: username,
      password: newPassword
    })

    Logger.info(`HestiaCP password changed for user: ${username}`)
    return { success: true }
  }

  /**
   * Create database for Habbo server
   */
  async createDatabase(database: HestiaCPDatabase): Promise<any> {
    const dbName = `${database.username}_h`
    Logger.info(`Creating HestiaCP database: ${dbName}`)

    // Create database
    // v-add-database USER DATABASE DBUSER DBPASS
    // database e dbuser sempre serão "h"
    await this.executeCommand('v-add-database', {
      user: database.username,
      db: 'h',
      dbuser: 'h',
      dbpass: database.password
    })
    Logger.info(`HestiaCP database created: ${dbName}`)
    return { success: true, database: dbName, user: database.username }
  }

  /**
   * Delete database
   */
  async deleteDatabase(username: string, database: string): Promise<any> {
    Logger.info(`Deleting HestiaCP database: ${database}`)

    await this.executeCommand('v-delete-database', {
      user: username,
      db: database
    })

    Logger.info(`HestiaCP database deleted: ${database}`)
    return { success: true }
  }

  /**
   * Create FTP account for file access
   */
  async createFTPAccount(username: string, password: string, domain: string): Promise<any> {
    Logger.info(`Creating HestiaCP FTP account for: ${username}`)

    await this.executeCommand('v-add-web-domain-ftp', {
      user: username,
      domain: domain,
      ftp_user: username,
      ftp_password: password,
      ftp_path: '/'
    })

    Logger.info(`HestiaCP FTP account created: ${username}`)
    return { success: true, ftp_user: username, domain: domain }
  }

  /**
   * Get account information
   */
  async getAccountInfo(username: string): Promise<any> {
    const result = await this.executeCommand('v-list-user', {
      user: username,
      format: 'json'
    })

    return result
  }

  /**
   * Get disk usage for account
   */
  async getDiskUsage(username: string): Promise<any> {
    try {
      // Tentar usar v-list-sys-disk para obter informações de disco do sistema
      const diskInfo = await this.executeCommand('v-list-sys-disk', {
        format: 'json'
      })

      // Por enquanto, retornar valores simulados baseados no plano
      // TODO: Implementar cálculo real baseado nos dados do HestiaCP
      return {
        used: 5120, // 5GB usado (simulado)
        total: 10240, // 10GB total (simulado)
        percentage: 50
      }
    } catch (error) {
      Logger.warn(`Erro ao obter uso de disco via HestiaCP, usando valores padrão: ${error.message}`)

      // Retornar valores padrão em caso de erro
      return {
        used: 1024, // 1GB usado
        total: 5120, // 5GB total
        percentage: 20
      }
    }
  }

  /**
   * Create SSL certificate for domain with validation
   */
  async createSSL(
    username: string,
    domain: string,
    options: {
      email?: string
      staging?: boolean
      force?: boolean
      aliases?: string[]
    } = {}
  ): Promise<{
    success: boolean
    domain: string
    certificate?: string
    validUntil?: Date
    message?: string
  }> {
    Logger.info(`Creating SSL certificate for: ${domain}`)

    try {
      // Validate inputs
      this.validateInput('username', username)
      this.validateInput('domain', domain)

      const params: any = {
        user: username,
        domain: domain
      }

      if (options.email) {
        this.validateInput('email', options.email)
        params.email = options.email
      }

      if (options.staging) params.staging = 'yes'
      if (options.force) params.force = 'yes'

      // Add aliases if provided
      if (options.aliases && options.aliases.length > 0) {
        params.aliases = options.aliases.join(',')
      }

      await this.executeCommand('v-add-letsencrypt-domain', params)

      // Get certificate information
      let certInfo = null
      try {
        const certs = await this.executeCommand('v-list-letsencrypt-domain', {
          user: username,
          domain: domain,
          format: 'json'
        })
        certInfo = certs?.[domain]
      } catch (error) {
        Logger.warn(`Could not retrieve certificate info for ${domain}`, error)
      }

      Logger.info(`SSL certificate created for: ${domain}`)
      return {
        success: true,
        domain: domain,
        certificate: certInfo?.CRT || 'auto-generated',
        validUntil: certInfo?.VALID_TO ? new Date(certInfo.VALID_TO) : undefined
      }
    } catch (error: any) {
      Logger.error(`SSL certificate creation failed for ${domain}:`, error)
      return {
        success: false,
        domain: domain,
        message: error.message
      }
    }
  }

  /**
   * Remove SSL certificate
   */
  async removeSSL(username: string, domain: string): Promise<{
    success: boolean
    domain: string
    message?: string
  }> {
    try {
      Logger.info(`Removing SSL certificate for: ${domain}`)

      this.validateInput('username', username)
      this.validateInput('domain', domain)

      await this.executeCommand('v-delete-letsencrypt-domain', {
        user: username,
        domain: domain
      })

      Logger.info(`SSL certificate removed for: ${domain}`)
      return {
        success: true,
        domain: domain
      }
    } catch (error: any) {
      Logger.error(`SSL certificate removal failed for ${domain}:`, error)
      return {
        success: false,
        domain: domain,
        message: error.message
      }
    }
  }

  /**
   * Create domain redirect
   */
  async createRedirect(
    username: string,
    domain: string,
    from: string,
    to: string,
    type: 'permanent' | 'temporary' = 'permanent'
  ): Promise<{
    success: boolean
    domain: string
    from: string
    to: string
    message?: string
  }> {
    try {
      Logger.info(`Creating redirect for ${domain}: ${from} -> ${to}`)

      this.validateInput('username', username)
      this.validateInput('domain', domain)

      await this.executeCommand('v-add-web-domain-redirect', {
        user: username,
        domain: domain,
        src: from,
        target: to,
        type: type
      })

      Logger.info(`Redirect created for ${domain}`)
      return {
        success: true,
        domain,
        from,
        to
      }
    } catch (error: any) {
      Logger.error(`Redirect creation failed for ${domain}:`, error)
      return {
        success: false,
        domain,
        from,
        to,
        message: error.message
      }
    }
  }

  /**
   * Remove domain redirect
   */
  async removeRedirect(username: string, domain: string, from: string): Promise<{
    success: boolean
    domain: string
    from: string
    message?: string
  }> {
    try {
      Logger.info(`Removing redirect for ${domain}: ${from}`)

      this.validateInput('username', username)
      this.validateInput('domain', domain)

      await this.executeCommand('v-delete-web-domain-redirect', {
        user: username,
        domain: domain,
        src: from
      })

      Logger.info(`Redirect removed for ${domain}`)
      return {
        success: true,
        domain,
        from
      }
    } catch (error: any) {
      Logger.error(`Redirect removal failed for ${domain}:`, error)
      return {
        success: false,
        domain,
        from,
        message: error.message
      }
    }
  }

  /**
   * Create email account for notifications
   */
  async createEmailAccount(username: string, email: string, password: string): Promise<any> {
    Logger.info(`Creating email account: ${email}`)

    await this.executeCommand('v-add-mail-domain', {
      user: username,
      domain: email.split('@')[1]
    })

    await this.executeCommand('v-add-mail-account', {
      user: username,
      domain: email.split('@')[1],
      account: email.split('@')[0],
      password: password
    })

    Logger.info(`Email account created: ${email}`)
    return { success: true, email: email }
  }

  /**
   * Backup user account with progress tracking
   */
  async backupAccount(
    username: string,
    options: {
      type?: 'full' | 'incremental'
      compression?: 'gzip' | 'bzip2'
      exclude?: string[]
      notification?: boolean
    } = {}
  ): Promise<{
    success: boolean
    backupName?: string
    message?: string
    estimatedTime?: number
  }> {
    Logger.info(`Creating backup for account: ${username}`)

    try {
      // Validate inputs
      this.validateInput('username', username)

      const params: any = {
        user: username
      }

      // Add optional parameters
      if (options.type) params.type = options.type
      if (options.compression) params.compression = options.compression
      if (options.exclude && options.exclude.length > 0) {
        params.exclude = options.exclude.join(',')
      }

      const result = await this.executeCommand('v-backup-user', params)

      // Generate backup name (HestiaCP usually returns this in result)
      const backupName = result.backup || `${username}_${new Date().toISOString().split('T')[0]}`

      Logger.info(`Backup created for account: ${username}`, { backupName })

      return {
        success: true,
        backupName,
        estimatedTime: 300 // 5 minutes estimated for completion
      }
    } catch (error: any) {
      Logger.error(`Backup failed for account ${username}:`, error)
      return {
        success: false,
        message: error.message
      }
    }
  }

  /**
   * List user backups with detailed information
   */
  async listBackups(username: string): Promise<{
    success: boolean
    backups?: Record<string, {
      size: number
      date: string
      type: string
      status: 'complete' | 'incomplete' | 'corrupted'
    }>
    totalSize?: number
    count?: number
    message?: string
  }> {
    try {
      Logger.info(`Listing backups for user: ${username}`)

      // Validate inputs
      this.validateInput('username', username)

      const result = await this.executeCommand('v-list-user-backups', {
        user: username,
        format: 'json'
      })

      if (!result || Object.keys(result).length === 0) {
        return {
          success: true,
          backups: {},
          totalSize: 0,
          count: 0
        }
      }

      // Process and enhance backup information
      const processedBackups: Record<string, any> = {}
      let totalSize = 0

      for (const [backupName, backupData] of Object.entries(result)) {
        const data = backupData as any
        const size = parseInt(data.SIZE) || 0
        totalSize += size

        processedBackups[backupName] = {
          size,
          date: data.DATE || data.CREATED || 'unknown',
          type: data.TYPE || 'full',
          status: data.STATUS || 'complete'
        }
      }

      Logger.info(`Backups listed for user: ${username}`, {
        count: Object.keys(processedBackups).length,
        totalSize
      })

      return {
        success: true,
        backups: processedBackups,
        totalSize,
        count: Object.keys(processedBackups).length
      }
    } catch (error: any) {
      Logger.error(`Error listing backups for user ${username}:`, error)
      return {
        success: false,
        message: error.message,
        backups: {},
        totalSize: 0,
        count: 0
      }
    }
  }

  /**
   * Restore user account from backup with validation
   */
  async restoreAccount(
    username: string,
    backup: string,
    options: {
      validate?: boolean
      force?: boolean
      notification?: boolean
    } = {}
  ): Promise<{
    success: boolean
    message?: string
    estimatedTime?: number
  }> {
    Logger.info(`Restoring account from backup: ${username}`, { backup })

    try {
      // Validate inputs
      this.validateInput('username', username)
      if (!backup || backup.trim() === '') {
        throw new HestiaCPError('Backup name is required', HestiaCPErrorType.VALIDATION)
      }

      // Validate backup exists if requested
      if (options.validate) {
        const backups = await this.listBackups(username)
        if (!backups.success || !backups.backups || !backups.backups[backup]) {
          throw new HestiaCPError(`Backup ${backup} not found`, HestiaCPErrorType.VALIDATION)
        }
      }

      const params: any = {
        user: username,
        backup: backup
      }

      if (options.force) params.force = 'yes'

      await this.executeCommand('v-restore-user', params)

      Logger.info(`Account restored from backup: ${username}`, { backup })

      return {
        success: true,
        estimatedTime: 600 // 10 minutes estimated for completion
      }
    } catch (error: any) {
      Logger.error(`Restore failed for account ${username}:`, error)
      return {
        success: false,
        message: error.message
      }
    }
  }

  /**
   * Get backup status (for async operations)
   */
  async getBackupStatus(username: string, backupName: string): Promise<{
    success: boolean
    status?: 'running' | 'completed' | 'failed'
    progress?: number
    message?: string
  }> {
    try {
      // Check if backup exists and get its status
      const backups = await this.listBackups(username)
      if (!backups.success || !backups.backups) {
        return {
          success: false,
          message: 'Could not retrieve backup information'
        }
      }

      const backup = backups.backups[backupName]
      if (!backup) {
        return {
          success: false,
          status: 'failed',
          message: 'Backup not found'
        }
      }

      // For now, we assume completed if it exists
      // In a real implementation, you might check system processes or logs
      return {
        success: true,
        status: 'completed',
        progress: 100
      }
    } catch (error: any) {
      Logger.error(`Error checking backup status for ${username}:${backupName}:`, error)
      return {
        success: false,
        message: error.message
      }
    }
  }

  /**
   * List available packages
   */
  async listPackages(): Promise<any> {
    const result = await this.executeCommand('v-list-user-packages', {
      format: 'json'
    })

    return result
  }

  /**
   * Get system information
   */
  async getSystemInfo(): Promise<any> {
    const result = await this.executeCommand('v-list-sys-info', {
      format: 'json'
    })

    return result
  }

  /**
   * Add domain to hosting account with validation and advanced features
   */
  async addDomain(
    username: string,
    domain: string,
    options: {
      ssl?: boolean
      redirects?: { from: string; to: string; type: 'permanent' | 'temporary' }[]
      aliases?: string[]
    } = {}
  ): Promise<{
    success: boolean
    domain: string
    ssl?: boolean
    message?: string
  }> {
    try {
      Logger.info(`Adding domain ${domain} to account ${username}`)

      // Validate inputs
      this.validateInput('username', username)
      this.validateInput('domain', domain)

      // Remove protocol from domain if present
      const cleanDomain = domain.replace(/^https?:\/\//, '')

      // Verificar se o usuário existe
      try {
        const existingUser = await this.executeCommand('v-list-user', {
          user: username,
          format: 'json'
        })
        if (!existingUser || Object.keys(existingUser).length === 0) {
          Logger.warn(`User ${username} does not exist in HestiaCP`)
          return {
            success: false,
            domain: cleanDomain,
            message: `User ${username} does not exist`
          }
        }
      } catch (error: any) {
        // Se o erro indicar que o usuário não existe, retornar erro
        if (error.message && (error.message.includes('not found') || error.message.includes('does not exist'))) {
          Logger.warn(`User ${username} does not exist in HestiaCP`)
          return {
            success: false,
            domain: cleanDomain,
            message: `User ${username} does not exist`
          }
        }
        // Se houver outro erro, apenas logar e continuar (pode ser problema de conexão)
        Logger.warn(`Could not verify if user ${username} exists, continuing...`, error)
      }

      // Check if domain already exists for this user
      try {
        const existingDomains = await this.executeCommand('v-list-web-domains', {
          user: username,
          format: 'json'
        })

        if (existingDomains && existingDomains[cleanDomain]) {
          Logger.warn(`Domain ${cleanDomain} already exists for user ${username}`)
          return {
            success: false,
            domain: cleanDomain,
            message: 'Domain already exists for this user'
          }
        }
      } catch (error) {
        Logger.warn(`Could not check existing domains for ${username}, continuing...`, error)
      }

      // Verificar se o domínio já existe em qualquer conta (busca global)
      try {
        const allDomains = await this.executeCommand('v-list-web-domains', {
          format: 'json'
        })

        if (allDomains && allDomains[cleanDomain]) {
          Logger.warn(`Domain ${cleanDomain} already exists in HestiaCP (different user)`)
          return {
            success: false,
            domain: cleanDomain,
            message: `Domain ${cleanDomain} already exists in HestiaCP`
          }
        }
      } catch (error) {
        Logger.warn(`Could not check if domain ${cleanDomain} exists globally, continuing...`, error)
      }

      // Add domain
      await this.executeCommand('v-add-domain', {
        user: username,
        domain: cleanDomain
      })

      // Configure SSL if requested
      let sslConfigured = false
      if (options.ssl) {
        try {
          await this.createSSL(username, cleanDomain)
          sslConfigured = true
        } catch (sslError) {
          Logger.warn(`SSL configuration failed for ${cleanDomain}, continuing...`, sslError)
        }
      }

      // Configure redirects if provided
      if (options.redirects && options.redirects.length > 0) {
        for (const redirect of options.redirects) {
          try {
            await this.executeCommand('v-add-web-domain-redirect', {
              user: username,
              domain: cleanDomain,
              src: redirect.from,
              target: redirect.to,
              type: redirect.type === 'permanent' ? 'permanent' : 'temporary'
            })
          } catch (redirectError) {
            Logger.warn(`Redirect configuration failed for ${cleanDomain}`, redirectError)
          }
        }
      }

      // Configure aliases if provided
      if (options.aliases && options.aliases.length > 0) {
        for (const alias of options.aliases) {
          try {
            await this.executeCommand('v-add-web-domain-alias', {
              user: username,
              domain: cleanDomain,
              alias: alias
            })
          } catch (aliasError) {
            Logger.warn(`Alias configuration failed for ${cleanDomain}: ${alias}`, aliasError)
          }
        }
      }

      Logger.info(`Domain ${cleanDomain} added to account ${username}`)
      return {
        success: true,
        domain: cleanDomain,
        ssl: sslConfigured
      }
    } catch (error: any) {
      Logger.error(`Error adding domain ${domain} to account ${username}:`, error)
      return {
        success: false,
        domain: domain.replace(/^https?:\/\//, ''),
        message: error.message
      }
    }
  }

  /**
   * Remove domain from hosting account with cleanup
   */
  async removeDomain(
    username: string,
    domain: string,
    options: {
      removeSSL?: boolean
      removeBackups?: boolean
    } = {}
  ): Promise<{
    success: boolean
    domain: string
    message?: string
  }> {
    try {
      Logger.info(`Removing domain ${domain} from account ${username}`)

      // Validate inputs
      this.validateInput('username', username)
      this.validateInput('domain', domain)

      // Remove protocol from domain if present
      const cleanDomain = domain.replace(/^https?:\/\//, '')

      // Remove SSL certificate if requested
      if (options.removeSSL) {
        try {
          await this.executeCommand('v-delete-letsencrypt-domain', {
            user: username,
            domain: cleanDomain
          })
        } catch (sslError) {
          Logger.warn(`SSL removal failed for ${cleanDomain}, continuing...`, sslError)
        }
      }

      // Remove domain
      await this.executeCommand('v-delete-domain', {
        user: username,
        domain: cleanDomain
      })

      // Remove associated backups if requested
      if (options.removeBackups) {
        try {
          const backups = await this.listBackups(username)
          if (backups) {
            // Remove backups containing the domain name
            for (const [backupName, backupData] of Object.entries(backups)) {
              if (backupName.includes(cleanDomain.replace('.', '_'))) {
                await this.executeCommand('v-delete-user-backup', {
                  user: username,
                  backup: backupName
                })
              }
            }
          }
        } catch (backupError) {
          Logger.warn(`Backup cleanup failed for ${cleanDomain}, continuing...`, backupError)
        }
      }

      Logger.info(`Domain ${cleanDomain} removed from account ${username}`)
      return {
        success: true,
        domain: cleanDomain
      }
    } catch (error: any) {
      Logger.error(`Error removing domain ${domain} from account ${username}:`, error)
      return {
        success: false,
        domain: domain.replace(/^https?:\/\//, ''),
        message: error.message
      }
    }
  }

  /**
   * Deletar conta de usuário no HestiaCP
   */
  async deleteAccount(username: string): Promise<boolean> {
    try {
      Logger.info(`Deletando conta ${username} no HestiaCP`)

      // Primeiro, deletar todos os domínios do usuário
      try {
        // Como não temos listDomains, vamos tentar remover domínios comuns
        const commonDomains = [`${username}.galaxyservers.com.br`, `hotel-${username}.com`]
        for (const domain of commonDomains) {
          try {
            await this.removeDomain(username, domain)
            Logger.debug(`Domínio ${domain} removido para usuário ${username}`)
          } catch (error) {
            // Ignora erro se domínio não existir
          }
        }
      } catch (error) {
        Logger.warn(`Erro ao remover domínios:`, error)
      }

      // Deletar bancos de dados do usuário
      try {
        // Como não temos listDatabases, vamos tentar remover bancos comuns
        const commonDatabases = [`${username}_h`, `${username}_hotel`]
        for (const database of commonDatabases) {
          try {
            await this.deleteDatabase(username, 'database')
            Logger.debug(`Banco ${database} removido para usuário ${username}`)
          } catch (error) {
            // Ignora erro se banco não existir
          }
        }
      } catch (error) {
        Logger.warn(`Erro ao remover bancos:`, error)
      }

      // Por fim, deletar a conta do usuário
      await this.executeCommand('v-delete-user', {
        user: username,
        restart: 'yes'
      })

      Logger.info(`Conta ${username} deletada com sucesso no HestiaCP`)
      return true

    } catch (error) {
      Logger.error(`Erro ao deletar conta ${username} no HestiaCP:`, error)
      return false
    }
  }

  /**
   * List DNS records for a domain
   */
  async listDNSRecords(username: string, domain: string): Promise<any> {
    try {
      Logger.info(`Listing DNS records for domain: ${domain}`)

      this.validateInput('domain', domain)

      const records = await this.executeCommand('v-list-dns-records', {
        user: username,
        format: 'json'
      })

      // Filter records for the specific domain
      const domainRecords = Object.entries(records || {})
        .filter(([key, value]: [string, any]) => key.includes(domain))
        .map(([key, value]: [string, any]) => ({
          id: key,
          ...value
        }))

      Logger.info(`Found ${domainRecords.length} DNS records for ${domain}`)
      return domainRecords
    } catch (error) {
      Logger.error(`Error listing DNS records for ${domain}:`, error)
      return []
    }
  }

  /**
   * Add DNS record
   */
  async addDNSRecord(username: string, domain: string, record: {
    name: string
    type: string
    value: string
    ttl?: number
  }): Promise<any> {
    try {
      Logger.info(`Adding DNS record for ${domain}: ${record.type} ${record.name}`)

      this.validateInput('domain', domain)

      const params: any = {
        user: username,
        domain: domain,
        record: record.name,
        type: record.type,
        value: record.value
      }

      if (record.ttl) {
        params.ttl = record.ttl.toString()
      }

      await this.executeCommand('v-add-dns-record', params)

      Logger.info(`DNS record added successfully for ${domain}`)
      return { success: true }
    } catch (error) {
      Logger.error(`Error adding DNS record for ${domain}:`, error)
      throw error
    }
  }

  /**
   * Delete DNS record
   */
  async deleteDNSRecord(username: string, domain: string, recordId: string): Promise<any> {
    try {
      Logger.info(`Deleting DNS record ${recordId} for ${domain}`)

      this.validateInput('domain', domain)

      await this.executeCommand('v-delete-dns-record', {
        user: username,
        domain: domain,
        record: recordId
      })

      Logger.info(`DNS record deleted successfully for ${domain}`)
      return { success: true }
    } catch (error) {
      Logger.error(`Error deleting DNS record for ${domain}:`, error)
      throw error
    }
  }

  /**
   * Update domain for user
   */
  async updateUserDomain(oldDomain: string, newDomain: string, username: string): Promise<any> {
    try {
      Logger.info(`Updating domain from ${oldDomain} to ${newDomain} for user ${username}`)

      this.validateInput('domain', oldDomain)
      this.validateInput('domain', newDomain)

      // Remove old domain
      await this.removeDomain(username, oldDomain)

      // Add new domain with full setup
      await this.addDomain(username, {
        domain: newDomain,
        aliases: [],
        enableSSL: true,
        enableRedirect: false,
        redirectUrl: '',
        enableFTP: true,
        ftpUsername: username,
        ftpPassword: this.generatePassword(),
        ftpPath: `/home/${username}/web/${newDomain}/public_html`
      })

      Logger.info(`Domain updated successfully from ${oldDomain} to ${newDomain}`)
      return { success: true, oldDomain, newDomain }
    } catch (error) {
      Logger.error(`Error updating domain from ${oldDomain} to ${newDomain}:`, error)
      throw error
    }
  }
}
