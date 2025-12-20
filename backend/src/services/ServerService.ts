import Database from '@/config/database'
import { Server, CreateServerRequest, UpdateServerRequest } from '@/types'
import { Logger } from '@/utils/logger'
import { HestiaCPService } from './HestiaCPService'
import { EmulatorService } from './EmulatorService'
import { CMSService } from './CMSService'
import { DatabaseService } from './DatabaseService'
import { PortService } from './PortService'
import { ResellerService } from './ResellerService'
import { LogService } from './LogService'
import { FileService } from './FileService'
import { ApiKeyService } from './ApiKeyService'
import { UserService } from './UserService'
import * as fs from 'fs/promises'
import * as path from 'path'

interface ServerCacheEntry {
  data: any
  timestamp: number
  ttl: number
}

interface ServerMetrics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageResponseTime: number
  lastHealthCheck: Date | null
  isHealthy: boolean
}

interface ServerCircuitBreaker {
  state: 'closed' | 'open' | 'half-open'
  failures: number
  lastFailureTime: number
  successCount: number
  failureThreshold: number
  recoveryTimeout: number
  successThreshold: number
}

enum ServerErrorType {
  DATABASE = 'database',
  VALIDATION = 'validation',
  PROCESSING = 'processing',
  DEPENDENCY = 'dependency'
}

class ServerError extends Error {
  constructor(
    message: string,
    public type: ServerErrorType,
    public code?: string,
    public originalError?: any
  ) {
    super(message)
    this.name = 'ServerError'
  }
}

export class ServerService {
  private db = Database.getInstance()
  private hestiaCP = new HestiaCPService()
  private emulator = new EmulatorService()
  private cms = new CMSService()
  private databaseService = new DatabaseService()
  private tools = new PortService()
  private resellerService = new ResellerService()
  private logService = new LogService()
  private apiKeyService = new ApiKeyService()
  private userService = new UserService()
  private cache: Map<string, ServerCacheEntry>
  private metrics: ServerMetrics
  private circuitBreaker: ServerCircuitBreaker
  private cacheEnabled: boolean
  private cacheTTL: number

  constructor() {
    this.cache = new Map()
    this.cacheEnabled = process.env.SERVER_CACHE_ENABLED !== 'false'
    this.cacheTTL = parseInt(process.env.SERVER_CACHE_TTL || '300000') // 5 minutes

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
      failureThreshold: parseInt(process.env.SERVER_CIRCUIT_FAILURE_THRESHOLD || '5'),
      recoveryTimeout: parseInt(process.env.SERVER_CIRCUIT_RECOVERY_TIMEOUT || '60000'),
      successThreshold: parseInt(process.env.SERVER_CIRCUIT_SUCCESS_THRESHOLD || '3')
    }

    // Periodic cache cleanup
    setInterval(() => this.cleanExpiredCache(), 60000)

