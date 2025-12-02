import Database from '../config/database'
import { Logger } from '../utils/logger'
import { LogService } from './LogService'
import { ServerService } from './ServerService'
import mysql from 'mysql2/promise'
import { FileService } from './FileService'
import { BadgeSecurityService, BadgeValidationResult } from './BadgeSecurityService'
import { config } from '../config'

export interface Badge {
  id: number
  user_id?: number
  code: string
  name?: string
  description?: string
  image_path?: string
  is_active?: boolean
  created_by?: number
  created_at: Date
  updated_at?: Date
}

export interface UserBadge {
  id: number
  user_id: number
  badge_code: string
  badge_image?: string
  assigned_by: number
  assigned_at: Date
  expires_at?: Date
  is_permanent: boolean
}

export interface CreateBadgeRequest {
  code?: string
  name?: string
  description?: string
  username?: string // Username do cliente para gerar o prefixo do código
}

export interface UpdateBadgeRequest {
  code?: string
  name?: string
  description?: string
  is_active?: boolean
}

export interface AssignBadgeRequest {
  user_id: number
  badge_code: string
  expires_at?: Date
  is_permanent?: boolean
}

export class BadgeService {
  private db = Database.getInstance()
  private logService = new LogService()
  private serverService = new ServerService()
  private fileService = new FileService()
  private securityService = new BadgeSecurityService()

  private badgesImagesDir = config.badges?.uploadPath || './uploads/badges'

  /**
   * Inicializar diretório de imagens de emblemas
   */
  async initialize(): Promise<void> {
    try {
      await this.fileService.ensureDirectory(this.badgesImagesDir)
      Logger.info(`Diretório de imagens de emblemas inicializado: ${this.badgesImagesDir}`)
    } catch (error) {
      Logger.error('Erro ao inicializar diretório de imagens de emblemas:', error)
      throw error
    }
  }


  /**
   * Listar emblemas
   */
  async findAll(activeOnly: boolean = false): Promise<Badge[]> {
    try {
      let sql = `
        SELECT id, user_id, code, name, description, image_path, is_active, created_by, created_at, updated_at
        FROM badges
        WHERE 1=1
      `

      const params: any[] = []

      if (activeOnly) {
        sql += ' AND (is_active IS NULL OR is_active = TRUE)'
      }

      sql += ' ORDER BY name ASC'

      const rows = await this.db.query(sql, params)

      return rows.map(row => ({
        id: row.id,
        user_id: row.user_id,
        code: row.code,
        name: row.name,
        description: row.description,
        image_path: row.image_path,
        is_active: row.is_active !== 0, // NULL ou TRUE = ativo
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        updated_at: row.updated_at ? new Date(row.updated_at) : undefined
      }))
    } catch (error) {
      Logger.error('Erro ao listar emblemas:', error)
      return []
    }
  }

  /**
   * Buscar emblema por ID
   */
  async findById(id: number): Promise<Badge | null> {
    try {
      const sql = `
        SELECT id, user_id, code, name, description, image_path, is_active, created_by, created_at, updated_at
        FROM badges
        WHERE id = ?
      `

      const rows = await this.db.query(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        user_id: row.user_id,
        code: row.code,
        name: row.name,
        description: row.description,
        image_path: row.image_path,
        is_active: row.is_active !== 0, // NULL ou TRUE = ativo
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        updated_at: row.updated_at ? new Date(row.updated_at) : undefined
      }
    } catch (error) {
      Logger.error('Erro ao buscar emblema:', error)
      return null
    }
  }

