import Database from '@/config/database'
import { User, Permission } from '@/types'
import { Logger } from '@/utils/logger'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { config } from '@/config'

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

  /**
   * Busca todos os usuários
   */
  async findAll(): Promise<User[]> {
    try {
      const sql = `
        SELECT id, username, email, role, is_active, last_login, created_at, updated_at
        FROM administrators
        ORDER BY created_at DESC
      `

      const rows = await this.db.query(sql)

      return rows.map(row => ({
        id: row.id,
        username: row.username,
        senha: row.password, // Mantém compatibilidade
        email: row.email,
        role: row.role,
        is_active: row.is_active,
        last_login: row.last_login ? new Date(row.last_login) : undefined,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))
    } catch (error) {
      Logger.error('Erro ao buscar usuários:', error)
      throw error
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

      const rows = await this.db.query(sql, [id])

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
        SELECT id, username, email, role, is_active, last_login, created_at, updated_at
        FROM administrators
        WHERE username = ?
      `

      const rows = await this.db.query(sql, [username])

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
        last_login: row.last_login ? new Date(row.last_login) : undefined,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar usuário por username:', error)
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

      const result = await this.db.query(sql, [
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

      await this.db.query(sql, updateValues)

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
      const result = await this.db.query(sql, [id]) as any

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
      const result = await this.db.query(sql, [hashedPassword, id]) as any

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
   * Gera tokens JWT
   */
  generateTokens(user: User): AuthTokens {
    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
      type: 'access'
    }

    const accessToken = jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn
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

      const user = await this.findById(decoded.id)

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
   * Atualiza último login
   */
  private async updateLastLogin(id: number): Promise<void> {
    try {
      const sql = 'UPDATE administrators SET last_login = NOW() WHERE id = ?'
      await this.db.query(sql, [id])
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
      const rows = await this.db.query(sql, [userId]) as any[]

      if (rows.length === 0) {
        return {}
      }

      const userRole = rows[0].role

      // Se for admin, tem todas as permissões
      if (userRole === 'admin') {
        return this.getAllPermissions(true)
      }

      // Para outros roles, buscar permissões específicas
      // Por enquanto, retornar permissões básicas
      return this.getBasicPermissions()
    } catch (error) {
      Logger.error('Erro ao obter permissões do usuário:', error)
      return {}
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

      const rows = await this.db.query(sql) as any[]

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

      const rows = await this.db.query(sql, [limit])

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
}
