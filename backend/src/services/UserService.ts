import Database from '@/config/database'
import { User, Permission } from '@/types'
import Logger from '@/utils/logger'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { config } from '@/config'

interface UserCacheEntry {
  data: any
  timestamp: number
  ttl: number
}

interface UserMetrics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageResponseTime: number
  lastHealthCheck: Date | null
  isHealthy: boolean
}

interface UserCircuitBreaker {
  state: 'closed' | 'open' | 'half-open'
  failures: number
  lastFailureTime: number
  successCount: number
  failureThreshold: number
  recoveryTimeout: number
  successThreshold: number
}

enum UserErrorType {
  DATABASE = 'database',
  AUTHENTICATION = 'authentication',
  VALIDATION = 'validation',
  PROCESSING = 'processing'
}

class UserError extends Error {
  constructor(
    message: string,
    public type: UserErrorType,
    public code?: string,
    public originalError?: any
  ) {
    super(message)
    this.name = 'UserError'
  }
}

export interface CreateUserRequest {
  username: string
  password: string
  email?: string
  role?: 'admin' | 'moderator'
}

export interface UpdateUserRequest {
  username?: string
  email?: string
  role?: 'admin' | 'moderator'
  is_active?: boolean
}

export interface LoginRequest {
  username: string
  password: string
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
  expires_in: number
}

export class UserService {
  private db = Database.getInstance()
  private cache: Map<string, UserCacheEntry>
  private metrics: UserMetrics
  private circuitBreaker: UserCircuitBreaker
  private cacheEnabled: boolean
  private cacheTTL: number

  constructor() {
    this.cache = new Map()
    this.cacheEnabled = process.env.USER_CACHE_ENABLED !== 'false'
    this.cacheTTL = parseInt(process.env.USER_CACHE_TTL || '600000') // 10 minutes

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
      failureThreshold: parseInt(process.env.USER_CIRCUIT_FAILURE_THRESHOLD || '5'),
      recoveryTimeout: parseInt(process.env.USER_CIRCUIT_RECOVERY_TIMEOUT || '30000'),
      successThreshold: parseInt(process.env.USER_CIRCUIT_SUCCESS_THRESHOLD || '3')
    }

    // Limpeza periódica do cache
    setInterval(() => this.cleanExpiredCache(), 60000)