    // Health check inicial - DISABLED TEMPORARILY
    // this.performHealthCheck().catch(() => {
    //   Logger.warn('Initial server service health check failed')
    // })
  }

  // Standardized support methods
  private validateServerInput(data: Partial<CreateServerRequest>): void {
    if (data.hotel_name && !/^[a-zA-Z0-9\s\-_.]{1,50}$/.test(data.hotel_name)) {
      throw new ServerError('Invalid hotel name format', ServerErrorType.VALIDATION)
    }
    // Username deve conter apenas letras minúsculas e números (sem caracteres especiais)
    if (data.username && !/^[a-z0-9]{1,32}$/.test(data.username)) {
      throw new ServerError('Invalid username format - apenas letras minúsculas e números permitidos', ServerErrorType.VALIDATION)
    }
    // Validar formato do domínio (aceita com ou sem http/https)
    if (data.hotel_url) {
      const cleanUrl = data.hotel_url.trim().replace(/^https?:\/\//i, '').split('/')[0]
      // Validar formato de domínio básico
      const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/
      if (!domainRegex.test(cleanUrl)) {
        throw new ServerError('Formato de domínio inválido', ServerErrorType.VALIDATION)
      }
    }
  }

  private checkCircuitBreaker(): boolean {
    const now = Date.now()
    if (this.circuitBreaker.state === 'open' &&
        now - this.circuitBreaker.lastFailureTime > this.circuitBreaker.recoveryTimeout) {
      this.circuitBreaker.state = 'half-open'
      this.circuitBreaker.successCount = 0
      Logger.info('Server circuit breaker transitioned to half-open state')
      return true
    }
    return this.circuitBreaker.state !== 'open'
  }

  private updateCircuitBreaker(success: boolean): void {
    if (success) {
      if (this.circuitBreaker.state === 'half-open' &&
          ++this.circuitBreaker.successCount >= this.circuitBreaker.successThreshold) {
        this.circuitBreaker.state = 'closed'
        this.circuitBreaker.failures = 0
        Logger.info('Server circuit breaker transitioned to closed state')
      }
    } else if (++this.circuitBreaker.failures >= this.circuitBreaker.failureThreshold) {
      this.circuitBreaker.state = 'open'
      this.circuitBreaker.lastFailureTime = Date.now()
      Logger.warn('Server circuit breaker opened')
    }
  }

  private cleanExpiredCache(): void {
    const now = Date.now()
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.timestamp + entry.ttl) this.cache.delete(key)
    }
  }

  private getCache(key: string): any | null {
    if (!this.cacheEnabled) return null
    const entry = this.cache.get(key)
    if (!entry || Date.now() > entry.timestamp + entry.ttl) {
      this.cache.delete(key)
      return null
    }
    return entry.data
  }

  private setCache(key: string, data: any, ttl?: number): void {
    if (!this.cacheEnabled) return
    this.cache.set(key, { data, timestamp: Date.now(), ttl: ttl || this.cacheTTL })
  }

  private updateMetrics(startTime: number, success: boolean): void {
    const responseTime = Date.now() - startTime
    this.metrics.totalRequests++
    if (success) this.metrics.successfulRequests++
    else this.metrics.failedRequests++
    this.metrics.averageResponseTime =
      (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / this.metrics.totalRequests
    this.updateCircuitBreaker(success)
  }

  private async performHealthCheck(): Promise<void> {
    try {
      await this.db.query('SELECT 1 FROM servers LIMIT 1')
      await this.hestiaCP.testConnection()
      this.metrics.isHealthy = true
      this.metrics.lastHealthCheck = new Date()
      Logger.debug('Server service health check passed')
    } catch (error) {
      this.metrics.isHealthy = false
      this.metrics.lastHealthCheck = new Date()
      Logger.warn('Server service health check failed:', error)
    }
  }

  /**
   * Função de retry para operações que podem falhar temporariamente
   */
  private async retryOperation<T>(
    operation: () => Promise<T>,
    operationName: string,
    maxRetries: number = 3,
    delayMs: number = 1000
  ): Promise<T | false> {
    let lastError: any = null

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await operation()
        if (attempt > 1) {
          Logger.info(`✅ ${operationName} bem-sucedido na tentativa ${attempt}`)
        }
        return result
      } catch (error: any) {
        lastError = error
        if (attempt < maxRetries) {
          const waitTime = delayMs * attempt // Exponential backoff
          Logger.warn(`⚠️ ${operationName} falhou na tentativa ${attempt}/${maxRetries}. Tentando novamente em ${waitTime}ms...`)
          await new Promise(resolve => setTimeout(resolve, waitTime))
        } else {
          Logger.error(`❌ ${operationName} falhou após ${maxRetries} tentativas:`, error)
        }
      }
    }

    return false
  }

  /**
   * Busca todos os servidores
   */
  async findAll(): Promise<Server[]> {
    try {
      const sql = `
        SELECT s.*, p.name as plan_name, p.hestia_name, p.disk_space
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        ORDER BY s.created_at DESC
      `

      const rows = await this.db.query(sql)

      return rows.map(row => ({
        id: row.id,
        client_email: row.client_email,
        username: row.username,
        password: row.password,
        is_suspended: Boolean(row.is_suspended),
        plan_id: row.plan_id,
        plan_name: row.plan_name,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_id: row.cms_id,
        tcp_port: row.tcp_port,
        mus_port: row.mus_port,
        nitro_port: row.nitro_port,
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }))
    } catch (error) {
      Logger.error('Erro ao buscar servidores:', error)
      throw error
    }
  }

  /**
   * Busca servidor por ID
   */
  async findById(id: number): Promise<Server | null> {
    try {
      const sql = `
        SELECT s.*, p.name as plan_name, p.description as plan_description
        FROM servers s
        LEFT JOIN plans p ON s.plan_id = p.id
        WHERE s.id = ?
      `

      const rows = await this.db.query(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        client_email: row.client_email,
        username: row.username,
        password: row.password,
        is_suspended: row.is_suspended,
        plan_id: row.plan_id,
        plan_name: row.plan_name,
        plan: {
          id: row.plan_id,
          name: row.plan_name,
          description: row.plan_description
        },
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        tcp_port: row.tcp_port,
        mus_port: row.mus_port,
        nitro_port: row.nitro_port,
        reseller_id: row.reseller_id || null,
        owner_type: (row.reseller_id && row.reseller_id > 0) ? 'reseller' : 'admin',
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }
    } catch (error) {
      Logger.error('Erro ao buscar servidor por ID:', error)
      throw error
    }
  }

  /**
   * Busca servidor por domínio (hotel_url normalizado)
   */
  async findByDomain(domain: string): Promise<Server | null> {
    try {
      // Normalizar domínio para comparação (remover http/https e paths)
      const normalizedDomain = domain.trim().replace(/^https?:\/\//i, '').split('/')[0]

      const sql = `
        SELECT s.*, p.name as plan_name, p.hestia_code as hestia_code, p.disk_space
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        WHERE s.hotel_url = ?
      `

      const rows = await this.db.query(sql, [normalizedDomain])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      // Calcular dono_tipo baseado em reseller_id (NULL/0 = admin, qualquer ID = reseller)
      const ownerType = (row.reseller_id && row.reseller_id > 0) ? 'reseller' : 'admin'

      return {
        id: row.id,
        client_email: row.client_email,
        username: row.username,
        password: row.password,
        is_suspended: Boolean(row.is_suspended),
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_id: row.cms_id,
        tcp_port: row.tcp_port,
        mus_port: row.mus_port,
        nitro_port: row.nitro_port,
        dono_tipo: ownerType,
        reseller_id: row.reseller_id || null,
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }
    } catch (error) {
      Logger.error('Erro ao buscar servidor por domínio:', error)
      throw error
    }
  }

  /**
   * Busca servidor por email do cliente (para API do usuário)
   */
  async findByClientEmailFromUser(userId: number): Promise<Server | null> {
    try {
      // Primeiro buscar o email do usuário
      const userSql = 'SELECT email FROM users WHERE id = ?'
      const userRows = await this.db.query(userSql, [userId]) as any[]

      if (userRows.length === 0) {
        return null
      }

      const userEmail = userRows[0].email

      // Agora buscar o servidor pelo email do cliente
      const serverSql = `
        SELECT s.*, p.name as plan_name, p.hestia_code as hestia_code, p.disk_space
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        WHERE s.client_email = ?
        AND s.is_suspended = FALSE
        ORDER BY s.created_at DESC
        LIMIT 1
      `
      const rows = await this.db.query(serverSql, [userEmail]) as any[]

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        client_email: row.client_email,
        username: row.usuario,
        password: row.senha,
        is_suspended: row.is_suspended,
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_id: row.cms_id,
        tcp_port: row.tcp_port,
        mus_port: row.mus_port,
        nitro_port: row.nitro_port,
        data_criacao: row.created_at,
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }
    } catch (error) {
      Logger.error('Erro ao buscar servidor por email do usuário:', error)
      return null
    }
  }

  /**
   * Formata um username para o padrão: apenas letras minúsculas e números (sem caracteres especiais)
   */
  private formatUsername(username: string): string {
    if (!username) return ''
    // Converter para minúsculo e remover TODOS os caracteres especiais (incluindo underscore)
    // Manter apenas letras e números
    return username.toLowerCase().replace(/[^a-z0-9]/g, '')
  }

  /**
   * Gera um username único baseado no domínio (similar ao cPanel)
   * Pega a primeira parte do domínio, remove todos os caracteres especiais,
   * mantém apenas letras e números, tudo minúsculo, e adiciona sufixo numérico se necessário
   */
  private async generateUsernameFromDomain(domain: string): Promise<string> {
    // Extrair a primeira parte do domínio (antes do primeiro ponto) e converter para minúsculo
    const domainParts = domain.toLowerCase().split('.')
    let baseUsername = domainParts[0] || domain.toLowerCase()

    // Formatar username (remover caracteres especiais, manter apenas letras e números)
    baseUsername = this.formatUsername(baseUsername)

    // Limitar tamanho máximo (HestiaCP geralmente permite até 32 caracteres)
    // Deixamos espaço para sufixo numérico (máximo 4 dígitos)
    const maxLength = 28
    if (baseUsername.length > maxLength) {
      baseUsername = baseUsername.substring(0, maxLength)
    }

    // Garantir que não está vazio
    if (!baseUsername || baseUsername.length === 0) {
      baseUsername = 'user'
    }

    // Verificar se o username base já existe
    let username = baseUsername
    let counter = 1

    // Tentar até encontrar um username único (máximo 9999 tentativas)
    while (counter < 10000) {
      const existing = await this.findByUsername(username)
      if (!existing) {
        // Username disponível no banco
        break
      } else {
        // Username já existe no banco, tentar próximo
        username = `${baseUsername}${counter}`
        counter++
      }
    }

    if (counter >= 10000) {
      throw new Error('Não foi possível gerar um username único após 9999 tentativas')
    }

    Logger.info(`✅ Username gerado do domínio: ${domain} -> ${username}`)
    return username
  }

  /**
   * Busca servidor por usuário
   */
  async findByUsername(username: string): Promise<Server | null> {
    try {
      const sql = `
        SELECT s.*, p.name as plan_name, p.hestia_code as hestia_code, p.disk_space
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        WHERE s.username = ?
      `

      const rows = await this.db.query(sql, [username])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        client_email: row.client_email,
        username: row.username,
        password: row.password,
        is_suspended: Boolean(row.is_suspended),
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_id: row.cms_id,
        tcp_port: row.tcp_port,
        mus_port: row.mus_port,
        nitro_port: row.nitro_port,
        dono_tipo: (row.reseller_id && row.reseller_id > 0) ? 'reseller' : 'admin',
        reseller_id: row.reseller_id || null,
        data_criacao: row.created_at,
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }
    } catch (error) {
      Logger.error('Erro ao buscar servidor por usuário:', error)
      throw error
    }
  }

  /**
   * Cria um novo servidor (fluxo completo)
   */
  async create(data: CreateServerRequest, cmsId?: number): Promise<Server> {
    const transaction = await this.db.getPool().getConnection()

    try {
      await transaction.beginTransaction()

      // 0. Validar que hotel_url existe antes de normalizar
      if (!data.hotel_url) {
        await transaction.rollback()
        throw new Error('hotel_url é obrigatório')
      }

      // 0. Normalizar hotel_url (remover http:// e https://)
      let cleanDomain = String(data.hotel_url).trim()
      cleanDomain = cleanDomain.replace(/^https?:\/\//i, '') // Remove http:// ou https://
      cleanDomain = cleanDomain.replace(/\/$/, '') // Remove barra final se houver
      cleanDomain = cleanDomain.split('/')[0] // Pega apenas o domínio (remove path se houver)

      Logger.info(`🌐 Domínio normalizado: ${cleanDomain} (original: ${data.hotel_url})`)

      // 0.0. Gerar ou formatar username
      if (!data.username || data.username.trim() === '') {
        // Username não fornecido: gerar baseado no domínio (para módulo WHMCS)
        Logger.info('📝 Username não fornecido, gerando baseado no domínio...')
        data.username = await this.generateUsernameFromDomain(cleanDomain)
        Logger.info(`✅ Username gerado: ${data.username}`)
      } else {
        // Username fornecido: formatar para padrão (apenas letras minúsculas e números)
        const originalUsername = data.username
        data.username = this.formatUsername(data.username)
        if (data.username !== originalUsername) {
          Logger.info(`📝 Username formatado: "${originalUsername}" -> "${data.username}"`)
        }

        // Validar que o username formatado não está vazio
        if (!data.username || data.username.length === 0) {
          await transaction.rollback()
          throw new Error('Username inválido após formatação (deve conter pelo menos uma letra ou número)')
        }
      }

      Logger.info(`🏨 Iniciando criação de servidor: ${data.username}`)

      // 0.1. Validar duplicatas ANTES de qualquer operação custosa
      Logger.info('🔍 Verificando duplicatas de usuário e domínio...')

      const existingByUsername = await this.findByUsername(data.username)
      if (existingByUsername) {
        await transaction.rollback()
        Logger.error(`❌ Usuário ${data.username} já existe`)
        throw new Error(`Usuário ${data.username} já está em uso`)
      }

      const existingByDomain = await this.findByDomain(cleanDomain)
      if (existingByDomain) {
        await transaction.rollback()
        Logger.error(`❌ Domínio ${cleanDomain} já está em uso`)
        throw new Error(`O domínio ${cleanDomain} já está cadastrado para outro servidor`)
      }

      Logger.info('✅ Nenhuma duplicata encontrada')

      // Atualizar data.hotel_url com o domínio limpo
      data.hotel_url = cleanDomain

      // 1. Buscar CMS padrão se não especificada (OBRIGATÓRIA)
      let finalCmsId = cmsId
      if (!finalCmsId) {
        Logger.info('🔍 Buscando CMS padrão...')
        const defaultCms = await this.cms.getDefault()
        if (!defaultCms) {
          Logger.error('❌ Nenhuma CMS padrão encontrada. É obrigatório ter uma CMS padrão cadastrada.')
          throw new Error('Nenhuma CMS padrão encontrada. Cadastre uma CMS e defina-a como padrão antes de criar hotéis.')
        }
        finalCmsId = defaultCms.id
        Logger.info(`✅ CMS padrão encontrada: ${defaultCms.name} (ID: ${finalCmsId})`)
      } else {
        Logger.info(`✅ Usando CMS especificada: ID ${finalCmsId}`)
      }

      // 2. Buscar última release ativa da DB (OBRIGATÓRIA)
      Logger.info('🔍 Buscando última release ativa da database...')
      const latestDbRelease = await this.databaseService.getActiveRelease()
      if (!latestDbRelease) {
        Logger.error('❌ Nenhuma release de database ativa encontrada. É obrigatório ter uma release ativa cadastrada.')
        throw new Error('Nenhuma release de database ativa encontrada. Cadastre uma release de database e ative-a antes de criar hotéis.')
      }
      if (!latestDbRelease.file_path) {
        Logger.error('❌ Release de database encontrada mas sem arquivo SQL.')
        throw new Error('A release de database ativa não possui arquivo SQL. Verifique o upload do arquivo.')
      }
      Logger.info(`✅ Release de database encontrada: ${latestDbRelease.name} v${latestDbRelease.version}`)

      // 3. Get available ports
      const tcpPort = await this.tools.getNextTcpPort()
      const musPort = await this.tools.getNextMusPort()
      const nitroPort = await this.tools.getNextNitroPort()
      Logger.info(`🔌 Portas alocadas: TCP=${tcpPort}, MUS=${musPort}, Nitro=${nitroPort}`)

      // 4. Buscar plano
      const planoSql = 'SELECT hestia_code FROM plans WHERE id = ?'
      const planoRows = await transaction.execute(planoSql, [data.plan_id]) as any[]
      if (planoRows.length === 0) {
        throw new Error('Plano não encontrado')
      }
      const planHestiaCode = planoRows[0].hestia_code
      Logger.info(`📦 Plano encontrado: ${planHestiaCode}`)

      // 5. Criar conta no HestiaCP (com retry)
      Logger.info('🔧 Criando conta no HestiaCP...')
      const hestiaSuccess = await this.retryOperation(
        () => this.hestiaCP.createAccount({
          username: data.username,
          password: data.password,
          email: data.client_email,
          domain: cleanDomain, // Usar domínio limpo (sem http/https)
          package: planHestiaCode
        }),
        'criar conta no HestiaCP',
        3,
        2000
      )

      if (!hestiaSuccess) {
        throw new Error('Falha ao criar conta no HestiaCP após múltiplas tentativas')
      }
      Logger.info('✅ Conta criada no HestiaCP')
      // Nota: O domínio já foi adicionado dentro de createAccount()
      Logger.info('✅ Domínio adicionado no HestiaCP (feito durante criação da conta)')

      // 7. Criar banco de dados no HestiaCP (com retry)
      Logger.info('💾 Criando banco de dados no HestiaCP...')
      const dbName = `${data.username}_h`
      const dbSuccess = await this.retryOperation(
        () => this.hestiaCP.createDatabase({
          username: data.username,
          password: data.password
        }),
        'criar banco de dados no HestiaCP',
        3,
        2000
      )

      if (!dbSuccess) {
        throw new Error('Falha ao criar banco de dados no HestiaCP após múltiplas tentativas')
      }
      Logger.info(`✅ Banco de dados criado: ${dbName}`)

      // 8. Inserir servidor no banco (ANTES de popular o banco do usuário)
      // Fazer isso primeiro para garantir que temos o serverId e a transação é commitada
      // Inserir servidor - reseller_id: NULL = admin, qualquer ID = revendedor
      const serverSql = `
        INSERT INTO servers (
          client_email, username, password, plan_id, hotel_url, hotel_name,
          tcp_port, mus_port, nitro_port, created_at, is_suspended, cms_id,
          reseller_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), FALSE, ?, ?)
      `

      const result = await transaction.execute(serverSql, [
        data.client_email,
        data.username,
        data.password,
        data.plan_id,
        cleanDomain, // Salvar apenas o domínio (sem http/https)
        data.hotel_name,
        tcpPort,
        musPort,
        nitroPort,
        finalCmsId || null,
        data.reseller_id && data.reseller_id > 0 ? data.reseller_id : null // NULL para admin, ID para revendedor
      ]) as any

      const serverId = result.insertId
      Logger.info(`✅ Servidor inserido no banco (ID: ${serverId})`)

      // Commit da transação ANTES de operações que usam conexões diferentes
      // Isso evita problemas de conexão fechada
      await transaction.commit()

      // 9. Popular banco de dados com release (OBRIGATÓRIO) - FORA da transação
      // Isso usa conexão separada (banco do usuário) e não deve estar dentro da transação principal
      Logger.info('📥 Populando banco de dados com release...')
      await this.populateDatabase(data.username, data.password, dbName, latestDbRelease.file_path)
      Logger.info('✅ Banco de dados populado com sucesso')

      // 10. Instalar CMS se disponível (FORA da transação - usa file system)
      if (finalCmsId) {
        Logger.info(`📦 Instalando CMS (ID: ${finalCmsId})...`)
        await this.installCMS(serverId, finalCmsId)
        Logger.info('✅ CMS instalada')
      }

      // 11. Preparar emulador (FORA da transação - usa file system)
      Logger.info('⚙️ Preparando emulador...')
      await this.prepareEmulator(serverId)
      Logger.info('✅ Emulador preparado')

      // 9. Atualizar RAM usada pelo revendedor (se aplicável)
      if (data.reseller_id) {
        try {
          // Obter RAM do plano do servidor
          const planSql = 'SELECT emulator_ram FROM plans WHERE id = ?'
          const planResult = await this.db.query(planSql, [data.plan_id])
          const planMemory = planResult[0]?.emulator_ram || 256 // Default 256MB

          // Incrementar RAM usada pelo revendedor
          await this.db.query(
            'UPDATE reseller_accounts SET used_memory = used_memory + ?, updated_at = NOW() WHERE id = ?',
            [planMemory, data.reseller_id]
          )

          Logger.info(`RAM atualizada para revendedor ${data.reseller_id}: +${planMemory}MB`)
        } catch (memoryError) {
          Logger.error('Erro ao atualizar RAM do revendedor:', memoryError)
          // Não falhar a criação por causa disso
        }
      }

      Logger.info(`Servidor criado com sucesso: ${data.username} (ID: ${serverId})`)

      return await this.findById(serverId) as Server

    } catch (error: any) {
      // Verificar se é erro de timeout
      const isTimeout = error?.message?.includes('timeout') ||
                       error?.code === 'ETIMEDOUT' ||
                       error?.code === 'ECONNRESET' ||
                       error?.statusCode === 408 ||
                       error?.message?.includes('Request timeout')

      if (isTimeout) {
        Logger.error(`⏱️ Timeout durante criação do servidor: ${data.username}`)
      } else {
        Logger.error('Erro ao criar servidor:', error)
      }

      // Rollback da transação se ainda não foi commitada
      try {
        if (transaction) {
          await transaction.rollback()
        }
      } catch (rollbackError) {
        Logger.error('Erro ao fazer rollback da transação:', rollbackError)
      }

      // Cleanup completo: reverter tudo que foi criado
      try {
        // Verificar se o servidor foi inserido no banco (após commit)
        if (data.username) {
          const existingServer = await this.findByUsername(data.username)
          if (existingServer) {
            Logger.info(`🗑️ Servidor encontrado no banco (ID: ${existingServer.id}), removendo...`)

            // Remover servidor do banco
            await this.db.query('DELETE FROM servers WHERE id = ?', [existingServer.id])
            Logger.info(`✅ Servidor removido do banco`)
          }
        }
      } catch (dbError) {
        Logger.error('Erro ao verificar/remover servidor do banco:', dbError)
      }

      // Cleanup no HestiaCP
      try {
        if (data.username && process.env.HESTIA_ENABLED === 'true') {
          Logger.info(`🧹 Iniciando cleanup no HestiaCP para usuário: ${data.username}`)

          // Tentar deletar conta (isso também remove domínio e banco de dados)
          try {
            await this.hestiaCP.deleteAccount(data.username)
            Logger.info(`✅ Conta HestiaCP removida: ${data.username}`)
          } catch (deleteError: any) {
            // Se a conta não existe, não é erro crítico
            if (!deleteError.message?.includes("doesn't exist") &&
                !deleteError.message?.includes("não existe")) {
              Logger.warn(`⚠️ Erro ao deletar conta HestiaCP: ${deleteError.message}`)

              // Tentar remover recursos individualmente usando métodos públicos
              try {
                const cleanDomain = String(data.hotel_url || '').trim()
                  .replace(/^https?:\/\//i, '')
                  .split('/')[0]

                if (cleanDomain) {
                  // Usar método público se existir, senão apenas logar
                  Logger.info(`Tentando remover domínio ${cleanDomain} do usuário ${data.username}`)
                  // Nota: deleteAccount já remove domínio e banco, mas se falhar, tentamos aqui
                }
              } catch (domainError) {
                Logger.warn('Erro ao remover domínio:', domainError)
              }
            } else {
              Logger.info(`ℹ️ Conta HestiaCP não existe (já foi removida ou não foi criada)`)
            }
          }
        }
      } catch (cleanupError) {
        Logger.error('Erro no cleanup do HestiaCP:', cleanupError)
      }

      // Limpar cache
      try {
        this.cache.clear()
      } catch (cacheError) {
        Logger.warn('Erro ao limpar cache:', cacheError)
      }

      // Se foi timeout, lançar erro específico
      if (isTimeout) {
        throw new Error('Timeout durante criação do servidor. Todos os recursos foram revertidos.')
      }

      throw error
    } finally {
      try {
        if (transaction) {
          transaction.release()
        }
      } catch (releaseError) {
        Logger.warn('Erro ao liberar conexão:', releaseError)
      }
    }
  }

  /**
   * Atualiza servidor
   */
  async update(id: number, data: UpdateServerRequest): Promise<Server | null> {
    try {
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (data.hotel_name !== undefined) {
        updateFields.push('hotel_name = ?')
        updateValues.push(data.hotel_name)
      }
      if (data.client_email !== undefined) {
        updateFields.push('client_email = ?')
        updateValues.push(data.client_email)
      }
      if (data.hotel_url !== undefined) {
        // Normalizar domínio (remover http:// e https://)
        let cleanDomain = data.hotel_url.trim()
        cleanDomain = cleanDomain.replace(/^https?:\/\//i, '') // Remove http:// ou https://
        cleanDomain = cleanDomain.replace(/\/$/, '') // Remove barra final se houver
        cleanDomain = cleanDomain.split('/')[0] // Pega apenas o domínio (remove path se houver)

        updateFields.push('hotel_url = ?')
        updateValues.push(cleanDomain) // Salvar apenas o domínio (sem http/https)
        Logger.info(`🌐 Domínio normalizado no update: ${cleanDomain} (original: ${data.hotel_url})`)
      }
      if (data.is_suspended !== undefined) {
        updateFields.push('is_suspended = ?')
        updateValues.push(data.is_suspended)
      }
      if (data.plano !== undefined) {
        updateFields.push('plano = ?')
        updateValues.push(data.plano)
      }

      if (updateFields.length === 0) {
        return await this.findById(id)
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `UPDATE servers SET ${updateFields.join(', ')} WHERE id = ?`

      await this.db.query(sql, updateValues)

      // Clear cache after update
      this.cache.clear()

      return await this.findById(id)
    } catch (error) {
      Logger.error('Erro ao atualizar servidor:', error)
      throw error
    }
  }

  /**
   * Troca o domínio de um servidor
   */
  async changeDomain(id: number, newDomain: string, userId: number): Promise<Server | null> {
    const transaction = await this.db.getPool().getConnection()

    try {
      await transaction.beginTransaction()

      // 1. Buscar servidor existente
      const server = await this.findById(id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // 2. Limpar domínios (remover protocolo e normalizar)
      const oldDomain = server.hotel_url.replace(/^https?:\/\//i, '').replace(/\/$/, '').split('/')[0]
      let cleanNewDomain = newDomain.trim()
      cleanNewDomain = cleanNewDomain.replace(/^https?:\/\//i, '') // Remove http:// ou https://
      cleanNewDomain = cleanNewDomain.replace(/\/$/, '') // Remove barra final se houver
      cleanNewDomain = cleanNewDomain.split('/')[0] // Pega apenas o domínio (remove path se houver)

      Logger.info(`Iniciando troca de domínio: ${oldDomain} -> ${cleanNewDomain} para servidor ${id}`)

      // 3. Verificar se o novo domínio já está sendo usado (no banco de dados)
      const existingServer = await transaction.execute(
        'SELECT id, username FROM servers WHERE hotel_url LIKE ? AND id != ?',
        [`%${cleanNewDomain}%`, id]
      )

      if (existingServer.length > 0) {
        throw new Error(`O domínio ${cleanNewDomain} já está sendo usado por outro servidor`)
      }

      // 4. Tentar adicionar o domínio no HestiaCP (ele já verifica se existe internamente)
      Logger.info(`Adicionando domínio ${cleanNewDomain} à conta do usuário ${server.username}`)
      const addDomainSuccess = await this.hestiaCP.addDomain(server.username, cleanNewDomain)
      if (!addDomainSuccess) {
        throw new Error(`Falha ao adicionar o domínio ${cleanNewDomain} à conta do usuário`)
      }
      Logger.info(`Domínio ${cleanNewDomain} adicionado com sucesso à conta ${server.username}`)

      // 5. Após confirmar que o domínio foi adicionado com sucesso, mover arquivos
      // Obter caminhos das pastas public_html
      const oldPublicHtmlPath = `/home/${server.username}/web/${oldDomain}/public_html`
      const newPublicHtmlPath = `/home/${server.username}/web/${cleanNewDomain}/public_html`

      Logger.info(`Movendo arquivos de ${oldPublicHtmlPath} para ${newPublicHtmlPath}`)

      try {
        // Verificar se a pasta antiga existe
        const fs = require('fs').promises
        const { exec } = require('child_process')
        const util = require('util')
        const execAsync = util.promisify(exec)

        try {
          await fs.access(oldPublicHtmlPath)
        } catch (error) {
          Logger.warn(`Pasta public_html antiga não encontrada: ${oldPublicHtmlPath}`)
          throw new Error('Pasta public_html do domínio antigo não encontrada')
        }

        // Criar pasta do novo domínio se não existir
        await execAsync(`mkdir -p "${newPublicHtmlPath}"`)

        // Mover todo o conteúdo da pasta antiga para a nova
        await execAsync(`mv "${oldPublicHtmlPath}"/* "${newPublicHtmlPath}/" 2>/dev/null || true`)
        await execAsync(`mv "${oldPublicHtmlPath}"/.* "${newPublicHtmlPath}/" 2>/dev/null || true`)

        Logger.info(`Arquivos movidos com sucesso de ${oldDomain} para ${cleanNewDomain}`)

      } catch (fileError) {
        Logger.error('Erro ao mover arquivos:', fileError)
        throw new Error('Falha ao mover arquivos da public_html')
      }

      // 6. Após mover os arquivos com sucesso, remover o domínio antigo
      Logger.info(`Removendo domínio antigo ${oldDomain} da conta ${server.username}`)
      const removeDomainSuccess = await this.hestiaCP.removeDomain(server.username, oldDomain)
      if (!removeDomainSuccess) {
        Logger.error(`Falha ao remover domínio antigo ${oldDomain} do HestiaCP`)
        // Isso é crítico - se não conseguimos remover o domínio antigo,
        // pode causar conflitos. Vamos registrar mas não falhar a operação
        // pois os arquivos já foram movidos
        Logger.warn('AVISO: Domínio antigo não foi removido. Pode causar conflitos.')
      } else {
        Logger.info(`Domínio antigo ${oldDomain} removido com sucesso`)
      }

      // 7. Atualizar o banco de dados com o novo domínio (apenas domínio, sem protocolo)
      await transaction.execute(
        'UPDATE servers SET hotel_url = ?, updated_at = NOW() WHERE id = ?',
        [cleanNewDomain, id] // Salvar apenas o domínio (sem http/https)
      )

      // 8. Registrar log de auditoria usando o novo sistema
      try {
        await this.logService.logAdminAction(
          userId,
          'SERVER_DOMAIN_CHANGED',
          `Domínio do servidor "${server.hotel_name}" alterado para "${cleanNewDomain}"`,
          id,
          'high'
        )
      } catch (logError) {
        Logger.warn('Erro ao registrar log de auditoria:', logError)
      }

      await transaction.commit()

      Logger.info(`Troca de domínio concluída com sucesso: ${oldDomain} -> ${cleanNewDomain} para servidor ${id}`)

      // Retornar servidor atualizado
      return await this.findById(id)

    } catch (error) {
      await transaction.rollback()
      Logger.error('Erro ao trocar domínio:', error)
      throw error
    } finally {
      transaction.release()
    }
  }

  /**
   * Remove servidor
   */
  async delete(id: number): Promise<boolean> {
    const transaction = await this.db.getPool().getConnection()

    try {
      await transaction.beginTransaction()

      const server = await this.findById(id)
      if (!server) {
        return false
      }

      Logger.info(`Removendo servidor: ${server.username}`)

      // 0. Decrementar RAM usada pelo revendedor (se aplicável)
      if (server.reseller_id) {
        try {
          // Obter RAM do plano do servidor
          const planSql = 'SELECT emulator_ram FROM plans WHERE id = ?'
          const planResult = await this.db.query(planSql, [server.plan_id])
          const planMemory = (planResult[0] as any)?.emulator_ram || 256 // Padrão 256MB

          // Decrementar RAM usada pelo revendedor
          await transaction.execute(
            'UPDATE reseller_accounts SET used_memory = GREATEST(0, used_memory - ?), updated_at = NOW() WHERE id = ?',
            [planMemory, server.reseller_id]
          )

          Logger.info(`RAM atualizada para revendedor ${server.reseller_id}: -${planMemory}MB`)
        } catch (memoryError) {
          Logger.error('Erro ao atualizar RAM do revendedor:', memoryError)
          // Não falhar a remoção por causa disso
        }
      }

      // 1. Parar e remover emulador
      const emulator = await this.emulator.findByServerId(id)
      if (emulator) {
        await this.emulator.removeInstance(emulator)
      }

      // 2. Remover conta do HestiaCP
      await this.hestiaCP.deleteAccount(server.username)

      // 3. Remover do banco
      const sql = 'DELETE FROM servers WHERE id = ?'
      await transaction.execute(sql, [id])

      await transaction.commit()

      // Clear cache after delete
      this.cache.clear()

      Logger.info(`Servidor removido: ${server.username}`)
      return true

    } catch (error) {
      await transaction.rollback()
      Logger.error('Erro ao remover servidor:', error)
      throw error
    } finally {
      transaction.release()
    }
  }

  /**
   * Suspende servidor
   */
  async suspend(id: number): Promise<boolean> {
    try {
      const server = await this.findById(id)
      if (!server) {
        return false
      }

      Logger.info(`Suspendendo servidor: ${server.username}`)

      // Suspender no HestiaCP
      const hestiaSuccess = await this.hestiaCP.suspendAccount(server.username)

      if (hestiaSuccess) {
        // Atualizar status no banco
        await this.update(id, { bloqueado: true })

        // Suspender emulador se existir
        const emulator = await this.emulator.findByServerId(id)
        if (emulator && emulator.status === 'running') {
          await this.emulator.stopEmulator(emulator)
        }

        Logger.info(`Servidor suspenso: ${server.username}`)
        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao suspender servidor:', error)
      return false
    }
  }

  /**
   * Reativa servidor
   */
  async unsuspend(id: number): Promise<boolean> {
    try {
      const server = await this.findById(id)
      if (!server) {
        return false
      }

      Logger.info(`Reativando servidor: ${server.username}`)

      // Reativar no HestiaCP
      const hestiaSuccess = await this.hestiaCP.unsuspendAccount(server.username)

      if (hestiaSuccess) {
        // Atualizar status no banco
        await this.update(id, { bloqueado: false })

        Logger.info(`Servidor reativado: ${server.username}`)
        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao reativar servidor:', error)
      return false
    }
  }

  /**
   * Instala CMS no servidor
   */
  async installCMS(serverId: number, cmsId: number): Promise<void> {
    try {
      const server = await this.findById(serverId)
      const cmsData = await this.cms.findById(cmsId)

      if (!server || !cmsData) {
        throw new Error('Servidor ou CMS não encontrados')
      }

      if (!cmsData.file_path) {
        throw new Error(`CMS ${cmsData.name} não possui arquivo ZIP cadastrado`)
      }

      Logger.info(`📦 Instalando CMS ${cmsData.name} no servidor ${server.username}`)

      // 1. Obter path da hospedagem do usuário
      const domain = server.hotel_url.replace(/^https?:\/\//, '').replace(/\/$/, '')
      const hostingPath = `/home/${server.username}/web/${domain}/public_html`
      Logger.info(`📁 Path da hospedagem: ${hostingPath}`)

      // 2. Verificar se o arquivo ZIP da CMS existe
      const cmsZipPath = path.isAbsolute(cmsData.file_path)
        ? cmsData.file_path
        : path.join(process.cwd(), cmsData.file_path)

      Logger.info(`📦 Verificando arquivo ZIP: ${cmsZipPath}`)
      try {
        await fs.access(cmsZipPath)
      } catch (error) {
        throw new Error(`Arquivo ZIP da CMS não encontrado: ${cmsZipPath}`)
      }

      // 3. Limpar conteúdo existente da public_html antes de extrair
      const { exec } = require('child_process')
      const util = require('util')
      const execAsync = util.promisify(exec)

      Logger.info(`🗑️ Limpando conteúdo existente da public_html...`)
      try {
        // Verificar se o diretório existe
        await fs.access(hostingPath)

        // Remover todo conteúdo do diretório (mas manter o diretório)
        await execAsync(`rm -rf "${hostingPath}"/* "${hostingPath}"/.* 2>/dev/null || true`)
        Logger.info(`✅ Conteúdo da public_html limpo`)
      } catch (error) {
        // Se o diretório não existe, apenas criar
        Logger.info(`📁 Diretório não existe, criando...`)
        await execAsync(`mkdir -p "${hostingPath}"`)
      }

      // 4. Extrair ZIP no path da hospedagem
      Logger.info(`📦 Extraindo ZIP da CMS para ${hostingPath}...`)
      const fileService = new FileService()
      const extractSuccess = await fileService.extractZip(cmsZipPath, hostingPath)

      if (!extractSuccess) {
        throw new Error('Falha ao extrair arquivo ZIP da CMS')
      }
      Logger.info(`✅ ZIP extraído com sucesso`)

      // 5. Obter ou criar API key do usuário
      Logger.info(`🔑 Obtendo API key do usuário...`)
      let userApiKey = ''
      try {
        // Buscar usuário pelo email do servidor
        const user = await this.userService.findByEmail(server.client_email)

        if (user) {
          // Buscar API key principal do usuário
          const apiKeys = await this.apiKeyService.findByUserId(user.id)
          let apiKey = apiKeys.find(key => key.is_active && key.name === 'Principal')

          // Se não existir, criar uma nova
          if (!apiKey) {
            Logger.info(`🔑 Criando API key principal para o usuário...`)
            apiKey = await this.apiKeyService.createApiKey(user.id, {
              name: 'Principal',
              permissions: ['emulator.manage', 'badges.upload', 'badges.view', 'users.view', 'logs.view', 'dashboard.view']
            })
          }

          userApiKey = apiKey.api_key
          Logger.info(`✅ API key obtida para o usuário`)
        } else {
          Logger.warn(`⚠️ Usuário não encontrado pelo email ${server.client_email}. Gerando API key temporária...`)
          // Gerar uma API key temporária se o usuário não existir
          const crypto = require('crypto')
          userApiKey = crypto.randomBytes(32).toString('hex')
        }
      } catch (apiKeyError) {
        Logger.error(`❌ Erro ao obter/criar API key:`, apiKeyError)
        // Gerar uma API key temporária em caso de erro
        const crypto = require('crypto')
        userApiKey = crypto.randomBytes(32).toString('hex')
        Logger.warn(`⚠️ Usando API key temporária gerada`)
      }

      // 6. Criar arquivo de configuração se config_path e config_content estiverem definidos
      if (cmsData.config_path && cmsData.config_content) {
        Logger.info(`📝 Criando arquivo de configuração: ${cmsData.config_path}`)

        const configFilePath = path.join(hostingPath, cmsData.config_path)
        const configDir = path.dirname(configFilePath)

        // Criar diretório do arquivo de configuração se não existir
        await execAsync(`mkdir -p "${configDir}"`)

        // Substituir variáveis no config_content se necessário
        let configContent = cmsData.config_content
        configContent = configContent.replace(/\{DOMAIN\}/g, domain)
        configContent = configContent.replace(/\{USERNAME\}/g, server.username)
        configContent = configContent.replace(/\{HOTELNAME\}/g, server.hotel_name || server.username)
        configContent = configContent.replace(/\{USERAPIKEY\}/g, userApiKey)
        configContent = configContent.replace(/\{DB_NAME\}/g, `${server.username}_h`)
        configContent = configContent.replace(/\{DB_USER\}/g, `${server.username}_h`)
        configContent = configContent.replace(/\{DB_PASSWORD\}/g, server.password)
        configContent = configContent.replace(/\{DB_HOST\}/g, 'localhost')
        // Adicionar variáveis de portas do emulador
        configContent = configContent.replace(/\{TCP_PORT\}/g, String(server.tcp_port || ''))
        configContent = configContent.replace(/\{MUS_PORT\}/g, String(server.mus_port || ''))
        configContent = configContent.replace(/\{NITRO_PORT\}/g, String(server.nitro_port || ''))

        // Escrever arquivo de configuração
        await fs.writeFile(configFilePath, configContent, 'utf8')
        Logger.info(`✅ Arquivo de configuração criado: ${configFilePath}`)
      } else {
        Logger.warn(`⚠️ CMS não possui config_path ou config_content definido. Arquivo de configuração não será criado.`)
      }

      // 7. Executar composer install se ativo
      if (cmsData.run_composer_install) {
        Logger.info(`🎵 Executando composer install em ${hostingPath}...`)
        try {
          // Executar composer install no diretório da hospedagem
          const { stdout, stderr } = await execAsync(`cd "${hostingPath}" && composer install --no-interaction --prefer-dist`, {
            timeout: 300000, // 5 minutos timeout
            maxBuffer: 1024 * 1024 * 10 // 10MB buffer
          })

          if (stderr && !stderr.includes('Warning')) {
            Logger.warn(`⚠️ Composer install gerou warnings: ${stderr}`)
          }

          Logger.info(`✅ Composer install executado com sucesso`)
        } catch (composerError: any) {
          Logger.error(`❌ Erro ao executar composer install:`, composerError)
          // Não falhar a instalação por causa do composer, apenas logar o erro
          Logger.warn(`⚠️ Continuando instalação mesmo com erro no composer install`)
        }
      } else {
        Logger.info(`ℹ️ Composer install não está ativo para esta CMS`)
      }

      // 8. Ajustar permissões dos arquivos
      Logger.info(`🔐 Ajustando permissões dos arquivos...`)
      try {
        await execAsync(`chown -R ${server.username}:${server.username} "${hostingPath}"`)
        await execAsync(`find "${hostingPath}" -type d -exec chmod 755 {} \\;`)
        await execAsync(`find "${hostingPath}" -type f -exec chmod 644 {} \\;`)
        Logger.info(`✅ Permissões ajustadas`)
      } catch (permError) {
        Logger.warn(`⚠️ Erro ao ajustar permissões (continuando):`, permError)
      }

      // 9. Atualizar cms_id no servidor
      await this.db.query('UPDATE servers SET cms_id = ? WHERE id = ?', [cmsId, serverId])

      Logger.info(`✅ CMS ${cmsData.name} instalada com sucesso no servidor ${server.username}`)

    } catch (error) {
      Logger.error('❌ Erro ao instalar CMS:', error)
      throw error
    }
  }

  /**
   * Prepara emulador para o servidor
   */
  private async prepareEmulator(serverId: number): Promise<void> {
    try {
      const server = await this.findById(serverId)
      if (!server) {
        return
      }

      Logger.info(`⚙️ Preparando emulador para ${server.username}`)

      // Criar instância do emulador (já copia arquivos de default)
      const instance = await this.emulator.createInstance(serverId, server.username)

      // Gerar configuração do emulador
      Logger.info(`📝 Gerando configuração do emulador...`)
      await this.emulator.generateConfig(instance)
      Logger.info(`✅ Configuração do emulador gerada`)

    } catch (error) {
      Logger.error('❌ Erro ao preparar emulador:', error)
      // Não lançar erro pois emulador pode ser configurado depois
    }
  }

  /**
   * Popula banco de dados com release SQL
   */
  private async populateDatabase(username: string, password: string, dbName: string, sqlFilePath: string): Promise<void> {
    try {
      Logger.info(`📥 Populando banco ${dbName} com arquivo ${sqlFilePath}`)

      // Usar o método existente de reinstalação
      await this.reinstallUserDatabase(username, sqlFilePath)

      Logger.info(`✅ Banco ${dbName} populado com sucesso`)
    } catch (error) {
      Logger.error(`❌ Erro ao popular banco ${dbName}:`, error)
      throw error
    }
  }

  /**
   * Reinicia servidor completo (CMS + Emulador)
   */
  async restart(id: number): Promise<boolean> {
    try {
      const server = await this.findById(id)
      if (!server) {
        return false
      }

      Logger.info(`Reiniciando servidor: ${server.username}`)

      // Reiniciar emulador se existir
      const emulator = await this.emulator.findByServerId(id)
      if (emulator) {
        await this.emulator.restartEmulator(emulator)
      }

      // Reiniciar serviços no HestiaCP se necessário
      // await this.hestiaCP.restartService('nginx')
      // await this.hestiaCP.restartService('php-fpm')

      Logger.info(`Servidor reiniciado: ${server.username}`)
      return true

    } catch (error) {
      Logger.error('Erro ao reiniciar servidor:', error)
      return false
    }
  }

  /**
   * Obtém estatísticas dos servidores
   */
  async getStatistics(): Promise<{
    total: number
    active: number
    suspended: number
    byPlan: Record<number, number>
  }> {
    try {
      const servers = await this.findAll()

      const stats = {
        total: servers.length,
        active: servers.filter(s => !s.is_suspended).length,
        suspended: servers.filter(s => s.is_suspended).length,
        byPlan: {} as Record<number, number>
      }

      servers.forEach(server => {
        stats.byPlan[server.plan_id] = (stats.byPlan[server.plan_id] || 0) + 1
      })

      return stats
    } catch (error) {
      Logger.error('Erro ao obter estatísticas:', error)
      return { total: 0, active: 0, suspended: 0, byPlan: {} }
    }
  }

  /**
   * Lista servidores por plano
   */
  async findByPlan(planId: number): Promise<Server[]> {
    try {
      const sql = `
        SELECT s.*, p.name as plan_name, p.hestia_code as hestia_code, p.disk_space
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        WHERE s.plan_id = ?
        ORDER BY s.created_at DESC
      `

      const rows = await this.db.query(sql, [planId])

      return rows.map(row => ({
        id: row.id,
        client_email: row.client_email,
        username: row.usuario,
        password: row.senha,
        is_suspended: row.is_suspended,
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_id: row.cms_id,
        tcp_port: row.tcp_port,
        mus_port: row.mus_port,
        nitro_port: row.nitro_port,
        data_criacao: row.created_at,
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }))
    } catch (error) {
      Logger.error('Erro ao buscar servidores por plano:', error)
      return []
    }
  }

  /**
   * Busca servidores por status
   */
  async findByStatus(suspended: boolean): Promise<Server[]> {
    try {
      const servers = await this.findAll()
      return servers.filter(server => server.is_suspended === suspended)
    } catch (error) {
      Logger.error('Erro ao buscar servidores por status:', error)
      return []
    }
  }

  /**
   * Busca servidores ativos (não suspensos)
   */
  async getActiveServers(): Promise<Server[]> {
    return this.findByStatus(false)
  }

  /**
   * Busca servidores suspensos
   */
  async getSuspendedServers(): Promise<Server[]> {
    return this.findByStatus(true)
  }

  /**
   * Busca emblemas de um servidor específico
   */
  async getServerBadges(serverId: number): Promise<any[]> {
    try {
      // A tabela badges não tem server_id, apenas user_id
      // Retornar array vazio por enquanto, ou buscar badges globais se necessário
      // TODO: Implementar relação correta entre badges e servers se necessário
      return []
    } catch (error) {
      Logger.error(`Erro ao buscar emblemas do servidor ${serverId}:`, error)
      return []
    }
  }

  /**
   * Listar todos os servidores com paginação
   */
  async getAllServers(page: number = 1, limit: number = 10, status?: string, owner?: string): Promise<{
    servers: Server[]
    total: number
    page: number
    pages: number
  }> {
    try {
      const offset = (page - 1) * limit

      // Construir query base
      let whereConditions: string[] = []
      let params: any[] = []

      if (status) {
        if (status === 'ativo') {
          whereConditions.push('s.is_suspended = ?')
          params.push(false)
        } else if (status === 'suspenso') {
          whereConditions.push('s.is_suspended = ?')
          params.push(true)
        }
      }

      if (owner) {
        if (owner === 'admin') {
          // Admin = reseller_id é NULL ou 0
          whereConditions.push('(s.reseller_id IS NULL OR s.reseller_id = 0)')
        } else if (owner === 'reseller') {
          // Reseller = reseller_id não é NULL e maior que 0
          whereConditions.push('s.reseller_id IS NOT NULL AND s.reseller_id > 0')
        }
      }

      const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : ''

      // Contar total
      const countSql = `SELECT COUNT(*) as total FROM servers s ${whereClause}`
      const countRows = await this.db.query(countSql, params)
      const total = countRows[0].total

      // Buscar servidores
      const sql = `
        SELECT s.*, p.name as plan_name, p.description as plan_description
        FROM servers s
        LEFT JOIN plans p ON s.plan_id = p.id
        ${whereClause}
        ORDER BY s.created_at DESC
        LIMIT ? OFFSET ?
      `

      const rows = await this.db.query(sql, [...params, limit, offset])

      const servers = rows.map(row => ({
        id: row.id,
        username: row.username,
        client_email: row.client_email,
        hotel_url: row.hotel_url,
        hotel_name: row.hotel_name,
        tcp_port: row.tcp_port,
        mus_port: row.mus_port,
        nitro_port: row.nitro_port,
        is_suspended: row.is_suspended,
        owner_type: (row.reseller_id && row.reseller_id > 0) ? 'reseller' : 'admin',
        reseller_id: row.reseller_id || null,
        plan_id: row.plan_id,
        plan_name: row.plan_name,
        plan: {
          id: row.plan_id,
          name: row.plan_name,
          description: row.plan_description
        },
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))

      return {
        servers,
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    } catch (error) {
      Logger.error('Erro ao listar servidores:', error)
      return { servers: [], total: 0, page: 1, pages: 0 }
    }
  }

  /**
   * Listar servidores de um revendedor
   */
  async getServersByReseller(resellerId: number, page: number = 1, limit: number = 10, status?: string): Promise<{
    servers: Server[]
    total: number
    page: number
    pages: number
  }> {
    try {
      const offset = (page - 1) * limit

      // Construir query base
      let whereConditions: string[] = ['s.reseller_id = ?']
      let params: any[] = [resellerId]

      if (status) {
        if (status === 'ativo') {
          whereConditions.push('s.is_suspended = ?')
          params.push(false)
        } else if (status === 'suspenso') {
          whereConditions.push('s.is_suspended = ?')
          params.push(true)
        }
      }

      const whereClause = 'WHERE ' + whereConditions.join(' AND ')

      // Contar total
      const countSql = `SELECT COUNT(*) as total FROM servers s ${whereClause}`
      const countRows = await this.db.query(countSql, params)
      const total = countRows[0].total

      // Buscar servidores
      const sql = `
        SELECT s.*, p.name as plan_name, p.description as plan_description
        FROM servers s
        LEFT JOIN plans p ON s.plan_id = p.id
        ${whereClause}
        ORDER BY s.created_at DESC
        LIMIT ? OFFSET ?
      `

      const rows = await this.db.query(sql, [...params, limit, offset])

      const servers = rows.map(row => ({
        id: row.id,
        username: row.username,
        client_email: row.client_email,
        hotel_url: row.hotel_url,
        hotel_name: row.hotel_name,
        tcp_port: row.tcp_port,
        mus_port: row.mus_port,
        nitro_port: row.nitro_port,
        is_suspended: row.is_suspended,
        owner_type: (row.reseller_id && row.reseller_id > 0) ? 'reseller' : 'admin',
        reseller_id: row.reseller_id || null,
        plan_id: row.plan_id,
        plan_name: row.plan_name,
        plan: {
          id: row.plan_id,
          name: row.plan_name,
          description: row.plan_description
        },
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))

      return {
        servers,
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    } catch (error) {
      Logger.error('Erro ao listar servidores do revendedor:', error)
      return { servers: [], total: 0, page: 1, pages: 0 }
    }
  }

  /**
   * Listar servidores por proprietário (admin ou revendedor)
   */
  async getServersByOwner(ownerId: number, ownerType: 'admin' | 'reseller', page: number = 1, limit: number = 10): Promise<{
    servers: Server[]
    total: number
    page: number
    pages: number
  }> {
    try {
      const offset = (page - 1) * limit

      let whereCondition = ''
      let params: any[] = []

      if (ownerType === 'reseller') {
        whereCondition = 's.reseller_id = ?'
        params = [ownerId]
      } else {
        // Para admin, retorna todos os servidores não atribuídos a revendedores ou todos
        whereCondition = 's.reseller_id IS NULL OR s.reseller_id = ?'
        params = [ownerId]
      }

      // Contar total
      const countSql = `SELECT COUNT(*) as total FROM servers s WHERE ${whereCondition}`
      const countResult = await this.db.query(countSql, params)
      const total = countResult[0]?.total || 0

      // Buscar servidores
      const sql = `
        SELECT
          s.*,
          p.nome as plan_name,
          p.description as plan_description,
          p.emulator_ram as plan_memory
        FROM servers s
        LEFT JOIN plans p ON s.plan_id = p.id
        WHERE ${whereCondition}
        ORDER BY s.created_at DESC
        LIMIT ? OFFSET ?
      `

      const rows = await this.db.query(sql, [...params, limit, offset])

      const servers = rows.map(row => ({
        id: row.id,
        usuario: row.username, // Mapear para português
        username: row.username,
        cliente_email: row.client_email, // Mapear para português
        client_email: row.client_email,
        password: row.password,
        is_suspended: row.is_suspended,
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        porta_tcp: row.tcp_port, // Mapear para português
        tcp_port: row.tcp_port,
        porta_mus: row.mus_port, // Mapear para português
        mus_port: row.mus_port,
        porta_nitro: row.nitro_port, // Mapear para português
        nitro_port: row.nitro_port,
        bloqueado: row.is_suspended ? 'sim' : 'nao', // Mapear para português
        dono_tipo: (row.reseller_id && row.reseller_id > 0) ? 'reseller' : 'admin',
        reseller_id: row.reseller_id || null,
        status: 'active',
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))

      return {
        servers,
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    } catch (error) {
      Logger.error('Erro ao listar servidores por proprietário:', error)
      return { servers: [], total: 0, page: 1, pages: 0 }
    }
  }

  /**
   * Suspender servidor (alias para manter compatibilidade)
   */
  async suspendServer(serverId: number, userId: number): Promise<any> {
    // Obter dados do servidor antes de suspender para liberar RAM
    const server = await this.findById(serverId)
    const success = await this.suspend(serverId)

    if (success && server?.reseller_id) {
      try {
        // Obter RAM do plano do servidor
        const planSql = 'SELECT emulator_ram FROM plans WHERE id = ?'
        const planResult = await this.db.query(planSql, [server.plan_id])
        const planMemory = planResult[0]?.emulator_ram || 256 // Padrão 256MB

        // Decrementar RAM usada pelo revendedor
        await this.db.query(
          'UPDATE reseller_accounts SET used_memory = GREATEST(0, used_memory - ?), updated_at = NOW() WHERE id = ?',
          [planMemory, server.reseller_id]
        )

        Logger.info(`RAM liberada para revendedor ${server.reseller_id}: -${planMemory}MB (servidor suspenso)`)
      } catch (memoryError) {
        Logger.error('Erro ao liberar RAM do revendedor:', memoryError)
      }
    }

    if (success) {
      // Registrar log
      await this.logService.logAdminAction(
        userId,
        'SERVER_SUSPENDED',
        `Servidor ${serverId} suspenso`,
        undefined
      )
    }
    return success
  }

  /**
   * Atualizar servidor
   */
  async updateServer(serverId: number, updates: Partial<UpdateServerRequest>): Promise<Server | null> {
    try {
      const server = await this.findById(serverId)
      if (!server) {
        return null
      }

      const updateFields: string[] = []
      const values: any[] = []

      // Construir query dinamicamente
      if (updates.hotel_name !== undefined) {
        updateFields.push('hotel_name = ?')
        values.push(updates.hotel_name)
      }
      if (updates.client_email !== undefined) {
        updateFields.push('client_email = ?')
        values.push(updates.client_email)
      }
      if (updates.hotel_url !== undefined) {
        updateFields.push('hotel_url = ?')
        values.push(updates.hotel_url)
      }
      if (updates.is_suspended !== undefined) {
        updateFields.push('blocked = ?')
        values.push(updates.is_suspended ? 'yes' : 'no')
      }

      if (updateFields.length === 0) {
        return server // Nada para atualizar
      }

      updateFields.push('updated_at = NOW()')
      values.push(serverId)

      const sql = `UPDATE servers SET ${updateFields.join(', ')} WHERE id = ?`
      await this.db.query(sql, values)

      // Retornar servidor atualizado
      return await this.findById(serverId)
    } catch (error) {
      Logger.error('Erro ao atualizar servidor:', error)
      throw error
    }
  }

  /**
   * Ativar servidor (alias para manter compatibilidade)
   */
  async activateServer(serverId: number, userId: number): Promise<any> {
    // Obter dados do servidor antes de ativar para alocar RAM
    const server = await this.findById(serverId)
    const success = await this.unsuspend(serverId)

    if (success && server?.reseller_id) {
      try {
        // Obter RAM do plano do servidor
        const planSql = 'SELECT emulator_ram FROM plans WHERE id = ?'
        const planResult = await this.db.query(planSql, [server.plan_id])
        const planMemory = planResult[0]?.emulator_ram || 256 // Padrão 256MB

        // Incrementar RAM usada pelo revendedor
        await this.db.query(
          'UPDATE reseller_accounts SET used_memory = used_memory + ?, updated_at = NOW() WHERE id = ?',
          [planMemory, server.reseller_id]
        )

        Logger.info(`RAM alocada para revendedor ${server.reseller_id}: +${planMemory}MB (servidor ativado)`)
      } catch (memoryError) {
        Logger.error('Erro ao alocar RAM do revendedor:', memoryError)
      }
    }

    if (success) {
      // Registrar log
      await this.logService.logAdminAction(
        userId,
        'SERVER_ACTIVATED',
        `Servidor ${serverId} ativado`,
        undefined
      )
    }
    return success
  }

  /**
   * Remover servidor (alias para manter compatibilidade)
   */
  async deleteServer(serverId: number, userId: number): Promise<boolean> {
    const success = await this.delete(serverId)
    if (success) {
      // Registrar log
      await this.logService.logAdminAction(
        userId,
        'SERVER_DELETED',
        `Servidor ${serverId} removido`,
        undefined
      )
    }
    return success
  }

  /**
   * Obter estatísticas dos servidores (alias para getStatistics)
   */
  async getServerStats(): Promise<any> {
    return await this.getStatistics()
  }

  /**
   * Get server service metrics and health status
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
   * Get server service alerts
   */
  getAlerts(): any {
    const alerts = {
      critical: [] as string[],
      warnings: [] as string[],
      info: [] as string[]
    }

    if (this.circuitBreaker.state === 'open') {
      alerts.critical.push('Server circuit breaker is OPEN - service unavailable')
    } else if (this.circuitBreaker.state === 'half-open') {
      alerts.warnings.push('Server circuit breaker is HALF-OPEN - testing recovery')
    }

    const errorRate = this.metrics.totalRequests > 0 ?
      (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0

    if (errorRate > 50) {
      alerts.critical.push(`High server error rate: ${errorRate.toFixed(1)}%`)
    } else if (errorRate > 20) {
      alerts.warnings.push(`Elevated server error rate: ${errorRate.toFixed(1)}%`)
    }

    if (this.metrics.averageResponseTime > 10000) {
      alerts.critical.push(`Slow server response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    } else if (this.metrics.averageResponseTime > 5000) {
      alerts.warnings.push(`Elevated server response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    }

    if (!this.metrics.isHealthy) {
      alerts.critical.push('Server service health check failed')
    }

    return alerts
  }

  /**
   * Clear server cache
   */
  clearCache(): void {
    this.cache.clear()
    Logger.info('Server cache cleared')
  }

  /**
   * Test server service connectivity
   */
  async testConnection(): Promise<any> {
    try {
      await this.db.query('SELECT 1')
      const hestiaTest = await this.hestiaCP.testConnection()
      const emulatorTest = await this.emulator.testConnection()

      return {
        success: true,
        message: 'Server service is healthy',
        details: {
          database: 'connected',
          hestiaCP: hestiaTest.success,
          emulator: emulatorTest.success,
          circuitBreaker: this.circuitBreaker.state,
          metrics: this.getMetrics()
        }
      }
    } catch (error: any) {
      return {
        success: false,
        message: `Server service test failed: ${error.message}`,
        details: {
          error: error.message,
          circuitBreaker: this.circuitBreaker.state
        }
      }
    }
  }

  /**
   * Reinicializa o banco de dados do usuário
   * Método otimizado que usa comandos MySQL diretos para performance
   */
  async reinstallUserDatabase(username: string, sqlFile?: string): Promise<void> {
    try {
      const databaseName = `${username}_h`
      Logger.info(`Iniciando reinstalação do banco ${databaseName} para usuário ${username}`)

      // 1. Dropar todas as tabelas existentes
      await this.dropAllTablesInDatabase(databaseName)

      // 2. Se fornecido arquivo SQL, importar usando mysql command line
      if (sqlFile) {
        await this.importSqlFile(databaseName, sqlFile)
      } else {
        Logger.info(`Nenhum arquivo SQL fornecido. Banco ${databaseName} limpo mas vazio.`)
      }

      Logger.info(`Banco de dados ${databaseName} reinstalado com sucesso`)
    } catch (error) {
      Logger.error(`Erro ao reinstalar banco de dados para ${username}:`, error)
      throw error
    }
  }

  /**
   * Remove todas as tabelas do banco de dados
   */
  private async dropAllTablesInDatabase(databaseName: string): Promise<void> {
    try {
      Logger.info(`Removendo todas as tabelas do banco ${databaseName}`)

      // Obter lista de todas as tabelas
      const tablesResult = await this.db.query(
        'SELECT table_name FROM information_schema.tables WHERE table_schema = ?',
        [databaseName],
        databaseName
      )

      if (tablesResult.length === 0) {
        Logger.info(`Banco ${databaseName} já está vazio`)
        return
      }

      // Desabilitar foreign keys temporariamente para evitar erros
      await this.db.query('SET FOREIGN_KEY_CHECKS = 0', [], databaseName)

      // Dropar todas as tabelas
      for (const row of tablesResult) {
        const tableName = row.table_name
        try {
          await this.db.query(`DROP TABLE IF EXISTS \`${tableName}\``, [], databaseName)
          Logger.debug(`Tabela ${tableName} removida`)
        } catch (error) {
          Logger.warn(`Erro ao remover tabela ${tableName}:`, error)
        }
      }

      // Reabilitar foreign keys
      await this.db.query('SET FOREIGN_KEY_CHECKS = 1', [], databaseName)

      Logger.info(`${tablesResult.length} tabelas removidas do banco ${databaseName}`)
    } catch (error) {
      Logger.error(`Erro ao remover tabelas do banco ${databaseName}:`, error)
      throw error
    }
  }

  /**
   * Importa arquivo SQL usando comando mysql diretamente
   */
  private async importSqlFile(databaseName: string, sqlFile: string): Promise<void> {
    const fsPromises = require('fs').promises
    const fs = require('fs')
    const { spawn } = require('child_process')
    const { exec } = require('child_process')
    const { promisify } = require('util')
    const execAsync = promisify(exec)
    const path = require('path')

    try {
      Logger.info(`Importando arquivo SQL ${sqlFile} para banco ${databaseName}`)

      // Verificar se o arquivo existe e obter informações
      await fsPromises.access(sqlFile)
      const stats = await fsPromises.stat(sqlFile)
      const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2)
      Logger.info(`Arquivo SQL: ${fileSizeMB}MB`)

      if (stats.size === 0) {
        throw new Error('Arquivo SQL está vazio')
      }

      // Configurações de conexão
      const dbConfig = {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || '3306',
        user: process.env.DB_ROOT_USER || 'root',
        password: process.env.DB_ROOT_PASSWORD || ''
      }

      // Verificar conexão com banco antes de importar
      try {
        await this.db.query('SELECT 1', [], databaseName)
        Logger.debug(`Conexão com banco ${databaseName} verificada`)
      } catch (connError) {
        Logger.warn(`Aviso: Não foi possível verificar conexão com ${databaseName}, continuando...`)
      }

      Logger.info(`📥 Iniciando importação do SQL para ${databaseName}`)

      // Contar tabelas antes da importação
      let tablesBefore = 0
      try {
        const tablesBeforeResult = await this.db.query(
          'SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = ?',
          [databaseName],
          databaseName
        )
        tablesBefore = tablesBeforeResult[0]?.count || 0
        Logger.debug(`Tabelas antes da importação: ${tablesBefore}`)
      } catch (e) {
        // Ignorar erro
      }

      // Método 1: SOURCE com mariadb (como no PHP antigo - mais confiável)
      const method1 = async (): Promise<boolean> => {
        Logger.debug(`🔄 Método 1: SOURCE mariadb`)
        const escapedFile = sqlFile.replace(/"/g, '\\"')
        // SOURCE precisa ser executado via stdin, não como -e
        const sourceCmd = `SOURCE ${escapedFile};`
        const cmd = `echo "${sourceCmd}" | mariadb -h${dbConfig.host} -P${dbConfig.port} -u${dbConfig.user} -p${dbConfig.password} --default-character-set=utf8mb4 --max_allowed_packet=500M --quick --skip-lock-tables ${databaseName}`

        try {
          Logger.debug(`📝 Método 1 - Comando: echo "SOURCE ..." | mariadb ...`)
          const result = await execAsync(cmd, {
            maxBuffer: 200 * 1024 * 1024,
            timeout: 900000,
            shell: '/bin/bash'
          })
          if (result.stdout) Logger.debug(`✅ Método 1 - stdout: ${result.stdout.substring(0, 500)}`)
          if (result.stderr) Logger.debug(`⚠️ Método 1 - stderr: ${result.stderr.substring(0, 500)}`)
          return true
        } catch (error: any) {
          Logger.error(`❌ Método 1 (SOURCE mariadb) falhou:`, {
            message: error.message,
            code: error.code,
            signal: error.signal,
            stderr: error.stderr?.substring(0, 1000),
            stdout: error.stdout?.substring(0, 1000),
            cmd: cmd.replace(dbConfig.password, '[REDACTED]')
          })
          if (error.message?.includes('ENOENT') || error.message?.includes('command not found')) {
            throw new Error('ENOENT')
          }
          throw error
        }
      }

      // Método 2: SOURCE com mysql
      const method2 = async (): Promise<boolean> => {
        Logger.debug(`🔄 Método 2: SOURCE mysql`)
        const escapedFile = sqlFile.replace(/"/g, '\\"')
        const sourceCmd = `SOURCE ${escapedFile};`
        const cmd = `echo "${sourceCmd}" | mysql -h${dbConfig.host} -P${dbConfig.port} -u${dbConfig.user} -p${dbConfig.password} --default-character-set=utf8mb4 --max_allowed_packet=500M --quick --skip-lock-tables ${databaseName}`

        try {
          Logger.debug(`📝 Método 2 - Comando: echo "SOURCE ..." | mysql ...`)
          const result = await execAsync(cmd, {
            maxBuffer: 200 * 1024 * 1024,
            timeout: 900000,
            shell: '/bin/bash'
          })
          if (result.stdout) Logger.debug(`✅ Método 2 - stdout: ${result.stdout.substring(0, 500)}`)
          if (result.stderr) Logger.debug(`⚠️ Método 2 - stderr: ${result.stderr.substring(0, 500)}`)
          return true
        } catch (error: any) {
          Logger.error(`❌ Método 2 (SOURCE mysql) falhou:`, {
            message: error.message,
            code: error.code,
            signal: error.signal,
            stderr: error.stderr?.substring(0, 1000),
            stdout: error.stdout?.substring(0, 1000),
            cmd: cmd.replace(dbConfig.password, '[REDACTED]')
          })
          if (error.message?.includes('ENOENT') || error.message?.includes('command not found')) {
            throw new Error('ENOENT')
          }
          throw error
        }
      }

      // Método 3: spawn com mariadb (pipe direto)
      const method3 = async (): Promise<boolean> => {
        return new Promise((resolve, reject) => {
          Logger.debug(`🔄 Método 3: spawn mariadb pipe`)
          const args = [
            `-h${dbConfig.host}`,
            `-P${dbConfig.port}`,
            `-u${dbConfig.user}`,
            `-p${dbConfig.password}`,
            '--default-character-set=utf8mb4',
            '--max_allowed_packet=500M',
            '--quick',
            '--skip-lock-tables',
            databaseName
          ]

          const process = spawn('mariadb', args, { stdio: ['pipe', 'pipe', 'pipe'] })
          const fileStream = fs.createReadStream(sqlFile, { highWaterMark: 1024 * 1024 }) // 1MB chunks
          let stderr = ''
          let stdout = ''

          process.stderr.on('data', (data: Buffer) => {
            stderr += data.toString()
          })

          process.stdout.on('data', (data: Buffer) => {
            stdout += data.toString()
          })

          process.on('close', (code: number) => {
            const stderrLower = stderr.toLowerCase()
            const hasError = stderrLower.includes('error') && !stderrLower.includes('warning') && !stderrLower.includes('deprecated')

            if (code === 0 || !hasError) {
              if (stderr) Logger.debug(`⚠️ Método 3 - stderr (não crítico): ${stderr.substring(0, 500)}`)
              if (stdout) Logger.debug(`✅ Método 3 - stdout: ${stdout.substring(0, 500)}`)
              resolve(true)
            } else {
              Logger.error(`❌ Método 3 (spawn mariadb) falhou:`, {
                code,
                stderr: stderr.substring(0, 1000),
                stdout: stdout.substring(0, 1000),
                hasError
              })
              reject(new Error(`mariadb spawn falhou (código ${code}): ${stderr.substring(0, 500)}`))
            }
          })

          process.on('error', (error: Error) => {
            Logger.error(`❌ Método 3 (spawn mariadb) erro no processo:`, {
              message: error.message,
              code: (error as any).code,
              name: error.name
            })
            if ((error as any).code === 'ENOENT') {
              reject(new Error('ENOENT'))
            } else {
              reject(error)
            }
          })

          process.stdin.on('error', (err: any) => {
            if (err.code !== 'EPIPE') {
              Logger.warn(`Erro no stdin: ${err.message}`)
            }
          })

          fileStream.pipe(process.stdin)

          fileStream.on('error', (err: Error) => {
            process.kill()
            reject(err)
          })

          // Timeout de 15 minutos
          setTimeout(() => {
            Logger.error(`❌ Método 3 (spawn mariadb) timeout após 15 minutos`)
            process.kill()
            fileStream.destroy()
            reject(new Error('Timeout (15 minutos)'))
          }, 900000)
        })
      }

      // Método 4: spawn com mysql (pipe direto)
      const method4 = async (): Promise<boolean> => {
        return new Promise((resolve, reject) => {
          Logger.debug(`🔄 Método 4: spawn mysql pipe`)
          const args = [
            `-h${dbConfig.host}`,
            `-P${dbConfig.port}`,
            `-u${dbConfig.user}`,
            `-p${dbConfig.password}`,
            '--default-character-set=utf8mb4',
            '--max_allowed_packet=500M',
            '--quick',
            '--skip-lock-tables',
            databaseName
          ]

          const process = spawn('mysql', args, { stdio: ['pipe', 'pipe', 'pipe'] })
          const fileStream = fs.createReadStream(sqlFile, { highWaterMark: 1024 * 1024 })
          let stderr = ''
          let stdout = ''

          process.stderr.on('data', (data: Buffer) => {
            stderr += data.toString()
          })

          process.stdout.on('data', (data: Buffer) => {
            stdout += data.toString()
          })

          process.on('close', (code: number) => {
            const stderrLower = stderr.toLowerCase()
            const hasError = stderrLower.includes('error') && !stderrLower.includes('warning') && !stderrLower.includes('deprecated')

            if (code === 0 || !hasError) {
              if (stderr) Logger.debug(`⚠️ Método 4 - stderr (não crítico): ${stderr.substring(0, 500)}`)
              if (stdout) Logger.debug(`✅ Método 4 - stdout: ${stdout.substring(0, 500)}`)
              resolve(true)
            } else {
              Logger.error(`❌ Método 4 (spawn mysql) falhou:`, {
                code,
                stderr: stderr.substring(0, 1000),
                stdout: stdout.substring(0, 1000),
                hasError
              })
              reject(new Error(`mysql spawn falhou (código ${code}): ${stderr.substring(0, 500)}`))
            }
          })

          process.on('error', (error: Error) => {
            Logger.error(`❌ Método 4 (spawn mysql) erro no processo:`, {
              message: error.message,
              code: (error as any).code,
              name: error.name
            })
            if ((error as any).code === 'ENOENT') {
              reject(new Error('ENOENT'))
            } else {
              reject(error)
            }
          })

          process.stdin.on('error', (err: any) => {
            if (err.code !== 'EPIPE') {
              Logger.warn(`⚠️ Método 4 - Erro no stdin: ${err.message}`)
            }
          })

          fileStream.pipe(process.stdin)

          fileStream.on('error', (err: Error) => {
            Logger.error(`❌ Método 4 (spawn mysql) erro no fileStream:`, {
              message: err.message,
              code: (err as any).code
            })
            process.kill()
            reject(err)
          })

          setTimeout(() => {
            Logger.error(`❌ Método 4 (spawn mysql) timeout após 15 minutos`)
            process.kill()
            fileStream.destroy()
            reject(new Error('Timeout (15 minutos)'))
          }, 900000)
        })
      }

      // Método 5: exec com redirecionamento (mariadb)
      const method5 = async (): Promise<boolean> => {
        Logger.debug(`🔄 Método 5: exec mariadb redirecionamento`)
        const escapedFile = sqlFile.replace(/"/g, '\\"')
        const cmd = `mariadb -h${dbConfig.host} -P${dbConfig.port} -u${dbConfig.user} -p${dbConfig.password} --default-character-set=utf8mb4 --max_allowed_packet=500M --quick --skip-lock-tables ${databaseName} < "${escapedFile}"`

        try {
          Logger.debug(`📝 Método 5 - Comando: mariadb ... < "${escapedFile}"`)
          const result = await execAsync(cmd, {
            maxBuffer: 200 * 1024 * 1024,
            timeout: 900000,
            shell: '/bin/bash'
          })
          if (result.stdout) Logger.debug(`✅ Método 5 - stdout: ${result.stdout.substring(0, 500)}`)
          if (result.stderr) Logger.debug(`⚠️ Método 5 - stderr: ${result.stderr.substring(0, 500)}`)
          return true
        } catch (error: any) {
          Logger.error(`❌ Método 5 (exec mariadb redirecionamento) falhou:`, {
            message: error.message,
            code: error.code,
            signal: error.signal,
            stderr: error.stderr?.substring(0, 1000),
            stdout: error.stdout?.substring(0, 1000),
            cmd: cmd.replace(dbConfig.password, '[REDACTED]')
          })
          if (error.message?.includes('ENOENT') || error.message?.includes('command not found')) {
            throw new Error('ENOENT')
          }
          throw error
        }
      }

      // Método 6: exec com redirecionamento (mysql)
      const method6 = async (): Promise<boolean> => {
        Logger.debug(`🔄 Método 6: exec mysql redirecionamento`)
        const escapedFile = sqlFile.replace(/"/g, '\\"')
        const cmd = `mysql -h${dbConfig.host} -P${dbConfig.port} -u${dbConfig.user} -p${dbConfig.password} --default-character-set=utf8mb4 --max_allowed_packet=500M --quick --skip-lock-tables ${databaseName} < "${escapedFile}"`

        try {
          Logger.debug(`📝 Método 6 - Comando: mysql ... < "${escapedFile}"`)
          const result = await execAsync(cmd, {
            maxBuffer: 200 * 1024 * 1024,
            timeout: 900000,
            shell: '/bin/bash'
          })
          if (result.stdout) Logger.debug(`✅ Método 6 - stdout: ${result.stdout.substring(0, 500)}`)
          if (result.stderr) Logger.debug(`⚠️ Método 6 - stderr: ${result.stderr.substring(0, 500)}`)
          return true
        } catch (error: any) {
          Logger.error(`❌ Método 6 (exec mysql redirecionamento) falhou:`, {
            message: error.message,
            code: error.code,
            signal: error.signal,
            stderr: error.stderr?.substring(0, 1000),
            stdout: error.stdout?.substring(0, 1000),
            cmd: cmd.replace(dbConfig.password, '[REDACTED]')
          })
          if (error.message?.includes('ENOENT') || error.message?.includes('command not found')) {
            throw new Error('ENOENT')
          }
          throw error
        }
      }

      // Método 7: cat pipe (mariadb)
      const method7 = async (): Promise<boolean> => {
        Logger.debug(`🔄 Método 7: cat pipe mariadb`)
        const escapedFile = sqlFile.replace(/"/g, '\\"')
        const cmd = `cat "${escapedFile}" | mariadb -h${dbConfig.host} -P${dbConfig.port} -u${dbConfig.user} -p${dbConfig.password} --default-character-set=utf8mb4 --max_allowed_packet=500M --quick --skip-lock-tables ${databaseName}`

        try {
          Logger.debug(`📝 Método 7 - Comando: cat ... | mariadb ...`)
          const result = await execAsync(cmd, {
            maxBuffer: 200 * 1024 * 1024,
            timeout: 900000,
            shell: '/bin/bash'
          })
          if (result.stdout) Logger.debug(`✅ Método 7 - stdout: ${result.stdout.substring(0, 500)}`)
          if (result.stderr) Logger.debug(`⚠️ Método 7 - stderr: ${result.stderr.substring(0, 500)}`)
          return true
        } catch (error: any) {
          Logger.error(`❌ Método 7 (cat pipe mariadb) falhou:`, {
            message: error.message,
            code: error.code,
            signal: error.signal,
            stderr: error.stderr?.substring(0, 1000),
            stdout: error.stdout?.substring(0, 1000),
            cmd: cmd.replace(dbConfig.password, '[REDACTED]')
          })
          if (error.message?.includes('ENOENT') || error.message?.includes('command not found')) {
            throw new Error('ENOENT')
          }
          throw error
        }
      }

      // Método 8: cat pipe (mysql)
      const method8 = async (): Promise<boolean> => {
        Logger.debug(`🔄 Método 8: cat pipe mysql`)
        const escapedFile = sqlFile.replace(/"/g, '\\"')
        const cmd = `cat "${escapedFile}" | mysql -h${dbConfig.host} -P${dbConfig.port} -u${dbConfig.user} -p${dbConfig.password} --default-character-set=utf8mb4 --max_allowed_packet=500M --quick --skip-lock-tables ${databaseName}`

        try {
          Logger.debug(`📝 Método 8 - Comando: cat ... | mysql ...`)
          const result = await execAsync(cmd, {
            maxBuffer: 200 * 1024 * 1024,
            timeout: 900000,
            shell: '/bin/bash'
          })
          if (result.stdout) Logger.debug(`✅ Método 8 - stdout: ${result.stdout.substring(0, 500)}`)
          if (result.stderr) Logger.debug(`⚠️ Método 8 - stderr: ${result.stderr.substring(0, 500)}`)
          return true
        } catch (error: any) {
          Logger.error(`❌ Método 8 (cat pipe mysql) falhou:`, {
            message: error.message,
            code: error.code,
            signal: error.signal,
            stderr: error.stderr?.substring(0, 1000),
            stdout: error.stdout?.substring(0, 1000),
            cmd: cmd.replace(dbConfig.password, '[REDACTED]')
          })
          if (error.message?.includes('ENOENT') || error.message?.includes('command not found')) {
            throw new Error('ENOENT')
          }
          throw error
        }
      }

      const methods = [method1, method2, method3, method4, method5, method6, method7, method8]
      let lastError: Error | null = null
      let success = false

      // Tentar cada método com retry
      for (let methodIndex = 0; methodIndex < methods.length; methodIndex++) {
        const method = methods[methodIndex]
        const maxRetries = 2

        for (let retry = 0; retry <= maxRetries; retry++) {
          try {
            if (retry > 0) {
              Logger.info(`🔄 Tentativa ${retry + 1} do método ${methodIndex + 1}`)
              await new Promise(resolve => setTimeout(resolve, 1000 * retry)) // Backoff
            }

            await method()

            // Verificar se a importação foi bem-sucedida
            await new Promise(resolve => setTimeout(resolve, 2000)) // Aguardar 2s para garantir

            const tablesAfterResult = await this.db.query(
              'SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = ?',
              [databaseName],
              databaseName
            )

            const tablesAfter = tablesAfterResult[0]?.count || 0

            if (tablesAfter > tablesBefore) {
              Logger.info(`✅ Importação concluída com sucesso usando método ${methodIndex + 1}${retry > 0 ? ` (tentativa ${retry + 1})` : ''}`)
              Logger.info(`Banco ${databaseName}: ${tablesBefore} → ${tablesAfter} tabelas (+${tablesAfter - tablesBefore})`)
              success = true
              return
            } else {
              Logger.warn(`Método ${methodIndex + 1} executou mas não criou tabelas novas (${tablesAfter} tabelas)`)
              if (retry < maxRetries) continue
            }
          } catch (error: any) {
            lastError = error
            const errorMsg = error.message || error.toString()

            if (errorMsg === 'ENOENT' || errorMsg.includes('command not found') || errorMsg.includes('No such file')) {
              Logger.debug(`Método ${methodIndex + 1} não disponível (comando não encontrado)`)
              break // Pular para próximo método
            }

            if (retry < maxRetries) {
              Logger.warn(`Método ${methodIndex + 1} falhou (tentativa ${retry + 1}/${maxRetries + 1}): ${errorMsg.substring(0, 200)}`)
              continue
            } else {
              Logger.warn(`Método ${methodIndex + 1} falhou após ${maxRetries + 1} tentativas: ${errorMsg.substring(0, 200)}`)
            }
          }
        }
      }

      // Se chegou aqui, todos os métodos falharam
      if (!success && lastError) {
        throw new Error(`Todos os métodos de importação falharam após múltiplas tentativas. Último erro: ${lastError.message}`)
      } else if (!success) {
        throw new Error('Todos os métodos de importação falharam sem erro específico')
      }

    } catch (error: any) {
      Logger.error(`Erro ao importar arquivo SQL para ${databaseName}:`, error)
      throw new Error(`Falha na importação SQL: ${error.message || error}`)
    }
  }

  /**
   * Método alternativo de importação SQL (removido - não usar)
   */
  private async importSqlFileAlternative(databaseName: string, sqlFile: string): Promise<void> {
    throw new Error('Método alternativo removido - use importSqlFile que tem múltiplos fallbacks')
  }


  /**
   * Buscar servidores recentes (método público para HotelDashboardService)
   */
  async getRecentServers(limit: number = 5): Promise<any[]> {
    try {
      const servers = await this.db.query(`
        SELECT
          s.id,
          s.username,
          s.hotel_name,
          s.hotel_url,
          s.created_at,
          s.is_suspended
        FROM servers s
        ORDER BY s.created_at DESC
        LIMIT ?
      `, [limit])

      return servers.map((server: any) => ({
        id: server.id,
        usuario: server.username,
        hotel_name: server.hotel_name || server.hotel_nome,
        hotel_url: server.hotel_url,
        created_at: server.created_at,
        is_suspended: Boolean(server.is_suspended)
      }))
    } catch (error) {
      Logger.error('Erro ao buscar servidores recentes:', error)
      return []
    }
  }
}

