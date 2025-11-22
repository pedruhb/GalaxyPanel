import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogService } from './LogService'

export interface VIPPlan {
  id: number
  name: string
  description?: string
  price: number
  duration_days: number
  benefits: string[]
  is_active: boolean
  created_at: Date
  updated_at: Date
}

export interface VIPUser {
  id: number
  user_id: number
  plan_id: number
  start_date: Date
  end_date: Date
  is_active: boolean
  auto_renew: boolean
  payment_method?: string
  transaction_id?: string
  created_at: Date
  updated_at: Date
  plan?: VIPPlan
  user_username?: string
}

export interface VIPBenefit {
  id: number
  name: string
  description?: string
  type: 'badge' | 'command' | 'room' | 'catalog' | 'credits' | 'custom'
  value: string
  is_active: boolean
  created_at: Date
}

export interface CreateVIPPlanRequest {
  name: string
  description?: string
  price: number
  duration_days: number
  benefits: string[]
}

export interface UpdateVIPPlanRequest {
  name?: string
  description?: string
  price?: number
  duration_days?: number
  benefits?: string[]
  is_active?: boolean
}

export interface CreateVIPUserRequest {
  user_id: number
  plan_id: number
  payment_method?: string
  transaction_id?: string
  auto_renew?: boolean
}

export class VIPService {
  private db = Database.getInstance()
  private logService = new LogService()

