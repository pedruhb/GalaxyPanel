import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogService } from './LogService'
import { FileService } from './FileService'

export interface Badge {
  id: number
  code: string
  name: string
  description?: string
  image?: string
  is_active: boolean
  created_by: number
  created_at: Date
  updated_at: Date
}

export interface UserBadge {
  id: number
  user_id: number
  badge_code: string
  badge_name: string
  badge_description?: string
  badge_image?: string
  assigned_by: number
  assigned_at: Date
  expires_at?: Date
  is_permanent: boolean
}

export interface CreateBadgeRequest {
  code: string
  name: string
  description?: string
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
  private fileService = new FileService()

  private badgesImagesDir = process.env.BADGES_IMAGES_DIR || './uploads/badges'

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
        SELECT id, code, name, description, image, is_active, created_by, created_at, updated_at
        FROM badges
        WHERE 1=1
      `

      const params: any[] = []

      if (activeOnly) {
        sql += ' AND is_active = TRUE'
      }

      sql += ' ORDER BY name ASC'

      const rows = await this.db.query(sql, params)

      return rows.map(row => ({
        id: row.id,
        code: row.code,
        name: row.name,
        description: row.description,
        image: row.image,
        is_active: row.is_active === 1,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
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
        SELECT id, code, name, description, image, is_active, created_by, created_at, updated_at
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
        code: row.code,
        name: row.name,
        description: row.description,
        image: row.image,
        is_active: row.is_active === 1,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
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
        SELECT id, code, name, description, image, is_active, created_by, created_at, updated_at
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
        code: row.code,
        name: row.name,
        description: row.description,
        image: row.image,
        is_active: row.is_active === 1,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar emblema por código:', error)
      return null
    }
  }

  /**
   * Criar emblema
   */
  async create(request: CreateBadgeRequest, createdBy: number): Promise<Badge> {
    try {
      // Verificar se código já existe
      const existing = await this.findByCode(request.code)
      if (existing) {
        throw new Error('Emblema com este código já existe')
      }

      // Validar código (apenas letras, números e underscore)
      if (!/^[A-Za-z0-9_]+$/.test(request.code)) {
        throw new Error('Código do emblema deve conter apenas letras, números e underscore')
      }

      const sql = `
        INSERT INTO badges (code, name, description, is_active, created_by, created_at, updated_at)
        VALUES (?, ?, ?, TRUE, ?, NOW(), NOW())
      `

      const result = await this.db.query(sql, [
        request.code,
        request.name,
        request.description || null,
        createdBy
      ]) as any

      const badgeId = result.insertId

      Logger.info(`Emblema criado: ${request.name} (${request.code}) (ID: ${badgeId})`)

      // Registrar log
      await this.logService.logAdminAction(
        createdBy,
        'BADGE_CREATED',
        `Emblema ${request.name} (${request.code}) criado`,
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
      if (badge.image) {
        try {
          await this.fileService.deleteFile(badge.image)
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
   * Upload de imagem para emblema
   */
  async uploadBadgeImage(id: number, filePath: string, filename: string): Promise<string> {
    try {
      const badge = await this.findById(id)
      if (!badge) {
        throw new Error('Emblema não encontrado')
      }

      // Gerar nome único para a imagem
      const extension = filename.split('.').pop()
      const imageName = `badge_${badge.code}_${Date.now()}.${extension}`
      const imagePath = `${this.badgesImagesDir}/${imageName}`

      // Mover arquivo para diretório de imagens
      await this.fileService.copyFile(filePath, imagePath)

      // Remover imagem antiga se existir
      if (badge.image && badge.image !== imagePath) {
        try {
          await this.fileService.deleteFile(badge.image)
        } catch (error) {
          Logger.warn('Erro ao remover imagem antiga:', error)
        }
      }

      // Atualizar caminho da imagem no banco
      await this.db.query('UPDATE badges SET image = ?, updated_at = NOW() WHERE id = ?', [imagePath, id])

      Logger.info(`Imagem atualizada para emblema ${badge.name}`)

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
        badge.image || null,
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