    // Health check inicial - DISABLED TEMPORARILY
    // this.performHealthCheck().catch(() => {
    //   Logger.warn('Initial user service health check failed')
    // })
  }

  /**
   * Validate user input data
   */
  private validateUserInput(data: any): void {
    if (data.username && !/^[a-zA-Z0-9_-]{3,32}$/.test(data.username)) {
      throw new UserError('Invalid username format (3-32 chars, alphanumeric, underscore, dash)', UserErrorType.VALIDATION)
    }

    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      throw new UserError('Invalid email format', UserErrorType.VALIDATION)
    }

    if (data.password && data.password.length < 8) {
      throw new UserError('Password must be at least 8 characters', UserErrorType.VALIDATION)
    }

    if (data.role && !['admin', 'moderator'].includes(data.role)) {
      throw new UserError('Invalid role (must be: admin, moderator)', UserErrorType.VALIDATION)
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
          Logger.info('User circuit breaker transitioned to half-open state')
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
            Logger.info('User circuit breaker transitioned to closed state')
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
        Logger.warn(`User circuit breaker opened after ${this.circuitBreaker.failures} failures`)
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
      await this.db.queryPanel('SELECT 1 FROM administrators LIMIT 1').catch(() => {
        // Table might not exist yet, that's ok
      })

      // Test bcrypt functionality
      const testHash = await bcrypt.hash('test_password', 10)
      const testCompare = await bcrypt.compare('test_password', testHash)
      if (!testCompare) {
        throw new Error('Bcrypt functionality test failed')
      }

      this.metrics.isHealthy = true
      this.metrics.lastHealthCheck = new Date()
      Logger.debug('User service health check passed')
    } catch (error) {
      this.metrics.isHealthy = false
      this.metrics.lastHealthCheck = new Date()
      Logger.warn('User service health check failed:', error)
    }
  }

  /**
   * Busca todos os usuários
   */
  async findAll(): Promise<User[]> {
    const startTime = Date.now()
    const cacheKey = 'users:all'
    let success = false

    try {
      // Check circuit breaker
      if (!this.checkCircuitBreaker()) {
        throw new UserError('Circuit breaker is open', UserErrorType.PROCESSING)
      }

      // Check cache
      const cached = this.getCache(cacheKey)
      if (cached) {
        Logger.debug('User cache hit for findAll')
        this.updateMetrics(startTime, true)
        return cached
      }

      const sql = `
        SELECT id, username, email, role, is_active, last_login, created_at, updated_at
        FROM administrators
        ORDER BY created_at DESC
      `

      const rows = await this.db.queryPanel(sql)

      // Buscar usuários online (com sessão ativa nos últimos 30 minutos)
      const onlineUserIds = new Set()
      try {
        const onlineRows = await this.db.queryPanel(`
          SELECT DISTINCT user_id
          FROM user_sessions
          WHERE last_activity > DATE_SUB(NOW(), INTERVAL 30 MINUTE)
        `)
        onlineRows.forEach(row => onlineUserIds.add(row.user_id))
      } catch (error) {
        // Ignorar erro se tabela não existir ainda
      }

      const users = rows.map(row => ({
        id: row.id,
        username: row.username,
        senha: row.password, // Mantém compatibilidade
        email: row.email,
        role: row.role,
        is_active: row.is_active,
        online: onlineUserIds.has(row.id),
        last_login: row.last_login ? new Date(row.last_login) : undefined,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))

      // Cache result
      this.setCache(cacheKey, users)
      success = true

      Logger.info(`Users listed: ${users.length} users found`, {
        service: 'UserService',
        method: 'findAll',
        count: users.length,
        cacheHit: false,
        duration: Date.now() - startTime
      })
      return users
    } catch (error: any) {
      Logger.error('Erro ao buscar usuários:', error)
      throw new UserError(
        `Failed to fetch users: ${error.message}`,
        error.code?.startsWith('ER_') ? UserErrorType.DATABASE : UserErrorType.PROCESSING,
        error.code,
        error
      )
    } finally {
      this.updateMetrics(startTime, success)
    }
  }

  /**
   * Busca usuário por ID
   */
  async findById(id: number): Promise<User | null> {
    try {
      const sql = `
        SELECT id, username, email, role, is_active, last_login, created_at, updated_at
        FROM administrators
        WHERE id = ?
      `

      const rows = await this.db.queryPanel(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        username: row.username,
        senha: row.password,
        email: row.email,
        role: row.role,
        is_active: row.is_active,
        online: false,
        last_login: row.last_login ? new Date(row.last_login) : undefined,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar usuário por ID:', error)
      throw error
    }
  }

  /**
   * Busca usuário por username
   */
  async findByUsername(username: string): Promise<User | null> {
    try {
      const sql = `
        SELECT id, username, password, email, role, is_active, last_login, created_at, updated_at
        FROM administrators
        WHERE username = ?
      `

      const rows = await this.db.queryPanel(sql, [username])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        username: row.username,
        senha: row.password,
        email: row.email,
        role: row.role,
        is_active: row.is_active,
        online: false,
        last_login: row.last_login ? new Date(row.last_login) : undefined,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar usuário por username:', error)
      throw error
    }
  }

  async findByEmail(email: string): Promise<User | null> {
    try {
      const sql = `
        SELECT id, username, email, role, is_active, last_login, created_at, updated_at
        FROM administrators
        WHERE email = ?
      `

      const rows = await this.db.queryPanel(sql, [email])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        username: row.username,
        senha: row.password,
        email: row.email,
        role: row.role || 'admin',
        is_active: row.is_active !== 0,
        online: false,
        last_login: row.last_login ? new Date(row.last_login) : undefined,
        created_at: new Date(row.created_at),
        updated_at: row.updated_at ? new Date(row.updated_at) : undefined
      }
    } catch (error) {
      Logger.error('Erro ao buscar usuário por email:', error)
      throw error
    }
  }

  /**
   * Cria um novo usuário
   */
  async create(data: CreateUserRequest): Promise<User> {
    try {
      // Verificar se usuário já existe
      const existingUser = await this.findByUsername(data.username)
      if (existingUser) {
        throw new Error('Usuário já existe')
      }

      // Hash da senha
      const hashedPassword = await bcrypt.hash(data.password, config.bcryptRounds)

      const sql = `
        INSERT INTO administrators (username, password, email, role, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, TRUE, NOW(), NOW())
      `

      const result = await this.db.queryPanel(sql, [
        data.username,
        hashedPassword,
        data.email || null,
        data.role || 'admin'
      ]) as any

      const userId = result.insertId

      Logger.info(`Usuário criado: ${data.username} (ID: ${userId})`)

      return await this.findById(userId) as User
    } catch (error) {
      Logger.error('Erro ao criar usuário:', error)
      throw error
    }
  }

  /**
   * Atualiza usuário
   */
  async update(id: number, data: UpdateUserRequest): Promise<User | null> {
    try {
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (data.username !== undefined) {
        updateFields.push('username = ?')
        updateValues.push(data.username)
      }
      if (data.email !== undefined) {
        updateFields.push('email = ?')
        updateValues.push(data.email)
      }
      if (data.role !== undefined) {
        updateFields.push('role = ?')
        updateValues.push(data.role)
      }
      if (data.is_active !== undefined) {
        updateFields.push('is_active = ?')
        updateValues.push(data.is_active)
      }

      if (updateFields.length === 0) {
        return await this.findById(id)
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `UPDATE administrators SET ${updateFields.join(', ')} WHERE id = ?`

      await this.db.queryPanel(sql, updateValues)

      return await this.findById(id)
    } catch (error) {
      Logger.error('Erro ao atualizar usuário:', error)
      throw error
    }
  }

  /**
   * Remove usuário
   */
  async delete(id: number): Promise<boolean> {
    try {
      // Não permitir deletar o último admin
      const allUsers = await this.findAll()
      const adminUsers = allUsers.filter(u => u.role === 'admin' && u.is_active)

      if (adminUsers.length === 1 && adminUsers[0].id === id) {
        throw new Error('Não é possível remover o último administrador ativo')
      }

      const sql = 'DELETE FROM administrators WHERE id = ?'
      const result = await this.db.queryPanel(sql, [id]) as any

      if (result.affectedRows > 0) {
        Logger.info(`Usuário removido: ID ${id}`)
        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao remover usuário:', error)
      throw error
    }
  }

  /**
   * Altera senha do usuário
   */
  async changePassword(id: number, newPassword: string): Promise<boolean> {
    try {
      const hashedPassword = await bcrypt.hash(newPassword, config.bcryptRounds)

      const sql = 'UPDATE administrators SET password = ?, updated_at = NOW() WHERE id = ?'
      const result = await this.db.queryPanel(sql, [hashedPassword, id]) as any

      if (result.affectedRows > 0) {
        Logger.info(`Senha alterada para usuário ID: ${id}`)
        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao alterar senha:', error)
      throw error
    }
  }

  /**
   * Valida senha do usuário
   */
  async validatePassword(userId: number, password: string): Promise<boolean> {
    try {
      const user = await this.findById(userId)

      if (!user) {
        return false
      }

      return await bcrypt.compare(password, user.senha)
    } catch (error) {
      Logger.error('Erro ao validar senha:', error)
      return false
    }
  }

  /**
   * Autentica usuário
   */
  async authenticate(credentials: LoginRequest): Promise<User | null> {
    try {
      const user = await this.findByUsername(credentials.username)

      if (!user || !user.is_active) {
        return null
      }

      // Verificar senha
      const isValidPassword = await bcrypt.compare(credentials.password, user.senha)

      if (!isValidPassword) {
        return null
      }

      // Atualizar último login
      await this.updateLastLogin(user.id)

      return user
    } catch (error) {
      Logger.error('Erro na autenticação:', error)
      return null
    }
  }

  /**
   * Autentica cliente (verificação na tabela servers com senha plain text)
   */
  async authenticateClient(credentials: LoginRequest): Promise<any | null> {
    try {
      // Buscar cliente na tabela servers
      const sql = `
        SELECT s.*, p.name as plan_name, p.description as plan_description
        FROM servers s
        LEFT JOIN plans p ON s.plan_id = p.id
        WHERE s.username = ? AND s.is_suspended = FALSE
      `

      const rows = await this.db.queryPanel(sql, [credentials.username])

      if (rows.length === 0) {
        return null
      }

      const client = rows[0]

      // Verificar senha (plain text comparison)
      if (client.password !== credentials.password) {
        return null
      }

      // Retornar dados do cliente no formato esperado
      return {
        id: client.id,
        username: client.username,
        senha: client.password, // Manter compatibilidade
        email: client.client_email,
        role: 'client', // Role específico para clientes
        is_active: true,
        plan_id: client.plan_id,
        plan_name: client.plan_name,
        hotel_name: client.hotel_name,
        hotel_url: client.hotel_url,
        tcp_port: client.tcp_port,
        mus_port: client.mus_port,
        nitro_port: client.nitro_port,
        created_at: new Date(client.created_at),
        updated_at: new Date(client.updated_at)
      }
    } catch (error) {
      Logger.error('Erro na autenticação do cliente:', error)
      return null
    }
  }

  /**
   * Gera tokens JWT
   */
  generateTokens(user: User, sessionType: 'client' | 'admin' | 'reseller' = 'client'): AuthTokens {
    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
      sessionType,
      type: 'access'
    }

    const accessToken = (jwt as any).sign(payload, config.jwtSecret, {
      expiresIn: (config.jwtExpiresIn as string) || '24h'
    })

    const refreshPayload = {
      ...payload,
      type: 'refresh'
    }

    const refreshToken = jwt.sign(refreshPayload, config.jwtSecret, {
      expiresIn: '30d' // 30 dias
    })

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: this.getTokenExpirationTime()
    }
  }

  /**
   * Verifica token JWT
   */
  async verifyToken(token: string): Promise<User | null> {
    try {
      const decoded = jwt.verify(token, config.jwtSecret) as any

      if (decoded.type !== 'access') {
        return null
      }

      const user = await this.findUserById(decoded.id, decoded.sessionType)

      if (!user || !user.is_active) {
        return null
      }

      return user
    } catch (error) {
      Logger.error('Erro ao verificar token:', error)
      return null
    }
  }

  /**
   * Busca usuário por ID (verifica administrators, servers ou reseller_accounts baseado no sessionType)
   */
  async findUserById(id: number, sessionType: string = 'admin'): Promise<User | null> {
    try {
      if (sessionType === 'client') {
        // Para clientes, buscar na tabela servers
        const sql = `
          SELECT s.*, p.name as plan_name, p.description as plan_description
          FROM servers s
          LEFT JOIN plans p ON s.plan_id = p.id
          WHERE s.id = ?
        `

        const rows = await this.db.queryPanel(sql, [id])

        if (rows.length === 0) {
          return null
        }

        const row = rows[0]
        return {
          id: row.id,
          username: row.username,
          senha: row.password, // Manter compatibilidade
          email: row.client_email,
          role: 'client',
          is_active: !row.is_suspended,
          plan_id: row.plan_id,
          plan_name: row.plan_name,
          hotel_name: row.hotel_name,
          hotel_url: row.hotel_url,
          tcp_port: row.tcp_port,
          mus_port: row.mus_port,
          nitro_port: row.nitro_port,
          created_at: new Date(row.created_at),
          updated_at: new Date(row.updated_at)
        }
      } else if (sessionType === 'reseller') {
        // Para revendedores, buscar na tabela reseller_accounts
        const sql = `
          SELECT ra.*, rp.name as plan_name, rp.description as plan_description
          FROM reseller_accounts ra
          LEFT JOIN reseller_plans rp ON ra.plan_id = rp.id
          WHERE ra.id = ?
        `

        const rows = await this.db.queryPanel(sql, [id])

        if (rows.length === 0) {
          return null
        }

        const row = rows[0]
        return {
          id: row.id,
          username: row.username,
          senha: row.password, // Manter compatibilidade
          email: row.email,
          role: 'reseller',
          is_active: row.is_active,
          plan_id: row.plan_id,
          plan_name: row.plan_name,
          used_hotels: row.used_hotels,
          max_hotels: row.max_hotels,
          used_disk_space: row.used_disk_space,
          max_disk_space: row.max_disk_space,
          used_memory: row.used_memory,
          created_at: new Date(row.created_at),
          updated_at: new Date(row.updated_at)
        }
      } else {
        // Para admin, buscar na tabela administrators
        return await this.findById(id)
      }
    } catch (error) {
      Logger.error('Erro ao buscar usuário por ID e tipo:', error)
      return null
    }
  }

  /**
   * Atualiza último login
   */
  private async updateLastLogin(id: number): Promise<void> {
    try {
      const sql = 'UPDATE administrators SET last_login = NOW() WHERE id = ?'
      await this.db.queryPanel(sql, [id])
    } catch (error) {
      Logger.error('Erro ao atualizar último login:', error)
    }
  }

  /**
   * Obtém tempo de expiração do token
   */
  private getTokenExpirationTime(): number {
    const expiresIn = config.jwtExpiresIn

    if (expiresIn.endsWith('h')) {
      return parseInt(expiresIn.replace('h', '')) * 3600
    } else if (expiresIn.endsWith('d')) {
      return parseInt(expiresIn.replace('d', '')) * 86400
    } else if (expiresIn.endsWith('m')) {
      return parseInt(expiresIn.replace('m', '')) * 60
    } else {
      return parseInt(expiresIn) || 86400 // padrão 24h
    }
  }

  /**
   * Obtém permissões do usuário
   */
  async getUserPermissions(userId: number): Promise<Record<string, boolean>> {
    try {
      const sql = 'SELECT role FROM administrators WHERE id = ?'
      const rows = await this.db.queryPanel(sql, [userId]) as any[]

      if (rows.length === 0) {
        return this.getBasicPermissions() // Usuário não encontrado, permissões básicas
      }

      const userRole = rows[0].role

      // Se for admin, tem todas as permissões
      if (userRole === 'admin') {
        return this.getAllPermissions(true)
      }

      // Para outros roles, verificar se existe uma tabela de permissões específicas
      try {
        const permissionSql = 'SELECT permission, granted FROM administrator_permissions WHERE admin_id = ?'
        const permissionRows = await this.db.queryPanel(permissionSql, [userId]) as any[]

        if (permissionRows.length > 0) {
          // Usuário tem permissões específicas definidas
          const permissions = this.getBasicPermissions() // Começar com permissões básicas
          permissionRows.forEach(row => {
            permissions[row.permission] = row.granted === 1 || row.granted === true
          })
          return permissions
        }
      } catch (error) {
        // Tabela de permissões específicas pode não existir ainda
      }

      // Fallback: permissões baseadas no role
      switch (userRole) {
        case 'moderator':
          return {
            ...this.getBasicPermissions(),
            'users_edit': true,
            'users_badges': true,
            'users_rooms': true,
            'bans_management': true,
            'logs_conversations': true,
            'logs_console': true
          }
        case 'manager':
          return {
            ...this.getAllPermissions(true),
            // Managers têm quase todas as permissões, exceto algumas críticas
            'permissions_management': false,
            'permissions_edit': false,
            'panel_permissions_management': false,
            'panel_permissions_edit': false
          }
        default:
          return this.getBasicPermissions()
      }
    } catch (error) {
      Logger.error('Erro ao obter permissões do usuário:', error)
      return this.getBasicPermissions() // Em caso de erro, retornar permissões básicas
    }
  }

  /**
   * Verifica se usuário tem permissão
   */
  async hasPermission(userId: number, permission: string): Promise<boolean> {
    const permissions = await this.getUserPermissions(userId)
    return permissions[permission] === true
  }

  /**
   * Obtém todas as permissões disponíveis
   */
  private getAllPermissions(value: boolean = false): Record<string, boolean> {
    const permissions = [
      // Login
      'login',

      // Logs
      'logs_conversations', 'logs_console', 'logs_login', 'logs_room_purchases',
      'logs_pay', 'logs_staff', 'logs_trades', 'logs_rares', 'logs_panel',
      'logs_marketplace', 'logs_chooser_mobis', 'logs_name_changes', 'logs_events',

      // Gerenciamento
      'catalog_pages_management', 'catalog_items_management', 'catalog_pages_delete',
      'image_upload', 'catalog_pages_edit', 'catalog_items_edit', 'catalog_items_delete',
      'staff_alert_send', 'texts_management', 'texts_edit', 'mobis_add',
      'emulator_management', 'files_management', 'database_management',
      'permissions_management', 'permissions_edit', 'panel_permissions_management',
      'panel_permissions_edit', 'panel_config_management', 'emulator_config_management',
      'emulator_plugins_management', 'backups_management', 'plugins_management',
      'plugins_add', 'domains_management', 'dns_management', 'dns_add',
      'password_change', 'catalog_icon_upload',

      // Emblemas
      'badges_create', 'badges_view', 'badges_edit', 'badges_delete',

      // Filtros
      'filter_management', 'filter_add', 'filter_delete',

      // Bans
      'bans_management', 'bans_delete', 'ip_management', 'ip_accounts_management',

      // Usuários
      'users_search', 'users_badges', 'users_badges_delete', 'users_rooms',
      'users_edit', 'users_info', 'users_rank_edit', 'users_credits_edit',
      'users_online', 'users_staff', 'users_inventory', 'users_items',
      'users_groups', 'users_ltds', 'users_fakes', 'users_credits_give',

      // Raros
      'rares_add', 'rares_view', 'rares_delete', 'rares_edit', 'rares_delete_added',

      // Relatórios
      'online_reports', 'event_reports',

      // VIP
      'vip_add', 'vip_users', 'vip_users_edit', 'vip_logs', 'vip_users_remove',

      // Reinstalações
      'cms_reinstall', 'database_reinstall', 'player_reinstall', 'emulator_reinstall',
      'hk_reinstall', 'catalog_reinstall', 'cms_config', 'hk_config', 'cms_config_panel',

      // Domínios
      'domain_add'
    ]

    const result: Record<string, boolean> = {}
    permissions.forEach(permission => {
      result[permission] = value
    })

    return result
  }

  /**
   * Obtém permissões básicas
   */
  private getBasicPermissions(): Record<string, boolean> {
    return {
      'login': true,
      'users_online': true,
      'users_search': true,
      'users_info': true,
      'online_reports': true
    }
  }

  /**
   * Conta usuários por role
   */
  async countByRole(): Promise<Record<string, number>> {
    try {
      const sql = `
        SELECT role, COUNT(*) as count
        FROM administrators
        WHERE is_active = TRUE
        GROUP BY role
      `

      const rows = await this.db.queryPanel(sql) as any[]

      const result: Record<string, number> = {
        admin: 0,
        moderator: 0
      }

      rows.forEach(row => {
        result[row.role] = row.count
      })

      return result
    } catch (error) {
      Logger.error('Erro ao contar usuários por role:', error)
      return { admin: 0, moderator: 0 }
    }
  }

  /**
   * Lista usuários recentes (últimos logins)
   */
  async getRecentLogins(limit: number = 10): Promise<User[]> {
    try {
      const sql = `
        SELECT id, username, email, role, last_login, created_at
        FROM administrators
        WHERE is_active = TRUE AND last_login IS NOT NULL
        ORDER BY last_login DESC
        LIMIT ?
      `

      const rows = await this.db.queryPanel(sql, [limit])

      return rows.map(row => ({
        id: row.id,
        username: row.username,
        senha: row.password,
        email: row.email,
        role: row.role,
        is_active: true,
        last_login: row.last_login ? new Date(row.last_login) : undefined,
        created_at: new Date(row.created_at)
      }))
    } catch (error) {
      Logger.error('Erro ao buscar logins recentes:', error)
      return []
    }
  }

  /**
   * Get user service metrics and health status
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
   * Get user service alerts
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
      alerts.critical.push('User circuit breaker is OPEN - service unavailable')
    } else if (this.circuitBreaker.state === 'half-open') {
      alerts.warnings.push('User circuit breaker is HALF-OPEN - testing recovery')
    }

    // Error rate alerts
    const errorRate = this.metrics.totalRequests > 0 ?
      (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0

    if (errorRate > 50) {
      alerts.critical.push(`High user error rate: ${errorRate.toFixed(1)}%`)
    } else if (errorRate > 20) {
      alerts.warnings.push(`Elevated user error rate: ${errorRate.toFixed(1)}%`)
    }

    // Response time alerts
    if (this.metrics.averageResponseTime > 5000) {
      alerts.critical.push(`Slow user response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    } else if (this.metrics.averageResponseTime > 2000) {
      alerts.warnings.push(`Elevated user response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    }

    // Health check alerts
    if (!this.metrics.isHealthy) {
      alerts.critical.push('User service health check failed - service may be degraded')
    }

    return alerts
  }

  /**
   * Clear user cache
   */
  clearCache(): void {
    this.cache.clear()
    Logger.info('User cache cleared')
  }

  /**
   * Test user service connectivity and functionality
   */
  async testConnection(): Promise<{
    success: boolean
    message: string
    details?: any
  }> {
    try {
      // Test database connectivity
      await this.db.queryPanel('SELECT 1')

      // Test bcrypt functionality
      const testHash = await bcrypt.hash('test_password', 10)
      const testCompare = await bcrypt.compare('test_password', testHash)
      if (!testCompare) {
        throw new Error('Bcrypt functionality test failed')
      }

      // Test JWT functionality
      const testToken = jwt.sign({ test: 'data' }, config.jwtSecret, { expiresIn: '1h' })
      const decoded = jwt.verify(testToken, config.jwtSecret)
      if (!decoded) {
        throw new Error('JWT functionality test failed')
      }

      // Test cache functionality
      if (this.cacheEnabled) {
        this.setCache('test', 'test_value', 1000)
        const cached = this.getCache('test')
        if (cached !== 'test_value') {
          throw new Error('Cache functionality test failed')
        }
      }

      // Get user statistics
      const totalUsers = await this.db.queryPanel('SELECT COUNT(*) as count FROM administrators')

      return {
        success: true,
        message: 'User service is healthy',
        details: {
          database: 'connected',
          bcrypt: 'functional',
          jwt: 'functional',
          cache: this.cacheEnabled ? 'enabled' : 'disabled',
          circuitBreaker: this.circuitBreaker.state,
          totalUsers: totalUsers[0]?.count || 0,
          metrics: this.getMetrics()
        }
      }
    } catch (error: any) {
      return {
        success: false,
        message: `User service test failed: ${error.message}`,
        details: {
          error: error.message,
          circuitBreaker: this.circuitBreaker.state
        }
      }
    }
  }
}