  /**
   * Listar planos VIP
   */
  async findAllPlans(): Promise<VIPPlan[]> {
    try {
      const sql = `
        SELECT id, name, description, price, duration_days, benefits, is_active, created_at, updated_at
        FROM vip_plans
        ORDER BY created_at DESC
      `

      const rows = await this.db.query(sql)

      return rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        price: parseFloat(row.price),
        duration_days: row.duration_days,
        benefits: JSON.parse(row.benefits || '[]'),
        is_active: row.is_active === 1,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))
    } catch (error) {
      Logger.error('Erro ao listar planos VIP:', error)
      return []
    }
  }

  /**
   * Buscar plano VIP por ID
   */
  async findPlanById(id: number): Promise<VIPPlan | null> {
    try {
      const sql = `
        SELECT id, name, description, price, duration_days, benefits, is_active, created_at, updated_at
        FROM vip_plans
        WHERE id = ?
      `

      const rows = await this.db.query(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        price: parseFloat(row.price),
        duration_days: row.duration_days,
        benefits: JSON.parse(row.benefits || '[]'),
        is_active: row.is_active === 1,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar plano VIP:', error)
      return null
    }
  }

  /**
   * Criar plano VIP
   */
  async createPlan(request: CreateVIPPlanRequest): Promise<VIPPlan> {
    try {
      // Verificar se já existe
      const existing = await this.findPlanByName(request.name)
      if (existing) {
        throw new Error('Plano VIP com este nome já existe')
      }

      // Validar dados
      if (request.price < 0) {
        throw new Error('Preço não pode ser negativo')
      }

      if (request.duration_days <= 0) {
        throw new Error('Duração deve ser maior que zero')
      }

      const sql = `
        INSERT INTO vip_plans (name, description, price, duration_days, benefits, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, TRUE, NOW(), NOW())
      `

      const result = await this.db.query(sql, [
        request.name,
        request.description || null,
        request.price,
        request.duration_days,
        JSON.stringify(request.benefits || [])
      ]) as any

      const planId = result.insertId

      Logger.info(`Plano VIP criado: ${request.name} (ID: ${planId})`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'VIP_PLAN_CREATED',
        `Plano VIP ${request.name} criado`,
        undefined
      )

      return await this.findPlanById(planId) as VIPPlan
    } catch (error) {
      Logger.error('Erro ao criar plano VIP:', error)
      throw error
    }
  }

  /**
   * Atualizar plano VIP
   */
  async updatePlan(id: number, request: UpdateVIPPlanRequest): Promise<VIPPlan | null> {
    try {
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (request.name !== undefined) {
        updateFields.push('name = ?')
        updateValues.push(request.name)
      }
      if (request.description !== undefined) {
        updateFields.push('description = ?')
        updateValues.push(request.description)
      }
      if (request.price !== undefined) {
        if (request.price < 0) {
          throw new Error('Preço não pode ser negativo')
        }
        updateFields.push('price = ?')
        updateValues.push(request.price)
      }
      if (request.duration_days !== undefined) {
        if (request.duration_days <= 0) {
          throw new Error('Duração deve ser maior que zero')
        }
        updateFields.push('duration_days = ?')
        updateValues.push(request.duration_days)
      }
      if (request.benefits !== undefined) {
        updateFields.push('benefits = ?')
        updateValues.push(JSON.stringify(request.benefits))
      }
      if (request.is_active !== undefined) {
        updateFields.push('is_active = ?')
        updateValues.push(request.is_active ? 1 : 0)
      }

      if (updateFields.length === 0) {
        return await this.findPlanById(id)
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `UPDATE vip_plans SET ${updateFields.join(', ')} WHERE id = ?`

      await this.db.query(sql, updateValues)

      const plan = await this.findPlanById(id)

      if (plan) {
        // Registrar log
        await this.logService.logAdminAction(
          0,
          'VIP_PLAN_UPDATED',
          `Plano VIP ${plan.name} atualizado`,
          undefined
        )
      }

      return plan
    } catch (error) {
      Logger.error('Erro ao atualizar plano VIP:', error)
      throw error
    }
  }

  /**
   * Deletar plano VIP
   */
  async deletePlan(id: number): Promise<boolean> {
    try {
      const plan = await this.findPlanById(id)
      if (!plan) {
        return false
      }

      // Verificar se há usuários ativos neste plano
      const activeUsers = await this.countActiveUsersByPlan(id)
      if (activeUsers > 0) {
        throw new Error('Não é possível deletar plano com usuários ativos')
      }

      const sql = 'DELETE FROM vip_plans WHERE id = ?'
      const result = await this.db.query(sql, [id]) as any

      if (result.affectedRows > 0) {
        Logger.info(`Plano VIP removido: ${plan.name} (ID: ${id})`)

        // Registrar log
        await this.logService.logAdminAction(
          0,
          'VIP_PLAN_DELETED',
          `Plano VIP ${plan.name} removido`,
          undefined
        )

        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao deletar plano VIP:', error)
      throw error
    }
  }

  /**
   * Buscar plano por nome
   */
  private async findPlanByName(name: string): Promise<VIPPlan | null> {
    try {
      const sql = 'SELECT id FROM vip_plans WHERE name = ?'
      const rows = await this.db.query(sql, [name])

      if (rows.length === 0) {
        return null
      }

      return await this.findPlanById(rows[0].id)
    } catch (error) {
      Logger.error('Erro ao buscar plano por nome:', error)
      return null
    }
  }

  /**
   * Contar usuários ativos por plano
   */
  private async countActiveUsersByPlan(planId: number): Promise<number> {
    try {
      const sql = 'SELECT COUNT(*) as count FROM vip_users WHERE plan_id = ? AND is_active = TRUE AND end_date > NOW()'
      const rows = await this.db.query(sql, [planId]) as any[]

      return rows[0].count || 0
    } catch (error) {
      Logger.error('Erro ao contar usuários ativos:', error)
      return 0
    }
  }

  /**
   * Listar usuários VIP
   */
  async findAllUsers(includeExpired: boolean = false): Promise<VIPUser[]> {
    try {
      let sql = `
        SELECT
          vu.id, vu.user_id, vu.plan_id, vu.start_date, vu.end_date, vu.is_active,
          vu.auto_renew, vu.payment_method, vu.transaction_id, vu.created_at, vu.updated_at,
          vp.name as plan_name, vp.price, vp.duration_days, vp.benefits,
          u.username as user_username
        FROM vip_users vu
        LEFT JOIN vip_plans vp ON vu.plan_id = vp.id
        LEFT JOIN users u ON vu.user_id = u.id
      `

      if (!includeExpired) {
        sql += ' WHERE vu.end_date > NOW() AND vu.is_active = TRUE'
      }

      sql += ' ORDER BY vu.created_at DESC'

      const rows = await this.db.query(sql)

      return rows.map(row => ({
        id: row.id,
        user_id: row.user_id,
        plan_id: row.plan_id,
        start_date: new Date(row.start_date),
        end_date: new Date(row.end_date),
        is_active: row.is_active === 1,
        auto_renew: row.auto_renew === 1,
        payment_method: row.payment_method,
        transaction_id: row.transaction_id,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at),
        plan: row.plan_name ? {
          id: row.plan_id,
          name: row.plan_name,
          price: parseFloat(row.price),
          duration_days: row.duration_days,
          benefits: JSON.parse(row.benefits || '[]'),
          is_active: true,
          created_at: new Date(),
          updated_at: new Date()
        } : undefined,
        user_username: row.user_username
      }))
    } catch (error) {
      Logger.error('Erro ao listar usuários VIP:', error)
      return []
    }
  }

  /**
   * Buscar usuário VIP por ID
   */
  async findUserById(id: number): Promise<VIPUser | null> {
    try {
      const sql = `
        SELECT
          vu.id, vu.user_id, vu.plan_id, vu.start_date, vu.end_date, vu.is_active,
          vu.auto_renew, vu.payment_method, vu.transaction_id, vu.created_at, vu.updated_at,
          vp.name as plan_name, vp.price, vp.duration_days, vp.benefits,
          u.username as user_username
        FROM vip_users vu
        LEFT JOIN vip_plans vp ON vu.plan_id = vp.id
        LEFT JOIN users u ON vu.user_id = u.id
        WHERE vu.id = ?
      `

      const rows = await this.db.query(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        user_id: row.user_id,
        plan_id: row.plan_id,
        start_date: new Date(row.start_date),
        end_date: new Date(row.end_date),
        is_active: row.is_active === 1,
        auto_renew: row.auto_renew === 1,
        payment_method: row.payment_method,
        transaction_id: row.transaction_id,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at),
        plan: row.plan_name ? {
          id: row.plan_id,
          name: row.plan_name,
          price: parseFloat(row.price),
          duration_days: row.duration_days,
          benefits: JSON.parse(row.benefits || '[]'),
          is_active: true,
          created_at: new Date(),
          updated_at: new Date()
        } : undefined,
        user_username: row.user_username
      }
    } catch (error) {
      Logger.error('Erro ao buscar usuário VIP:', error)
      return null
    }
  }

  /**
   * Verificar se usuário é VIP ativo
   */
  async isUserVIP(userId: number): Promise<boolean> {
    try {
      const sql = `
        SELECT COUNT(*) as count
        FROM vip_users
        WHERE user_id = ? AND is_active = TRUE AND end_date > NOW()
      `

      const rows = await this.db.query(sql, [userId]) as any[]
      return rows[0].count > 0
    } catch (error) {
      Logger.error('Erro ao verificar se usuário é VIP:', error)
      return false
    }
  }

  /**
   * Obter benefícios do usuário VIP
   */
  async getUserBenefits(userId: number): Promise<string[]> {
    try {
      const sql = `
        SELECT vp.benefits
        FROM vip_users vu
        LEFT JOIN vip_plans vp ON vu.plan_id = vp.id
        WHERE vu.user_id = ? AND vu.is_active = TRUE AND vu.end_date > NOW()
        ORDER BY vu.end_date DESC
        LIMIT 1
      `

      const rows = await this.db.query(sql, [userId])

      if (rows.length === 0) {
        return []
      }

      return JSON.parse(rows[0].benefits || '[]')
    } catch (error) {
      Logger.error('Erro ao obter benefícios do usuário VIP:', error)
      return []
    }
  }

  /**
   * Adicionar usuário VIP
   */
  async addVIPUser(request: CreateVIPUserRequest): Promise<VIPUser> {
    try {
      // Verificar se plano existe
      const plan = await this.findPlanById(request.plan_id)
      if (!plan) {
        throw new Error('Plano VIP não encontrado')
      }

      // Verificar se usuário já é VIP
      const isAlreadyVIP = await this.isUserVIP(request.user_id)
      if (isAlreadyVIP) {
        throw new Error('Usuário já possui assinatura VIP ativa')
      }

      const startDate = new Date()
      const endDate = new Date()
      endDate.setDate(endDate.getDate() + plan.duration_days)

      const sql = `
        INSERT INTO vip_users (
          user_id, plan_id, start_date, end_date, is_active, auto_renew,
          payment_method, transaction_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, TRUE, ?, ?, ?, NOW(), NOW())
      `

      const result = await this.db.query(sql, [
        request.user_id,
        request.plan_id,
        startDate,
        endDate,
        request.auto_renew ? 1 : 0,
        request.payment_method || null,
        request.transaction_id || null
      ]) as any

      const vipUserId = result.insertId

      Logger.info(`Usuário VIP adicionado: User ${request.user_id}, Plan ${request.plan_id}`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'VIP_USER_ADDED',
        `Usuário ${request.user_id} adicionado ao plano VIP ${plan.name}`,
        undefined
      )

      return await this.findUserById(vipUserId) as VIPUser
    } catch (error) {
      Logger.error('Erro ao adicionar usuário VIP:', error)
      throw error
    }
  }

  /**
   * Remover usuário VIP
   */
  async removeVIPUser(id: number): Promise<boolean> {
    try {
      const vipUser = await this.findUserById(id)
      if (!vipUser) {
        return false
      }

      const sql = 'UPDATE vip_users SET is_active = FALSE, updated_at = NOW() WHERE id = ?'
      const result = await this.db.query(sql, [id]) as any

      if (result.affectedRows > 0) {
        Logger.info(`Usuário VIP removido: ID ${id}`)

        // Registrar log
        await this.logService.logAdminAction(
          0,
          'VIP_USER_REMOVED',
          `Usuário VIP removido (ID: ${id})`,
          undefined
        )

        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao remover usuário VIP:', error)
      throw error
    }
  }

  /**
   * Renovar assinatura VIP
   */
  async renewVIPUser(id: number): Promise<VIPUser | null> {
    try {
      const vipUser = await this.findUserById(id)
      if (!vipUser) {
        return null
      }

      const plan = await this.findPlanById(vipUser.plan_id)
      if (!plan) {
        throw new Error('Plano VIP não encontrado')
      }

      const newEndDate = new Date(vipUser.end_date)
      newEndDate.setDate(newEndDate.getDate() + plan.duration_days)

      const sql = 'UPDATE vip_users SET end_date = ?, updated_at = NOW() WHERE id = ?'
      await this.db.query(sql, [newEndDate, id])

      Logger.info(`Assinatura VIP renovada: ID ${id}`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'VIP_USER_RENEWED',
        `Assinatura VIP renovada (ID: ${id})`,
        undefined
      )

      return await this.findUserById(id)
    } catch (error) {
      Logger.error('Erro ao renovar assinatura VIP:', error)
      throw error
    }
  }

  /**
   * Processar renovações automáticas
   */
  async processAutoRenewals(): Promise<number> {
    try {
      // Buscar usuários com renovação automática que expiram em até 3 dias
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() + 3)

      const sql = `
        SELECT vu.id, vu.user_id, vu.plan_id, vp.price, vp.duration_days
        FROM vip_users vu
        LEFT JOIN vip_plans vp ON vu.plan_id = vp.id
        WHERE vu.is_active = TRUE AND vu.auto_renew = TRUE AND vu.end_date <= ?
      `

      const expiringUsers = await this.db.query(sql, [cutoffDate])

      let renewedCount = 0

      for (const user of expiringUsers) {
        try {
          // Aqui seria integrada com sistema de pagamento
          // Por enquanto, apenas renovamos automaticamente

          const newEndDate = new Date(user.end_date)
          newEndDate.setDate(newEndDate.getDate() + user.duration_days)

          await this.db.query(
            'UPDATE vip_users SET end_date = ?, updated_at = NOW() WHERE id = ?',
            [newEndDate, user.id]
          )

          renewedCount++

          Logger.info(`Assinatura VIP renovada automaticamente: User ${user.user_id}`)
        } catch (error) {
          Logger.error(`Erro ao renovar assinatura automaticamente para usuário ${user.user_id}:`, error)
        }
      }

      if (renewedCount > 0) {
        // Registrar log
        await this.logService.logSystemAction(
          'VIP_AUTO_RENEWAL',
          `${renewedCount} assinaturas VIP renovadas automaticamente`
        )
      }

      return renewedCount
    } catch (error) {
      Logger.error('Erro ao processar renovações automáticas:', error)
      return 0
    }
  }

  /**
   * Listar benefícios VIP
   */
  async findAllBenefits(): Promise<VIPBenefit[]> {
    try {
      const sql = `
        SELECT id, name, description, type, value, is_active, created_at
        FROM vip_benefits
        ORDER BY name ASC
      `

      const rows = await this.db.query(sql)

      return rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        type: row.type,
        value: row.value,
        is_active: row.is_active === 1,
        created_at: new Date(row.created_at)
      }))
    } catch (error) {
      Logger.error('Erro ao listar benefícios VIP:', error)
      return []
    }
  }

  /**
   * Obter estatísticas do sistema VIP
   */
  async getVIPStats(): Promise<{
    total_plans: number
    active_plans: number
    total_users: number
    active_users: number
    expiring_soon: number
    revenue_this_month: number
    popular_plan?: string
  }> {
    try {
      // Contagens básicas
      const [totalPlansResult] = await this.db.query('SELECT COUNT(*) as count FROM vip_plans') as any[]
      const [activePlansResult] = await this.db.query('SELECT COUNT(*) as count FROM vip_plans WHERE is_active = TRUE') as any[]
      const [totalUsersResult] = await this.db.query('SELECT COUNT(*) as count FROM vip_users') as any[]
      const [activeUsersResult] = await this.db.query('SELECT COUNT(*) as count FROM vip_users WHERE is_active = TRUE AND end_date > NOW()') as any[]

      // Usuários expirando em breve (7 dias)
      const sevenDaysFromNow = new Date()
      sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7)

      const [expiringSoonResult] = await this.db.query(
        'SELECT COUNT(*) as count FROM vip_users WHERE is_active = TRUE AND end_date BETWEEN NOW() AND ?',
        [sevenDaysFromNow]
      ) as any[]

      // Receita do mês
      const startOfMonth = new Date()
      startOfMonth.setDate(1)
      startOfMonth.setHours(0, 0, 0, 0)

      const [revenueResult] = await this.db.query(`
        SELECT SUM(vp.price) as revenue
        FROM vip_users vu
        LEFT JOIN vip_plans vp ON vu.plan_id = vp.id
        WHERE vu.created_at >= ?
      `, [startOfMonth]) as any[]

      // Plano mais popular
      const [popularPlanResult] = await this.db.query(`
        SELECT vp.name, COUNT(*) as count
        FROM vip_users vu
        LEFT JOIN vip_plans vp ON vu.plan_id = vp.id
        GROUP BY vp.id, vp.name
        ORDER BY count DESC
        LIMIT 1
      `) as any[]

      return {
        total_plans: totalPlansResult.count || 0,
        active_plans: activePlansResult.count || 0,
        total_users: totalUsersResult.count || 0,
        active_users: activeUsersResult.count || 0,
        expiring_soon: expiringSoonResult.count || 0,
        revenue_this_month: parseFloat(revenueResult.revenue || 0),
        popular_plan: popularPlanResult?.name
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas VIP:', error)
      return {
        total_plans: 0,
        active_plans: 0,
        total_users: 0,
        active_users: 0,
        expiring_soon: 0,
        revenue_this_month: 0
      }
    }
  }
}