  /**
   * Buscar emblema por código
   */
  async findByCode(code: string): Promise<Badge | null> {
    try {
      const sql = `
        SELECT id, user_id, code, name, description, image_path, is_active, created_by, created_at, updated_at
        FROM badges
        WHERE code = ?
      `

      const rows = await this.db.query(sql, [code])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        user_id: row.user_id,
        code: row.code,
        name: row.name,
        description: row.description,
        image_path: row.image_path,
        is_active: row.is_active !== 0, // NULL ou TRUE = ativo
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        updated_at: row.updated_at ? new Date(row.updated_at) : undefined
      }
    } catch (error) {
      Logger.error('Erro ao buscar emblema por código:', error)
      return null
    }
  }

  /**
   * Buscar emblema por nome
   */
  async findByName(name: string): Promise<Badge | null> {
    try {
      const sql = `
        SELECT id, user_id, code, name, description, image_path, is_active, created_by, created_at, updated_at
        FROM badges
        WHERE name = ?
      `

      const rows = await this.db.query(sql, [name])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        user_id: row.user_id,
        code: row.code,
        name: row.name,
        description: row.description,
        image_path: row.image_path,
        is_active: row.is_active !== 0, // NULL ou TRUE = ativo
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        updated_at: row.updated_at ? new Date(row.updated_at) : undefined
      }
    } catch (error) {
      Logger.error('Erro ao buscar emblema por nome:', error)
      return null
    }
  }

  /**
   * Criar emblema
   */
  async create(request: CreateBadgeRequest, createdBy: number, userId?: number): Promise<Badge> {
    try {
      // Garantir que o nome seja sempre em maiúsculo
      request.name = request.name.toUpperCase()

      // Verificar duplicatas por nome se habilitado
      if (config.badges?.enableDuplicateCheck) {
        const existingByName = await this.findByName(request.name)
        if (existingByName) {
          throw new Error('Emblema com este nome já existe')
        }
      }

      // Gerar código baseado no username se não fornecido
      let badgeCode = request.code
      if (!badgeCode) {
        badgeCode = await this.generateUniqueCode(request.name, request.username)
      } else {
        // Converter código para maiúsculo se fornecido manualmente
        badgeCode = badgeCode.toUpperCase()
      }

      // Verificar se código já existe
      const existing = await this.findByCode(badgeCode)
      if (existing) {
        throw new Error('Emblema com este código já existe')
      }

      // Validar código (apenas letras, números e underscore)
      if (!/^[A-Z0-9_]+$/.test(badgeCode)) {
        throw new Error('Código do emblema deve conter apenas letras maiúsculas, números e underscore')
      }

      const sql = `
        INSERT INTO badges (user_id, code, name, description, is_active, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, TRUE, ?, NOW(), NOW())
      `

      const result = await this.db.query(sql, [
        userId || createdBy, // Usar userId se fornecido, senão usar createdBy
        badgeCode,
        request.name,
        request.description || null,
        createdBy
      ]) as any

      const badgeId = result.insertId

      Logger.info(`Emblema criado: ${request.name} (${badgeCode}) (ID: ${badgeId})`)

      // Registrar log
      await this.logService.logAdminAction(
        createdBy,
        'BADGE_CREATED',
        `Emblema ${request.name} (${badgeCode}) criado`,
        undefined
      )

      return await this.findById(badgeId) as Badge
    } catch (error) {
      Logger.error('Erro ao criar emblema:', error)
      throw error
    }
  }

  /**
   * Atualizar emblema
   */
  async update(id: number, request: UpdateBadgeRequest): Promise<Badge | null> {
    try {
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (request.code !== undefined) {
        // Verificar se código já existe (exceto para este emblema)
        const existing = await this.findByCode(request.code)
        if (existing && existing.id !== id) {
          throw new Error('Emblema com este código já existe')
        }

        // Validar código
        if (!/^[A-Za-z0-9_]+$/.test(request.code)) {
          throw new Error('Código do emblema deve conter apenas letras, números e underscore')
        }

        updateFields.push('code = ?')
        updateValues.push(request.code)
      }

      if (request.name !== undefined) {
        updateFields.push('name = ?')
        updateValues.push(request.name)
      }
      if (request.description !== undefined) {
        updateFields.push('description = ?')
        updateValues.push(request.description)
      }
      if (request.is_active !== undefined) {
        updateFields.push('is_active = ?')
        updateValues.push(request.is_active ? 1 : 0)
      }

      if (updateFields.length === 0) {
        return await this.findById(id)
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `UPDATE badges SET ${updateFields.join(', ')} WHERE id = ?`

      await this.db.query(sql, updateValues)

      const badge = await this.findById(id)

      if (badge) {
        // Registrar log
        await this.logService.logAdminAction(
          0,
          'BADGE_UPDATED',
          `Emblema ${badge.name} (${badge.code}) atualizado`,
          undefined
        )
      }

      return badge
    } catch (error) {
      Logger.error('Erro ao atualizar emblema:', error)
      throw error
    }
  }

  /**
   * Deletar emblema
   */
  async delete(id: number): Promise<boolean> {
    try {
      const badge = await this.findById(id)
      if (!badge) {
        return false
      }

      // Verificar se há usuários com este emblema
      const userCount = await this.countUsersWithBadge(badge.code)
      if (userCount > 0) {
        throw new Error('Não é possível deletar emblema que está atribuído a usuários')
      }

      // Remover imagem se existir
      if (badge.image_path) {
        try {
          await this.fileService.deleteFile(badge.image_path)
        } catch (error) {
          Logger.warn(`Erro ao remover imagem do emblema ${id}:`, error)
        }
      }

      const sql = 'DELETE FROM badges WHERE id = ?'
      const result = await this.db.query(sql, [id]) as any

      if (result.affectedRows > 0) {
        Logger.info(`Emblema removido: ${badge.name} (${badge.code}) (ID: ${id})`)

        // Registrar log
        await this.logService.logAdminAction(
          0,
          'BADGE_DELETED',
          `Emblema ${badge.name} (${badge.code}) removido`,
          undefined
        )

        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao deletar emblema:', error)
      throw error
    }
  }

  /**
   * Deletar emblema de um usuário específico
   */
  async deleteBadge(serverId: number, code: string): Promise<boolean> {
    try {
      // Primeiro encontrar o servidor para obter o username
      const server = await this.serverService.findById(serverId)
      if (!server) {
        return false
      }

      // Conectar ao banco do hotel
      const hotelDb = await this.getHotelConnection(server.username)
      if (!hotelDb) {
        return false
      }

      // Remover o emblema do usuário
      const deleteSql = 'DELETE FROM user_badges WHERE badge_code = ?'
      await hotelDb.query(deleteSql, [code])

      Logger.info(`Emblema ${code} removido do servidor ${server.username} (ID: ${serverId})`)
      return true
    } catch (error) {
      Logger.error('Erro ao deletar emblema do usuário:', error)
      throw error
    }
  }

  /**
   * Conectar ao banco do hotel
   */
  private async getHotelConnection(username: string): Promise<mysql.Connection | null> {
    try {
      const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: `hotel_${username}`,
        connectTimeout: 5000
      })
      return connection
    } catch (error) {
      Logger.error(`Erro ao conectar ao banco hotel_${username}:`, error)
      return null
    }
  }

  /**
   * Contar usuários com um emblema específico
   */
  private async countUsersWithBadge(badgeCode: string): Promise<number> {
    try {
      const sql = 'SELECT COUNT(*) as count FROM user_badges WHERE badge_code = ?'
      const rows = await this.db.query(sql, [badgeCode]) as any[]

      return rows[0].count || 0
    } catch (error) {
      Logger.error('Erro ao contar usuários com emblema:', error)
      return 0
    }
  }

  /**
   * Gerar código único para emblema baseado no username do cliente
   */
  private async generateUniqueCode(name: string, username?: string): Promise<string> {
    // Usar username como prefixo, ou gerar um genérico se não fornecido
    const prefix = username ? username.toUpperCase() : 'SYS'

    // Normalizar nome: remover caracteres especiais, converter para maiúsculo, limitar tamanho
    const normalizedName = name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '_')
      .substring(0, 8) // Reduzido para dar espaço ao prefixo

    // Combinar prefixo com nome normalizado
    let baseCode = `${prefix}_${normalizedName}`

    // Garantir unicidade verificando no banco
    let counter = 1
    let uniqueCode = baseCode

    while (await this.findByCode(uniqueCode)) {
      uniqueCode = `${baseCode}_${counter}`
      counter++

      // Prevenir loop infinito
      if (counter > 1000) {
        uniqueCode = `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
        break
      }
    }

    return uniqueCode
  }

  /**
   * Upload completo de emblema (criação + imagem)
   */
  async uploadBadge(request: {
    code?: string
    name: string
    description?: string
    username?: string
    file: Express.Multer.File
  }, uploadedBy: number): Promise<Badge> {
    try {
      // Criar emblema primeiro
      const createRequest: CreateBadgeRequest = {
        code: request.code,
        name: request.name,
        description: request.description,
        username: request.username
      }

      const badge = await this.create(createRequest, uploadedBy)

      // Fazer upload da imagem
      const imagePath = await this.uploadBadgeImage(badge.id, request.file.path, request.file.originalname)

      // Retornar badge atualizado com imagem
      return await this.findById(badge.id) as Badge
    } catch (error) {
      Logger.error('Erro no upload completo do emblema:', error)
      throw error
    }
  }

  /**
   * Upload de imagem para emblema
   */
  async uploadBadgeImage(id: number, filePath: string, filename: string): Promise<string> {
    try {
      const badge = await this.findById(id)
      if (!badge) {
        throw new Error('Emblema não encontrado')
      }

      // Validar arquivo com BadgeSecurityService
      const validation: BadgeValidationResult = await this.securityService.validateBadgeFile(filePath, filename)

      if (!validation.isValid) {
        throw new Error(`Arquivo inválido: ${validation.errors.join(', ')}`)
      }

      if (!validation.isSafe) {
        throw new Error('Arquivo não passou na verificação de segurança')
      }

      // Gerar nome único para a imagem (sempre em maiúsculo)
      const extension = filename.split('.').pop()
      const imageName = `BADGE_${badge.code}_${Date.now()}.${extension}`.toUpperCase()
      const imagePath = `${this.badgesImagesDir}/${imageName}`

      // Mover arquivo para diretório de imagens
      await this.fileService.copyFile(filePath, imagePath)

      // Remover imagem antiga se existir
      if (badge.image_path && badge.image_path !== imagePath) {
        try {
          await this.fileService.deleteFile(badge.image_path)
        } catch (error) {
          Logger.warn('Erro ao remover imagem antiga:', error)
        }
      }

      // Atualizar caminho da imagem no banco
      await this.db.query('UPDATE badges SET image_path = ?, updated_at = NOW() WHERE id = ?', [imagePath, id])

      Logger.info(`Imagem atualizada para emblema ${badge.name} - Validação: ${validation.warnings.length > 0 ? 'Com avisos' : 'OK'}`)

      return imagePath
    } catch (error) {
      Logger.error('Erro ao fazer upload de imagem do emblema:', error)
      throw error
    }
  }

  /**
   * Atribuir emblema a usuário
   */
  async assignBadgeToUser(request: AssignBadgeRequest, assignedBy: number): Promise<UserBadge> {
    try {
      // Verificar se emblema existe e está ativo
      const badge = await this.findByCode(request.badge_code)
      if (!badge || !badge.is_active) {
        throw new Error('Emblema não encontrado ou inativo')
      }

      // Verificar se usuário já possui este emblema
      const existingBadge = await this.findUserBadge(request.user_id, request.badge_code)
      if (existingBadge) {
        throw new Error('Usuário já possui este emblema')
      }

      const sql = `
        INSERT INTO user_badges (
          user_id, badge_code, badge_name, badge_description, badge_image,
          assigned_by, assigned_at, expires_at, is_permanent
        ) VALUES (?, ?, ?, ?, ?, ?, NOW(), ?, ?)
      `

      const result = await this.db.query(sql, [
        request.user_id,
        badge.code,
        badge.name,
        badge.description || null,
        badge.image_path || null,
        assignedBy,
        request.expires_at || null,
        request.is_permanent ? 1 : 0
      ]) as any

      const userBadgeId = result.insertId

      Logger.info(`Emblema ${badge.name} atribuído ao usuário ${request.user_id}`)

      // Registrar log
      await this.logService.logAdminAction(
        assignedBy,
        'BADGE_ASSIGNED',
        `Emblema ${badge.name} atribuído ao usuário ${request.user_id}`,
        undefined
      )

      return await this.findUserBadgeById(userBadgeId) as UserBadge
    } catch (error) {
      Logger.error('Erro ao atribuir emblema:', error)
      throw error
    }
  }

  /**
   * Remover emblema de usuário
   */
  async removeBadgeFromUser(userId: number, badgeCode: string, removedBy: number): Promise<boolean> {
    try {
      const userBadge = await this.findUserBadge(userId, badgeCode)
      if (!userBadge) {
        return false
      }

      const sql = 'DELETE FROM user_badges WHERE user_id = ? AND badge_code = ?'
      const result = await this.db.query(sql, [userId, badgeCode]) as any

      if (result.affectedRows > 0) {
        Logger.info(`Emblema ${badgeCode} removido do usuário ${userId}`)

        // Registrar log
        await this.logService.logAdminAction(
          removedBy,
          'BADGE_REMOVED',
          `Emblema ${badgeCode} removido do usuário ${userId}`,
          undefined
        )

        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao remover emblema do usuário:', error)
      throw error
    }
  }

  /**
   * Listar emblemas de um usuário
   */
  async findUserBadges(userId: number, includeExpired: boolean = false): Promise<UserBadge[]> {
    try {
      let sql = `
        SELECT id, user_id, badge_code, badge_name, badge_description, badge_image,
               assigned_by, assigned_at, expires_at, is_permanent
        FROM user_badges
        WHERE user_id = ?
      `

      const params: any[] = [userId]

      if (!includeExpired) {
        sql += ' AND (expires_at IS NULL OR expires_at > NOW() OR is_permanent = TRUE)'
      }

      sql += ' ORDER BY assigned_at DESC'

      const rows = await this.db.query(sql, params)

      return rows.map(row => ({
        id: row.id,
        user_id: row.user_id,
        badge_code: row.badge_code,
        badge_name: row.badge_name,
        badge_description: row.badge_description,
        badge_image: row.badge_image,
        assigned_by: row.assigned_by,
        assigned_at: new Date(row.assigned_at),
        expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
        is_permanent: row.is_permanent === 1
      }))
    } catch (error) {
      Logger.error('Erro ao listar emblemas do usuário:', error)
      return []
    }
  }

  /**
   * Buscar emblema específico de usuário
   */
  async findUserBadge(userId: number, badgeCode: string): Promise<UserBadge | null> {
    try {
      const sql = `
        SELECT id, user_id, badge_code, badge_name, badge_description, badge_image,
               assigned_by, assigned_at, expires_at, is_permanent
        FROM user_badges
        WHERE user_id = ? AND badge_code = ?
      `

      const rows = await this.db.query(sql, [userId, badgeCode])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        user_id: row.user_id,
        badge_code: row.badge_code,
        badge_name: row.badge_name,
        badge_description: row.badge_description,
        badge_image: row.badge_image,
        assigned_by: row.assigned_by,
        assigned_at: new Date(row.assigned_at),
        expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
        is_permanent: row.is_permanent === 1
      }
    } catch (error) {
      Logger.error('Erro ao buscar emblema do usuário:', error)
      return null
    }
  }

  /**
   * Buscar emblema de usuário por ID
   */
  async findUserBadgeById(id: number): Promise<UserBadge | null> {
    try {
      const sql = `
        SELECT id, user_id, badge_code, badge_name, badge_description, badge_image,
               assigned_by, assigned_at, expires_at, is_permanent
        FROM user_badges
        WHERE id = ?
      `

      const rows = await this.db.query(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        user_id: row.user_id,
        badge_code: row.badge_code,
        badge_name: row.badge_name,
        badge_description: row.badge_description,
        badge_image: row.badge_image,
        assigned_by: row.assigned_by,
        assigned_at: new Date(row.assigned_at),
        expires_at: row.expires_at ? new Date(row.expires_at) : undefined,
        is_permanent: row.is_permanent === 1
      }
    } catch (error) {
      Logger.error('Erro ao buscar emblema de usuário por ID:', error)
      return null
    }
  }

  /**
   * Limpar emblemas expirados
   */
  async cleanExpiredBadges(): Promise<number> {
    try {
      const sql = 'DELETE FROM user_badges WHERE expires_at IS NOT NULL AND expires_at < NOW() AND is_permanent = FALSE'
      const result = await this.db.query(sql) as any

      const deletedCount = result.affectedRows || 0

      if (deletedCount > 0) {
        Logger.info(`${deletedCount} emblemas expirados removidos`)

        // Registrar log
        await this.logService.logSystemAction(
          'EXPIRED_BADGES_CLEANED',
          `${deletedCount} emblemas expirados removidos`
        )
      }

      return deletedCount
    } catch (error) {
      Logger.error('Erro ao limpar emblemas expirados:', error)
      return 0
    }
  }

  /**
   * Obter estatísticas dos emblemas
   */
  async getBadgeStats(): Promise<{
    total_badges: number
    active_badges: number
    total_assignments: number
    expired_assignments: number
    most_popular_badge?: string
  }> {
    try {
      // Contagens básicas
      const [totalBadgesResult] = await this.db.query('SELECT COUNT(*) as count FROM badges') as any[]
      const [activeBadgesResult] = await this.db.query('SELECT COUNT(*) as count FROM badges WHERE is_active = TRUE') as any[]
      const [totalAssignmentsResult] = await this.db.query('SELECT COUNT(*) as count FROM user_badges') as any[]
      const [expiredAssignmentsResult] = await this.db.query('SELECT COUNT(*) as count FROM user_badges WHERE expires_at IS NOT NULL AND expires_at < NOW() AND is_permanent = FALSE') as any[]

      // Emblema mais popular
      const [popularBadgeResult] = await this.db.query(`
        SELECT badge_code, COUNT(*) as count
        FROM user_badges
        GROUP BY badge_code
        ORDER BY count DESC
        LIMIT 1
      `) as any[]

      return {
        total_badges: totalBadgesResult.count || 0,
        active_badges: activeBadgesResult.count || 0,
        total_assignments: totalAssignmentsResult.count || 0,
        expired_assignments: expiredAssignmentsResult.count || 0,
        most_popular_badge: popularBadgeResult?.badge_code
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas dos emblemas:', error)
      return {
        total_badges: 0,
        active_badges: 0,
        total_assignments: 0,
        expired_assignments: 0
      }
    }
  }

  /**
   * Importar emblemas do emulador
   */
  async importBadgesFromEmulator(serverId: number): Promise<number> {
    try {
      // Aqui seria implementada a lógica para importar emblemas
      // do banco de dados do emulador para o painel
      // Por enquanto, apenas retorna 0

      Logger.info(`Importação de emblemas do servidor ${serverId} concluída`)

      return 0
    } catch (error) {
      Logger.error('Erro ao importar emblemas do emulador:', error)
      return 0
    }
  }
}
