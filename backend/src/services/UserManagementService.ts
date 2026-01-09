import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogService } from './LogService'
import { ServerService } from './ServerService'
import mysql from 'mysql2/promise'

export interface HotelUser {
  id: number
  username: string
  real_name: string
  password: string
  mail?: string
  mail_verified: boolean
  account_created: number
  account_day_of_birth: number
  last_login: number
  last_online: number
  motto: string
  look: string
  gender: 'M' | 'F'
  rank: number
  credits: number
  pixels: number
  points: number
  online: boolean
  auth_ticket: string
  ip_register: string
  ip_current: string
  machine_id: string
  home_room: number
  secret_key?: string
  pincode?: string
  extra_rank?: number
}

export interface UserInventory {
  id: number
  user_id: number
  item_id: number
  item_name: string
  type: 'furni' | 'badge' | 'pet' | 'bot'
  amount: number
  rare: boolean
  created_at: Date
}

export interface StaffMember {
  id: number
  user_id: number
  username: string
  rank: number
  rank_name: string
  permissions: string[]
  motto?: string
  last_login?: Date
  online: boolean
  created_at: Date
}

export interface Room {
  id: number
  owner_id: number
  owner_name: string
  name: string
  description: string
  model: string
  users_now: number
  users_max: number
  score: number
  category: number
  password?: string
  thumbnail?: string
  allow_pets: boolean
  allow_pets_eat: boolean
  allow_walkthrough: boolean
  allow_hide_walls: boolean
  wall_thickness: number
  floor_thickness: number
  chat_mode: number
  chat_weight: number
  chat_speed: number
  chat_hearing_distance: number
  chat_protection: number
  created_at: Date
}

export interface UpdateUserRequest {
  motto?: string
  credits?: number
  diamonds?: number
  duckets?: number
  rank?: number
  home_room?: number
}

export interface UpdateRoomRequest {
  name?: string
  description?: string
  users_max?: number
  password?: string
  allow_pets?: boolean
  allow_pets_eat?: boolean
  allow_walkthrough?: boolean
  allow_hide_walls?: boolean
  chat_mode?: number
  chat_speed?: number
}

export class UserManagementService {
  private db = Database.getInstance()
  private logService = new LogService()
  private serverService = new ServerService()

  /**
   * Conecta à base de dados do servidor do usuário
   */
  private async connectToHotelDB(serverId: number): Promise<mysql.Connection> {
    const server = await this.serverService.findById(serverId)
    if (!server) {
      throw new Error('Servidor não encontrado')
    }

    // Configuração da conexão para o banco do hotel
    const connectionConfig = {
      host: process.env.DB_HOST || 'localhost',
      user: `hotel_${server.username}`,
      password: process.env.DB_PASSWORD || '',
      database: `hotel_${server.username}`,
      port: parseInt(process.env.DB_PORT || '3306')
    }

    try {
      const connection = await mysql.createConnection(connectionConfig)
      Logger.info(`UserManagementService: Conectado à DB do hotel: ${server.username}`)
      return connection
    } catch (error) {
      Logger.error(`UserManagementService: Erro ao conectar à DB do hotel ${server.username}:`, error)
      throw error
    }
  }

  /**
   * Buscar usuário por ID ou username no banco do hotel
   */
  async findUser(serverId: number, identifier: string | number): Promise<HotelUser | null> {
    let connection: mysql.Connection | null = null

    try {
      connection = await this.connectToHotelDB(serverId)

      const isNumeric = typeof identifier === 'number' || /^\d+$/.test(identifier.toString())

      let sql: string
      let params: any[]

      if (isNumeric) {
        sql = `
          SELECT id, username, real_name, password, mail, mail_verified, account_created,
                 account_day_of_birth, last_login, last_online, motto, look, gender, rank,
                 credits, pixels, points, online, auth_ticket, ip_register, ip_current,
                 machine_id, home_room, secret_key, pincode, extra_rank
          FROM users
          WHERE id = ?
        `
        params = [parseInt(identifier.toString())]
      } else {
        sql = `
          SELECT id, username, real_name, password, mail, mail_verified, account_created,
                 account_day_of_birth, last_login, last_online, motto, look, gender, rank,
                 credits, pixels, points, online, auth_ticket, ip_register, ip_current,
                 machine_id, home_room, secret_key, pincode, extra_rank
          FROM users
          WHERE username = ?
        `
        params = [identifier.toString()]
      }

      const [rows] = await connection.execute(sql, params) as any[]

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        username: row.username,
        real_name: row.real_name,
        password: row.password,
        mail: row.mail,
        mail_verified: row.mail_verified === '1',
        account_created: row.account_created,
        account_day_of_birth: row.account_day_of_birth,
        last_login: row.last_login,
        last_online: row.last_online,
        motto: row.motto,
        look: row.look,
        gender: row.gender,
        rank: row.rank,
        credits: row.credits,
        pixels: row.pixels,
        points: row.points,
        online: row.online === '1',
        auth_ticket: row.auth_ticket,
        ip_register: row.ip_register,
        ip_current: row.ip_current,
        machine_id: row.machine_id,
        home_room: row.home_room,
        secret_key: row.secret_key,
        pincode: row.pincode,
        extra_rank: row.extra_rank
      }
    } catch (error) {
      Logger.error('Erro ao buscar usuário do hotel:', error)
      return null
    } finally {
      if (connection) {
        await connection.end()
      }
    }
  }

  /**
   * Listar usuários com filtros
   */
  async listUsers(serverId: number, filters: {
    online?: boolean
    rank_min?: number
    rank_max?: number
    credits_min?: number
    credits_max?: number
    search?: string
    page?: number
    limit?: number
  } = {}): Promise<{
    users: HotelUser[]
    total: number
    page: number
    pages: number
  }> {
    let connection: mysql.Connection | null = null

    try {
      connection = await this.connectToHotelDB(serverId)
      const page = Math.max(1, filters.page || 1)
      const limit = Math.min(100, Math.max(10, filters.limit || 50))
      const offset = (page - 1) * limit

      let conditions: string[] = []
      let params: any[] = []

      if (filters.online !== undefined) {
        conditions.push('online = ?')
        params.push(filters.online ? '1' : '0')
      }

      if (filters.rank_min !== undefined) {
        conditions.push('rank >= ?')
        params.push(filters.rank_min)
      }

      if (filters.rank_max !== undefined) {
        conditions.push('rank <= ?')
        params.push(filters.rank_max)
      }

      if (filters.credits_min !== undefined) {
        conditions.push('credits >= ?')
        params.push(filters.credits_min)
      }

      if (filters.credits_max !== undefined) {
        conditions.push('credits <= ?')
        params.push(filters.credits_max)
      }

      if (filters.search && filters.search.trim()) {
        conditions.push('(username LIKE ? OR motto LIKE ?)')
        const searchPattern = `%${filters.search.trim()}%`
        params.push(searchPattern, searchPattern)
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

      // Contar total
      const countSql = `SELECT COUNT(*) as total FROM users ${whereClause}`
      const [countRows] = await connection.execute(countSql, params) as any[]
      const total = countRows[0]?.total || 0

      // Buscar usuários
      const sql = `
        SELECT id, username, real_name, mail, account_created, last_login, last_online,
               motto, look, gender, rank, credits, pixels, points, online, ip_register,
               ip_current, home_room
        FROM users
        ${whereClause}
        ORDER BY
          CASE WHEN online = '1' THEN 0 ELSE 1 END,
          last_online DESC,
          username ASC
        LIMIT ? OFFSET ?
      `

      params.push(limit, offset)

      const [rows] = await connection.execute(sql, params) as any[]

      const users: HotelUser[] = rows.map(row => ({
        id: row.id,
        username: row.username,
        real_name: row.real_name,
        mail: row.mail,
        account_created: row.account_created,
        last_login: row.last_login,
        last_online: row.last_online,
        motto: row.motto,
        look: row.look,
        gender: row.gender,
        rank: row.rank,
        credits: row.credits,
        pixels: row.pixels,
        points: row.points,
        online: row.online === '1',
        ip_register: row.ip_register,
        ip_current: row.ip_current,
        home_room: row.home_room,
        password: '',
        mail_verified: false,
        account_day_of_birth: 0,
        auth_ticket: '',
        machine_id: '',
        secret_key: '',
        pincode: '',
        extra_rank: 0
      }))

      return {
        users,
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    } catch (error) {
      Logger.error('Erro ao listar usuários do hotel:', error)
      return { users: [], total: 0, page: 1, pages: 0 }
    } finally {
      if (connection) {
        await connection.end()
      }
    }
  }

  /**
   * Atualizar usuário
   */
  async updateUser(userId: number, updates: UpdateUserRequest): Promise<HotelUser | null> {
    try {
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (updates.motto !== undefined) {
        updateFields.push('motto = ?')
        updateValues.push(updates.motto.trim())
      }

      if (updates.credits !== undefined) {
        updateFields.push('credits = ?')
        updateValues.push(Math.max(0, updates.credits))
      }

      if (updates.diamonds !== undefined) {
        updateFields.push('diamonds = ?')
        updateValues.push(Math.max(0, updates.diamonds))
      }

      if (updates.duckets !== undefined) {
        updateFields.push('duckets = ?')
        updateValues.push(Math.max(0, updates.duckets))
      }

      if (updates.rank !== undefined) {
        updateFields.push('rank = ?')
        updateValues.push(Math.max(1, updates.rank))
      }

      if (updates.home_room !== undefined) {
        updateFields.push('home_room = ?')
        updateValues.push(updates.home_room)
      }

      if (updateFields.length === 0) {
        return await this.findUser(userId)
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(userId)

      const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`

      await this.db.queryPanel(sql, updateValues)

      const user = await this.findUser(userId)

      if (user) {
        Logger.info(`Usuário atualizado: ${user.username} (ID: ${userId})`)

        // Registrar log
        await this.logService.logUserAction(
          userId,
          'PROFILE_UPDATED',
          `Perfil do usuário ${user.username} atualizado`,
          undefined
        )
      }

      return user
    } catch (error) {
      Logger.error('Erro ao atualizar usuário:', error)
      throw error
    }
  }

  /**
   * Obter inventário do usuário
   */
  async getUserInventory(userId: number, type?: 'furni' | 'badge' | 'pet' | 'bot', page: number = 1, limit: number = 50): Promise<{
    items: UserInventory[]
    total: number
    page: number
    pages: number
  }> {
    try {
      const offset = (page - 1) * limit

      let conditions: string[] = ['ui.user_id = ?']
      let params: any[] = [userId]

      if (type) {
        conditions.push('ui.type = ?')
        params.push(type)
      }

      const whereClause = conditions.join(' AND ')

      // Contar total
      const countSql = `
        SELECT COUNT(*) as total
        FROM user_inventory ui
        WHERE ${whereClause}
      `
      const countRows = await this.db.queryPanel(countSql, params)
      const total = countRows[0].total

      // Buscar itens
      const sql = `
        SELECT ui.id, ui.user_id, ui.item_id, ui.item_name, ui.type, ui.amount, ui.rare, ui.created_at
        FROM user_inventory ui
        WHERE ${whereClause}
        ORDER BY ui.rare DESC, ui.created_at DESC
        LIMIT ? OFFSET ?
      `

      params.push(limit, offset)

      const rows = await this.db.queryPanel(sql, params)

      const items: UserInventory[] = rows.map(row => ({
        id: row.id,
        user_id: row.user_id,
        item_id: row.item_id,
        item_name: row.item_name,
        type: row.type,
        amount: row.amount,
        rare: row.rare === 1,
        created_at: new Date(row.created_at)
      }))

      return {
        items,
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    } catch (error) {
      Logger.error('Erro ao obter inventário do usuário:', error)
      return { items: [], total: 0, page: 1, pages: 0 }
    }
  }

  /**
   * Dar item ao usuário
   */
  async giveItemToUser(userId: number, itemId: number, itemName: string, type: 'furni' | 'badge' | 'pet' | 'bot', amount: number = 1): Promise<boolean> {
    try {
      // Verificar se usuário existe
      const user = await this.findUser(userId)
      if (!user) {
        throw new Error('Usuário não encontrado')
      }

      // Se for badge, verificar se já tem
      if (type === 'badge') {
        const existingBadge = await this.db.queryPanel(
          'SELECT id FROM user_inventory WHERE user_id = ? AND item_id = ? AND type = "badge"',
          [userId, itemId]
        )

        if (existingBadge.length > 0) {
          throw new Error('Usuário já possui este badge')
        }
      }

      const sql = `
        INSERT INTO user_inventory (user_id, item_id, item_name, type, amount, rare, created_at)
        VALUES (?, ?, ?, ?, ?, FALSE, NOW())
      `

      await this.db.queryPanel(sql, [userId, itemId, itemName, type, amount])

      Logger.info(`Item dado ao usuário: ${itemName} x${amount} para ${user.username}`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'ITEM_GIVEN',
        `Item ${itemName} x${amount} dado ao usuário ${user.username}`,
        undefined
      )

      return true
    } catch (error) {
      Logger.error('Erro ao dar item ao usuário:', error)
      throw error
    }
  }

  /**
   * Remover item do usuário
   */
  async removeItemFromUser(userId: number, itemId: number, type: 'furni' | 'badge' | 'pet' | 'bot', amount?: number): Promise<boolean> {
    try {
      const user = await this.findUser(userId)
      if (!user) {
        throw new Error('Usuário não encontrado')
      }

      if (amount && amount > 0) {
        // Diminuir quantidade
        const sql = `
          UPDATE user_inventory
          SET amount = GREATEST(0, amount - ?)
          WHERE user_id = ? AND item_id = ? AND type = ?
        `
        await this.db.queryPanel(sql, [amount, userId, itemId, type])
      } else {
        // Remover completamente
        const sql = 'DELETE FROM user_inventory WHERE user_id = ? AND item_id = ? AND type = ?'
        await this.db.queryPanel(sql, [userId, itemId, type])
      }

      Logger.info(`Item removido do usuário: item ${itemId} (${type}) de ${user.username}`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'ITEM_REMOVED',
        `Item ${itemId} (${type}) removido do usuário ${user.username}`,
        undefined
      )

      return true
    } catch (error) {
      Logger.error('Erro ao remover item do usuário:', error)
      throw error
    }
  }

  /**
   * Listar staff
   */
  async getStaff(onlineOnly: boolean = false): Promise<StaffMember[]> {
    try {
      let sql = `
        SELECT u.id, u.username, u.rank, r.name as rank_name, u.motto, u.last_online, u.online,
               GROUP_CONCAT(p.name) as permissions, u.created_at
        FROM users u
        LEFT JOIN ranks r ON u.rank = r.id
        LEFT JOIN rank_permissions rp ON r.id = rp.rank_id
        LEFT JOIN permissions p ON rp.permission_id = p.id
        WHERE u.rank > 1
      `

      const params: any[] = []

      if (onlineOnly) {
        sql += ' AND u.online = 1'
      }

      sql += `
        GROUP BY u.id
        ORDER BY u.rank DESC, u.online DESC, u.last_online DESC
      `

      const rows = await this.db.queryPanel(sql, params)

      return rows.map(row => ({
        id: row.id,
        user_id: row.id,
        username: row.username,
        rank: row.rank,
        rank_name: row.rank_name || `Rank ${row.rank}`,
        permissions: row.permissions ? row.permissions.split(',') : [],
        motto: row.motto,
        last_login: row.last_online ? new Date(row.last_online) : undefined,
        online: row.online === 1,
        created_at: new Date(row.created_at)
      }))
    } catch (error) {
      Logger.error('Erro ao listar staff:', error)
      return []
    }
  }

  /**
   * Listar quartos
   */
  async getRooms(filters: {
    owner_id?: number
    category?: number
    search?: string
    page?: number
    limit?: number
  } = {}): Promise<{
    rooms: Room[]
    total: number
    page: number
    pages: number
  }> {
    try {
      const page = Math.max(1, filters.page || 1)
      const limit = Math.min(100, Math.max(10, filters.limit || 50))
      const offset = (page - 1) * limit

      let conditions: string[] = []
      let params: any[] = []

      if (filters.owner_id) {
        conditions.push('owner_id = ?')
        params.push(filters.owner_id)
      }

      if (filters.category) {
        conditions.push('category = ?')
        params.push(filters.category)
      }

      if (filters.search && filters.search.trim()) {
        conditions.push('(name LIKE ? OR description LIKE ?)')
        const searchPattern = `%${filters.search.trim()}%`
        params.push(searchPattern, searchPattern)
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

      // Contar total
      const countSql = `SELECT COUNT(*) as total FROM rooms ${whereClause}`
      const countRows = await this.db.queryPanel(countSql, params)
      const total = countRows[0].total

      // Buscar quartos
      const sql = `
        SELECT r.id, r.owner_id, u.username as owner_name, r.name, r.description, r.model,
               r.users_now, r.users_max, r.score, r.category, r.password, r.thumbnail,
               r.allow_pets, r.allow_pets_eat, r.allow_walkthrough, r.allow_hide_walls,
               r.wall_thickness, r.floor_thickness, r.chat_mode, r.chat_weight,
               r.chat_speed, r.chat_hearing_distance, r.chat_protection, r.created_at
        FROM rooms r
        LEFT JOIN users u ON r.owner_id = u.id
        ${whereClause}
        ORDER BY r.users_now DESC, r.score DESC, r.created_at DESC
        LIMIT ? OFFSET ?
      `

      params.push(limit, offset)

      const rows = await this.db.queryPanel(sql, params)

      const rooms: Room[] = rows.map(row => ({
        id: row.id,
        owner_id: row.owner_id,
        owner_name: row.owner_name || 'Unknown',
        name: row.name,
        description: row.description,
        model: row.model,
        users_now: row.users_now,
        users_max: row.users_max,
        score: row.score,
        category: row.category,
        password: row.password,
        thumbnail: row.thumbnail,
        allow_pets: row.allow_pets === 1,
        allow_pets_eat: row.allow_pets_eat === 1,
        allow_walkthrough: row.allow_walkthrough === 1,
        allow_hide_walls: row.allow_hide_walls === 1,
        wall_thickness: row.wall_thickness,
        floor_thickness: row.floor_thickness,
        chat_mode: row.chat_mode,
        chat_weight: row.chat_weight,
        chat_speed: row.chat_speed,
        chat_hearing_distance: row.chat_hearing_distance,
        chat_protection: row.chat_protection,
        created_at: new Date(row.created_at)
      }))

      return {
        rooms,
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    } catch (error) {
      Logger.error('Erro ao listar quartos:', error)
      return { rooms: [], total: 0, page: 1, pages: 0 }
    }
  }

  /**
   * Atualizar quarto
   */
  async updateRoom(roomId: number, updates: UpdateRoomRequest): Promise<Room | null> {
    try {
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (updates.name !== undefined) {
        if (!updates.name.trim()) {
          throw new Error('Nome do quarto é obrigatório')
        }
        updateFields.push('name = ?')
        updateValues.push(updates.name.trim())
      }

      if (updates.description !== undefined) {
        updateFields.push('description = ?')
        updateValues.push(updates.description || '')
      }

      if (updates.users_max !== undefined) {
        updateFields.push('users_max = ?')
        updateValues.push(Math.max(1, Math.min(100, updates.users_max)))
      }

      if (updates.password !== undefined) {
        updateFields.push('password = ?')
        updateValues.push(updates.password || null)
      }

      if (updates.allow_pets !== undefined) {
        updateFields.push('allow_pets = ?')
        updateValues.push(updates.allow_pets ? 1 : 0)
      }

      if (updates.allow_pets_eat !== undefined) {
        updateFields.push('allow_pets_eat = ?')
        updateValues.push(updates.allow_pets_eat ? 1 : 0)
      }

      if (updates.allow_walkthrough !== undefined) {
        updateFields.push('allow_walkthrough = ?')
        updateValues.push(updates.allow_walkthrough ? 1 : 0)
      }

      if (updates.allow_hide_walls !== undefined) {
        updateFields.push('allow_hide_walls = ?')
        updateValues.push(updates.allow_hide_walls ? 1 : 0)
      }

      if (updates.chat_mode !== undefined) {
        updateFields.push('chat_mode = ?')
        updateValues.push(Math.max(0, Math.min(2, updates.chat_mode)))
      }

      if (updates.chat_speed !== undefined) {
        updateFields.push('chat_speed = ?')
        updateValues.push(Math.max(0, Math.min(2, updates.chat_speed)))
      }

      if (updateFields.length === 0) {
        return await this.getRoomById(roomId)
      }

      updateValues.push(roomId)
      const sql = `UPDATE rooms SET ${updateFields.join(', ')} WHERE id = ?`

      await this.db.queryPanel(sql, updateValues)

      const room = await this.getRoomById(roomId)

      if (room) {
        Logger.info(`Quarto atualizado: ${room.name} (ID: ${roomId})`)

        // Registrar log
        await this.logService.logAdminAction(
          0,
          'ROOM_UPDATED',
          `Quarto ${room.name} atualizado`,
          undefined
        )
      }

      return room
    } catch (error) {
      Logger.error('Erro ao atualizar quarto:', error)
      throw error
    }
  }

  /**
   * Buscar quarto por ID
   */
  private async getRoomById(roomId: number): Promise<Room | null> {
    try {
      const result = await this.getRooms({ page: 1, limit: 1 })
      const rooms = result.rooms.filter(r => r.id === roomId)
      return rooms.length > 0 ? rooms[0] : null
    } catch (error) {
      Logger.error('Erro ao buscar quarto por ID:', error)
      return null
    }
  }

  /**
   * Obter estatísticas dos usuários
   */
  async getUserStats(): Promise<{
    total_users: number
    online_users: number
    total_credits: number
    total_diamonds: number
    total_duckets: number
    users_by_rank: Record<string, number>
    top_credits: HotelUser[]
    top_diamonds: HotelUser[]
    top_duckets: HotelUser[]
  }> {
    try {
      // Estatísticas gerais
      const generalStats = await this.db.queryPanel(`
        SELECT
          COUNT(*) as total_users,
          SUM(CASE WHEN online = 1 THEN 1 ELSE 0 END) as online_users,
          SUM(credits) as total_credits,
          SUM(diamonds) as total_diamonds,
          SUM(duckets) as total_duckets
        FROM users
      `)

      // Usuários por rank
      const rankStats = await this.db.queryPanel(`
        SELECT rank, COUNT(*) as count
        FROM users
        GROUP BY rank
        ORDER BY rank
      `)

      const usersByRank: Record<string, number> = {}
      rankStats.forEach(row => {
        usersByRank[`Rank ${row.rank}`] = row.count
      })

      // Top usuários
      const topCredits = await this.db.queryPanel(`
        SELECT id, username, credits
        FROM users
        ORDER BY credits DESC
        LIMIT 10
      `)

      const topDiamonds = await this.db.queryPanel(`
        SELECT id, username, diamonds
        FROM users
        ORDER BY diamonds DESC
        LIMIT 10
      `)

      const topDuckets = await this.db.queryPanel(`
        SELECT id, username, duckets
        FROM users
        ORDER BY duckets DESC
        LIMIT 10
      `)

      return {
        total_users: generalStats[0].total_users || 0,
        online_users: generalStats[0].online_users || 0,
        total_credits: generalStats[0].total_credits || 0,
        total_diamonds: generalStats[0].total_diamonds || 0,
        total_duckets: generalStats[0].total_duckets || 0,
        users_by_rank: usersByRank,
        top_credits: topCredits.map(row => ({
          id: row.id,
          username: row.username,
          credits: row.credits
        } as HotelUser)),
        top_diamonds: topDiamonds.map(row => ({
          id: row.id,
          username: row.username,
          diamonds: row.diamonds
        } as HotelUser)),
        top_duckets: topDuckets.map(row => ({
          id: row.id,
          username: row.username,
          duckets: row.duckets
        } as HotelUser))
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas dos usuários:', error)
      return {
        total_users: 0,
        online_users: 0,
        total_credits: 0,
        total_diamonds: 0,
        total_duckets: 0,
        users_by_rank: {},
        top_credits: [],
        top_diamonds: [],
        top_duckets: []
      }
    }
  }

  /**
   * Kick usuário do quarto
   */
  async kickUserFromRoom(userId: number, roomId: number, reason?: string): Promise<boolean> {
    try {
      // Verificar se usuário está no quarto
      const roomUser = await this.db.queryPanel(
        'SELECT id FROM room_users WHERE user_id = ? AND room_id = ?',
        [userId, roomId]
      )

      if (roomUser.length === 0) {
        throw new Error('Usuário não está neste quarto')
      }

      // Remover usuário do quarto
      await this.db.queryPanel(
        'DELETE FROM room_users WHERE user_id = ? AND room_id = ?',
        [userId, roomId]
      )

      const user = await this.findUser(userId)
      if (user) {
        Logger.info(`Usuário kickado do quarto: ${user.username} do quarto ${roomId}`)

        // Registrar log
        await this.logService.logAdminAction(
          0,
          'USER_KICKED_FROM_ROOM',
          `Usuário ${user.username} kickado do quarto ${roomId}${reason ? `: ${reason}` : ''}`,
          undefined
        )
      }

      return true
    } catch (error) {
      Logger.error('Erro ao kickar usuário do quarto:', error)
      throw error
    }
  }

  /**
   * Banir usuário do quarto
   */
  async banUserFromRoom(userId: number, roomId: number, reason?: string): Promise<boolean> {
    try {
      const user = await this.findUser(userId)
      if (!user) {
        throw new Error('Usuário não encontrado')
      }

      // Verificar se já está banido
      const existingBan = await this.db.queryPanel(
        'SELECT id FROM room_bans WHERE user_id = ? AND room_id = ?',
        [userId, roomId]
      )

      if (existingBan.length > 0) {
        throw new Error('Usuário já está banido deste quarto')
      }

      // Adicionar ban
      await this.db.queryPanel(
        'INSERT INTO room_bans (user_id, room_id, reason, created_at) VALUES (?, ?, ?, NOW())',
        [userId, roomId, reason || 'Banido pelo staff']
      )

      Logger.info(`Usuário banido do quarto: ${user.username} do quarto ${roomId}`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'USER_BANNED_FROM_ROOM',
        `Usuário ${user.username} banido do quarto ${roomId}${reason ? `: ${reason}` : ''}`,
        undefined
      )

      return true
    } catch (error) {
      Logger.error('Erro ao banir usuário do quarto:', error)
      throw error
    }
  }
}
