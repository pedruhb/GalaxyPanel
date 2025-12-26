import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogService } from './LogService'
import { EmulatorService } from './EmulatorService'
import { HestiaCPService } from './HestiaCPService'
import {
  ResellerPlan,
  ResellerAccount,
  CreateResellerPlanRequest,
  UpdateResellerPlanRequest,
  CreateResellerAccountRequest,
  UpdateResellerAccountRequest
} from '@/types'
import bcrypt from 'bcrypt'

export class ResellerService {
  private db = Database.getInstance()
  private logService = new LogService()
  private emulatorService = new EmulatorService()
  private hestiaService = new HestiaCPService()

  /**
   * Listar planos disponíveis (usando tabela plans de administradores)
   */
  async getPlans(activeOnly: boolean = false): Promise<ResellerPlan[]> {
    try {
      let sql = `
        SELECT
          id,
          name,
          description,
          max_hotels,
          ram_memory,
          disk_space,
          price,
          CASE WHEN is_active = 1 THEN 'active' ELSE 'inactive' END as status,
          created_at,
          updated_at
        FROM reseller_plans
        WHERE 1=1
      `

      const params: any[] = []

      if (activeOnly) {
        sql += ' AND (status = "active" OR (status IS NULL AND is_active = TRUE))'
      }

      sql += ' ORDER BY name ASC'

      const rows = await this.db.queryPanel(sql, params)

      return rows.map(row => ({
        id: row.id,
        name: row.name,
        disk_space: row.disk_space,
        ram_memory: row.ram_memory || 1024,
        max_hotels: row.max_hotels,
        status: row.status === 1 ? 'active' : 'inactive',
        description: row.description,
        price: row.price,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))
    } catch (error) {
      Logger.error('Erro ao buscar planos:', error)
      return []
    }
  }

  /**
   * Buscar plano por ID
   */
  async findById(id: number): Promise<ResellerPlan | null> {
    try {
      const sql = `
        SELECT
          id,
          name,
          description,
          max_hotels,
          ram_memory,
          disk_space,
          price,
          CASE WHEN is_active = 1 THEN 'active' ELSE 'inactive' END as status,
          created_at,
          updated_at
        FROM reseller_plans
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
        disk_space: row.disk_space,
        ram_memory: row.ram_memory || 1024,
        max_hotels: row.max_hotels,
        status: row.status === 1 ? 'active' : 'inactive',
        description: row.description,
        price: row.price,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar plano:', error)
      return null
    }
  }

  /**
   * Criar novo plano de revendedor (admin)
   */
  async createPlanAdmin(planData: CreateResellerPlanRequest): Promise<ResellerPlan> {
    try {
      console.log('🔧 CREATE PLAN SERVICE - Dados a salvar:', planData)

      const sql = `
        INSERT INTO reseller_plans (name, description, disk_space, ram_memory, max_hotels, price, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, TRUE, NOW(), NOW())
      `

      const values = [
        planData.name,
        planData.description || '',
        planData.disk_space,
        planData.ram_memory || 0,
        planData.max_hotels,
        planData.price
      ]

      console.log('🔧 CREATE PLAN SERVICE - SQL Values:', values)

      const result = await this.db.queryPanel(sql, values) as any

      // Registrar log
      await this.logService.logAdminAction(
        1, // admin
        'RESELLER_PLAN_CREATED',
        `Plano de revendedor criado: ${planData.name}`,
        result.insertId
      )

      // Retornar o plano criado
      return await this.findById(result.insertId) as ResellerPlan
    } catch (error) {
      Logger.error('Erro ao criar plano:', error)
      throw error
    }
  }

  /**
   * Atualizar plano de revendedor (admin)
   */
  async updatePlanAdmin(id: number, updates: UpdateResellerPlanRequest): Promise<ResellerPlan | null> {
    try {
      console.log('🔧 UPDATE PLAN SERVICE - ID:', id, 'Updates:', updates)

      // Verificar se o plano existe
      const existingPlan = await this.db.queryPanel('SELECT * FROM reseller_plans WHERE id = ?', [id])
      if (existingPlan.length === 0) {
        return null
      }

      // Construir query de update dinamicamente
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (updates.name !== undefined) {
        updateFields.push('name = ?')
        updateValues.push(updates.name)
      }
      if (updates.description !== undefined) {
        updateFields.push('description = ?')
        updateValues.push(updates.description)
      }
      if (updates.max_hotels !== undefined) {
        updateFields.push('max_hotels = ?')
        updateValues.push(updates.max_hotels)
      }
      if (updates.ram_memory !== undefined) {
        updateFields.push('ram_memory = ?')
        updateValues.push(updates.ram_memory)
      }
      if (updates.disk_space !== undefined) {
        updateFields.push('disk_space = ?')
        updateValues.push(updates.disk_space)
      }
      if (updates.price !== undefined) {
        updateFields.push('price = ?')
        updateValues.push(updates.price)
      }
      if (updates.status !== undefined) {
        updateFields.push('status = ?')
        updateValues.push(updates.status)
      }

      if (updateFields.length === 0) {
        throw new Error('Nenhum campo para atualizar')
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `UPDATE reseller_plans SET ${updateFields.join(', ')} WHERE id = ?`
      await this.db.queryPanel(sql, updateValues)

      // Registrar log
      await this.logService.logAdminAction(
        1, // admin
        'RESELLER_PLAN_UPDATED',
        `Plano de revendedor atualizado: ID ${id}`,
        id
      )

      return await this.findById(id)
    } catch (error) {
      Logger.error('Erro ao atualizar plano:', error)
      throw error
    }
  }

  /**
   * Deletar plano de revendedor (admin)
   */
  async deletePlanAdmin(id: number): Promise<boolean> {
    try {
      // Verificar se há contas usando este plano
      const accounts = await this.db.queryPanel('SELECT COUNT(*) as count FROM reseller_accounts WHERE plan_id = ?', [id])
      if (accounts[0].count > 0) {
        throw new Error('Não é possível deletar plano que possui contas ativas')
      }

      await this.db.queryPanel('DELETE FROM reseller_plans WHERE id = ?', [id])

      // Registrar log
      await this.logService.logAdminAction(
        1, // admin
        'RESELLER_PLAN_DELETED',
        `Plano de revendedor deletado: ID ${id}`,
        id
      )

      return true
    } catch (error) {
      Logger.error('Erro ao deletar plano:', error)
      throw error
    }
  }

  // ========== MÉTODOS LEGACY PARA COMPATIBILIDADE ==========

  async createPlan(planData: CreateResellerPlanRequest, createdBy?: number): Promise<ResellerPlan> {
    return this.createPlanAdmin(planData)
  }

  async updatePlan(id: number, updates: UpdateResellerPlanRequest): Promise<ResellerPlan | null> {
    return this.updatePlanAdmin(id, updates)
  }

  async deletePlan(id: number): Promise<boolean> {
    return this.deletePlanAdmin(id)
  }

  // ========== MÉTODOS LEGACY PARA COMPATIBILIDADE ==========

  async getPlanById(id: number): Promise<ResellerPlan | null> {
    return this.findById(id)
  }

  async getAllPlans(): Promise<ResellerPlan[]> {
    return this.getPlans()
  }

  async getPlanByName(name: string): Promise<ResellerPlan | null> {
    const plans = await this.getPlans()
    return plans.find(plan => plan.name === name) || null
  }

  // ========== MÉTODOS DE CONTA DE REVENDEDOR ==========

  /**
   * Listar contas de revendedor com paginação
   */
  async getAccounts(page: number = 1, limit: number = 10): Promise<{ accounts: ResellerAccount[], page: number, total: number, pages: number }> {
    try {
      // Calcular offset
      const offset = (page - 1) * limit

      // Buscar total de registros
      const totalResult = await this.db.queryPanel('SELECT COUNT(*) as total FROM reseller_accounts')
      const total = totalResult[0].total

      // Calcular número total de páginas
      const pages = Math.ceil(total / limit)

      // Buscar contas com paginação
      const sql = `
        SELECT
          ra.id,
          ra.username,
          ra.email,
          ra.plan_id,
          ra.used_hotels,
          ra.used_disk_space,
          ra.used_memory,
          ra.is_active,
          ra.created_by,
          ra.last_login,
          ra.created_at,
          ra.updated_at,
          rp.name as plan_name,
          rp.disk_space as plan_disk_space,
          rp.ram_memory as plan_ram_memory,
          rp.max_hotels as plan_max_hotels,
          rp.price as plan_price
        FROM reseller_accounts ra
        LEFT JOIN reseller_plans rp ON ra.plan_id = rp.id
        ORDER BY ra.created_at DESC
        LIMIT ? OFFSET ?
      `

      const rows = await this.db.queryPanel(sql, [limit, offset])

      const accounts: ResellerAccount[] = rows.map(row => ({
        id: row.id,
        username: row.username,
        email: row.email,
        plan_id: row.plan_id,
        used_hotels: row.used_hotels,
        used_disk_space: row.used_disk_space,
        used_memory: row.used_memory || 0,
        is_active: row.is_active,
        created_by: row.created_by,
        last_login: row.last_login ? new Date(row.last_login) : null,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at),
        plan: row.plan_name ? {
          id: row.plan_id,
          name: row.plan_name,
          disk_space: row.plan_disk_space,
          ram_memory: row.plan_ram_memory || 1024,
          max_hotels: row.plan_max_hotels,
          status: 'active',
          price: row.plan_price
        } : undefined
      }))

      return { accounts, page, total, pages }
    } catch (error) {
      Logger.error('Erro ao buscar contas de revendedor:', error)
      throw error
    }
  }

  /**
   * Buscar conta por ID
   */
  async getAccountById(id: number): Promise<ResellerAccount | null> {
    try {
      const sql = `
        SELECT
          ra.id,
          ra.username,
          ra.email,
          ra.plan_id,
          ra.used_hotels,
          ra.used_disk_space,
          ra.used_memory,
          ra.is_active,
          ra.created_by,
          ra.last_login,
          ra.created_at,
          ra.updated_at,
          rp.name as plan_name,
          rp.disk_space as plan_disk_space,
          rp.ram_memory as plan_ram_memory,
          rp.max_hotels as plan_max_hotels,
          rp.price as plan_price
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
        email: row.email,
        plan_id: row.plan_id,
        used_hotels: row.used_hotels,
        used_disk_space: row.used_disk_space,
        used_memory: row.used_memory || 0,
        is_active: row.is_active,
        created_by: row.created_by,
        last_login: row.last_login ? new Date(row.last_login) : null,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at),
        plan: row.plan_name ? {
          id: row.plan_id,
          name: row.plan_name,
          disk_space: row.plan_disk_space,
          ram_memory: row.plan_ram_memory || 1024,
          max_hotels: row.plan_max_hotels,
          status: 'active',
          price: row.plan_price
        } : undefined
      }
    } catch (error) {
      Logger.error('Erro ao buscar conta de revendedor por ID:', error)
      return null
    }
  }

  /**
   * Buscar conta por username
   */
  async getAccountByUsername(username: string): Promise<ResellerAccount | null> {
    try {
      const sql = `
        SELECT
          ra.id,
          ra.username,
          ra.email,
          ra.plan_id,
          ra.used_hotels,
          ra.used_disk_space,
          ra.used_memory,
          ra.is_active,
          ra.created_by,
          ra.last_login,
          ra.created_at,
          ra.updated_at,
          rp.name as plan_name,
          rp.disk_space as plan_disk_space,
          rp.ram_memory as plan_ram_memory,
          rp.max_hotels as plan_max_hotels,
          rp.price as plan_price
        FROM reseller_accounts ra
        LEFT JOIN reseller_plans rp ON ra.plan_id = rp.id
        WHERE ra.username = ?
      `

      const rows = await this.db.queryPanel(sql, [username])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        username: row.username,
        email: row.email,
        plan_id: row.plan_id,
        used_hotels: row.used_hotels,
        used_disk_space: row.used_disk_space,
        used_memory: row.used_memory || 0,
        is_active: row.is_active,
        created_by: row.created_by,
        last_login: row.last_login ? new Date(row.last_login) : null,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at),
        plan: row.plan_name ? {
          id: row.plan_id,
          name: row.plan_name,
          disk_space: row.plan_disk_space,
          ram_memory: row.plan_ram_memory || 1024,
          max_hotels: row.plan_max_hotels,
          status: 'active',
          price: row.plan_price
        } : undefined
      }
    } catch (error) {
      Logger.error('Erro ao buscar conta de revendedor por username:', error)
      return null
    }
  }

  /**
   * Criar nova conta de revendedor
   */
  async createAccount(accountData: CreateResellerAccountRequest): Promise<ResellerAccount> {
    try {
      // Verificar se username já existe
      const existingUsername = await this.db.queryPanel('SELECT id FROM reseller_accounts WHERE username = ?', [accountData.username])
      if (existingUsername.length > 0) {
        throw new Error('Nome de usuário já existe')
      }

      // Verificar se email já existe
      const existingEmail = await this.db.queryPanel('SELECT id FROM reseller_accounts WHERE email = ?', [accountData.email])
      if (existingEmail.length > 0) {
        throw new Error('E-mail já está em uso')
      }

      // Verificar se plano existe
      const plan = await this.findById(accountData.plan_id)
      if (!plan) {
        throw new Error('Plano não encontrado')
      }

      // Hash da senha
      const hashedPassword = await bcrypt.hash(accountData.password, 12)

      const sql = `
        INSERT INTO reseller_accounts (username, email, password, plan_id, used_hotels, used_disk_space, used_memory, is_active, created_by)
        VALUES (?, ?, ?, ?, 0, 0, 0, TRUE, ?)
      `

      const result = await this.db.queryPanel(sql, [
        accountData.username,
        accountData.email,
        hashedPassword,
        accountData.plan_id,
        accountData.created_by || 1
      ]) as any

      // Registrar log
      await this.logService.logAdminAction(
        accountData.created_by || 1,
        'RESELLER_ACCOUNT_CREATED',
        `Conta de revendedor criada: ${accountData.username}`,
        result.insertId
      )

      // Retornar conta criada
      const account = await this.getAccountById(result.insertId)
      if (!account) {
        throw new Error('Falha ao buscar conta recém-criada')
      }

      return account
    } catch (error) {
      Logger.error('Erro ao criar conta de revendedor:', error)
      throw error
    }
  }

  /**
   * Atualizar conta de revendedor
   */
  async updateAccount(id: number, updates: UpdateResellerAccountRequest): Promise<ResellerAccount | null> {
    try {
      // Verificar se conta existe
      const existingAccount = await this.getAccountById(id)
      if (!existingAccount) {
        return null
      }

      // Construir query de update dinamicamente
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (updates.username !== undefined) {
        // Verificar se username já está em uso por outra conta
        const usernameCheck = await this.db.queryPanel('SELECT id FROM reseller_accounts WHERE username = ? AND id != ?', [updates.username, id])
        if (usernameCheck.length > 0) {
          throw new Error('Nome de usuário já está em uso')
        }
        updateFields.push('username = ?')
        updateValues.push(updates.username)
      }

      if (updates.email !== undefined) {
        // Verificar se email já está em uso por outra conta
        const emailCheck = await this.db.queryPanel('SELECT id FROM reseller_accounts WHERE email = ? AND id != ?', [updates.email, id])
        if (emailCheck.length > 0) {
          throw new Error('E-mail já está em uso')
        }
        updateFields.push('email = ?')
        updateValues.push(updates.email)
      }

      if (updates.plan_id !== undefined) {
        // Verificar se plano existe
        const plan = await this.findById(updates.plan_id)
        if (!plan) {
          throw new Error('Plano não encontrado')
        }
        updateFields.push('plan_id = ?')
        updateValues.push(updates.plan_id)
      }

      if (updates.password !== undefined) {
        const hashedPassword = await bcrypt.hash(updates.password, 12)
        updateFields.push('password = ?')
        updateValues.push(hashedPassword)
      }

      if (updates.is_active !== undefined) {
        updateFields.push('is_active = ?')
        updateValues.push(updates.is_active)
      }

      if (updateFields.length === 0) {
        throw new Error('Nenhum campo para atualizar')
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `UPDATE reseller_accounts SET ${updateFields.join(', ')} WHERE id = ?`
      await this.db.queryPanel(sql, updateValues)

      // Se o status foi alterado, atualizar também os hotéis associados
      if (updates.is_active !== undefined) {
        const account = await this.getAccountById(id)
        if (account) {
          Logger.info(`Atualizando status dos hotéis do revendedor ${account.username}: ${updates.is_active ? 'ativando' : 'desativando'}`)

          // Buscar todos os hotéis associados ao revendedor
          const servers = await this.db.queryPanel(
            'SELECT id, hotel_url, hotel_name FROM servers WHERE client_email = ?',
            [account.email]
          ) as any[]

          Logger.info(`Encontrados ${servers.length} hotéis para o revendedor ${account.username}`)

          for (const server of servers) {
            try {
              // Extrair domínio do hotel_url (remover protocolo)
              const domain = server.hotel_url.replace(/^https?:\/\//, '')

              if (updates.is_active) {
                // REATIVANDO: reativar hospedagem e ligar emulador
                Logger.info(`Reativando hotel: ${server.hotel_name} (${domain}) - ID: ${server.id}`)

                try {
                  // Reativar hospedagem no HestiaCP
                  await this.hestiaService.unsuspendAccount(domain)
                  Logger.info(`Hospedagem reativada: ${domain}`)
                } catch (hestiaError) {
                  Logger.error(`Erro ao reativar hospedagem ${domain}:`, hestiaError)
                  // Continua mesmo com erro na hospedagem
                }

                try {
                  // Ligar emulador
                  await this.emulatorService.startEmulatorByServerId(server.id)
                  Logger.info(`Emulador ligado: ${server.hotel_name}`)
                } catch (emulatorError) {
                  Logger.error(`Erro ao ligar emulador ${server.hotel_name}:`, emulatorError)
                  // Continua mesmo com erro no emulador
                }

              } else {
                // DESATIVANDO: fechar emulador e suspender hospedagem
                Logger.info(`Desativando hotel: ${server.hotel_name} (${domain}) - ID: ${server.id}`)

                try {
                  // Fechar emulador
                  await this.emulatorService.stopEmulatorByServerId(server.id)
                  Logger.info(`Emulador parado: ${server.hotel_name}`)
                } catch (emulatorError) {
                  Logger.error(`Erro ao parar emulador ${server.hotel_name}:`, emulatorError)
                  // Continua mesmo com erro no emulador
                }

                try {
                  // Suspender hospedagem no HestiaCP
                  await this.hestiaService.suspendAccount(domain)
                  Logger.info(`Hospedagem suspensa: ${domain}`)
                } catch (hestiaError) {
                  Logger.error(`Erro ao suspender hospedagem ${domain}:`, hestiaError)
                  // Continua mesmo com erro na hospedagem
                }
              }
            } catch (error) {
              Logger.error(`Erro ao processar hotel ${server.hotel_name}:`, error)
              // Continua processando outros hotéis mesmo se um falhar
            }
          }

          // Atualizar status dos hotéis no banco de dados
          await this.db.queryPanel(
            'UPDATE servers SET is_suspended = ? WHERE client_email = ?',
            [!updates.is_active, account.email] // is_suspended = true quando is_active = false
          )

          // Registrar log específico para hotéis
          await this.logService.logAdminAction(
            1, // admin
            updates.is_active ? 'RESELLER_SERVERS_ACTIVATED' : 'RESELLER_SERVERS_SUSPENDED',
            `Hotéis do revendedor ${account.username} foram ${updates.is_active ? 'reativados' : 'desativados'} (emuladores e hospedagem)`,
            id
          )
        }
      }

      // Registrar log da atualização da conta
      await this.logService.logAdminAction(
        1, // admin
        'RESELLER_ACCOUNT_UPDATED',
        `Conta de revendedor atualizada: ID ${id}`,
        id
      )

      return await this.getAccountById(id)
    } catch (error) {
      Logger.error('Erro ao atualizar conta de revendedor:', error)
      throw error
    }
  }

  /**
   * Deletar conta de revendedor
   */
  async deleteAccount(id: number): Promise<boolean> {
    try {
      // Verificar se conta existe
      const account = await this.getAccountById(id)
      if (!account) {
        return false
      }

      // Verificar se há servidores associados
      const servers = await this.db.queryPanel('SELECT COUNT(*) as count FROM servers WHERE client_email = (SELECT email FROM reseller_accounts WHERE id = ?)', [id])
      if (servers[0].count > 0) {
        throw new Error('Não é possível deletar conta que possui servidores ativos')
      }

      await this.db.queryPanel('DELETE FROM reseller_accounts WHERE id = ?', [id])

      // Registrar log
      await this.logService.logAdminAction(
        1, // admin
        'RESELLER_ACCOUNT_DELETED',
        `Conta de revendedor deletada: ${account.username}`,
        id
      )

      return true
    } catch (error) {
      Logger.error('Erro ao deletar conta de revendedor:', error)
      throw error
    }
  }

  /**
   * Verificar limites de uso do revendedor
   */
  async checkLimits(accountId: number, resource: string, amount: number = 1): Promise<{ can_create_hotel: boolean, remaining_hotels: number, remaining_disk_space: number, remaining_memory: number }> {
    try {
      // Buscar conta e plano
      const account = await this.getAccountById(accountId)
      if (!account || !account.plan) {
        return {
          can_create_hotel: false,
          remaining_hotels: 0,
          remaining_disk_space: 0,
          remaining_memory: 0
        }
      }

      const remaining_hotels = account.plan.max_hotels - account.used_hotels
      const remaining_disk_space = account.plan.disk_space - account.used_disk_space
      const remaining_memory = account.plan.ram_memory - account.used_memory

      let can_create_hotel = true

      switch (resource) {
        case 'hotel':
          can_create_hotel = remaining_hotels >= amount
          break
        case 'disk_space':
          can_create_hotel = remaining_disk_space >= amount
          break
        case 'memory':
          can_create_hotel = remaining_memory >= amount
          break
        default:
          can_create_hotel = remaining_hotels > 0 && remaining_disk_space > 0 && remaining_memory > 0
      }

      return {
        can_create_hotel,
        remaining_hotels: Math.max(0, remaining_hotels),
        remaining_disk_space: Math.max(0, remaining_disk_space),
        remaining_memory: Math.max(0, remaining_memory)
      }
    } catch (error) {
      Logger.error('Erro ao verificar limites:', error)
      return {
        can_create_hotel: false,
        remaining_hotels: 0,
        remaining_disk_space: 0,
        remaining_memory: 0
      }
    }
  }

  /**
   * Atualizar uso de recursos
   */
  async updateUsage(accountId: number, resource: string, amount: number, operation: string = 'add'): Promise<void> {
    try {
      let sql: string
      let updateValue: number

      if (operation === 'add') {
        updateValue = amount
      } else if (operation === 'subtract') {
        updateValue = -amount
      } else {
        throw new Error('Operação inválida. Use "add" ou "subtract"')
      }

      switch (resource) {
        case 'hotels':
          sql = 'UPDATE reseller_accounts SET used_hotels = GREATEST(0, used_hotels + ?), updated_at = NOW() WHERE id = ?'
          break
        case 'disk_space':
          sql = 'UPDATE reseller_accounts SET used_disk_space = GREATEST(0, used_disk_space + ?), updated_at = NOW() WHERE id = ?'
          break
        case 'memory':
          sql = 'UPDATE reseller_accounts SET used_memory = GREATEST(0, used_memory + ?), updated_at = NOW() WHERE id = ?'
          break
        default:
          throw new Error('Recurso inválido')
      }

      await this.db.queryPanel(sql, [updateValue, accountId])
    } catch (error) {
      Logger.error('Erro ao atualizar uso de recursos:', error)
      throw error
    }
  }

  /**
   * Obter estatísticas do revendedor
   */
  async getResellerStats(accountId: number): Promise<any> {
    try {
      // Buscar conta
      const account = await this.getAccountById(accountId)
      if (!account || !account.plan) {
        return {}
      }

      // Contar servidores ativos e suspensos
      const [activeResult, suspendedResult] = await Promise.all([
        this.db.queryPanel('SELECT COUNT(*) as count FROM servers WHERE client_email = ? AND is_suspended = FALSE', [account.email]),
        this.db.queryPanel('SELECT COUNT(*) as count FROM servers WHERE client_email = ? AND is_suspended = TRUE', [account.email])
      ])

      // Calcular uso percentual
      const hotelUsagePercent = account.plan.max_hotels > 0 ? Math.round((account.used_hotels / account.plan.max_hotels) * 100) : 0
      const diskUsagePercent = account.plan.disk_space > 0 ? Math.round((account.used_disk_space / account.plan.disk_space) * 100) : 0
      const memoryUsagePercent = account.plan.ram_memory > 0 ? Math.round((account.used_memory / account.plan.ram_memory) * 100) : 0

      return {
        account: {
          id: account.id,
          username: account.username,
          email: account.email,
          is_active: account.is_active,
          created_at: account.created_at
        },
        plan: {
          name: account.plan.name,
          max_hotels: account.plan.max_hotels,
          disk_space: account.plan.disk_space,
          ram_memory: account.plan.ram_memory,
          price: account.plan.price
        },
        usage: {
          hotels: {
            used: account.used_hotels,
            total: account.plan.max_hotels,
            percentage: hotelUsagePercent,
            remaining: Math.max(0, account.plan.max_hotels - account.used_hotels)
          },
          disk_space: {
            used: account.used_disk_space,
            total: account.plan.disk_space,
            percentage: diskUsagePercent,
            remaining: Math.max(0, account.plan.disk_space - account.used_disk_space)
          },
          memory: {
            used: account.used_memory,
            total: account.plan.ram_memory,
            percentage: memoryUsagePercent,
            remaining: Math.max(0, account.plan.ram_memory - account.used_memory)
          }
        },
        servers: {
          active: activeResult[0].count,
          suspended: suspendedResult[0].count
        }
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas do revendedor:', error)
      return {}
    }
  }

  /**
   * Autenticar revendedor
   */
  async authenticateReseller(username: string, password: string): Promise<ResellerAccount | null> {
    try {
      const sql = 'SELECT id, password FROM reseller_accounts WHERE username = ? AND is_active = TRUE'
      const rows = await this.db.queryPanel(sql, [username])

      if (rows.length === 0) {
        return null
      }

      const account = rows[0]

      // Verificar senha
      const passwordMatch = await bcrypt.compare(password, account.password)
      if (!passwordMatch) {
        return null
      }

      // Atualizar último login
      await this.db.queryPanel('UPDATE reseller_accounts SET last_login = NOW() WHERE id = ?', [account.id])

      // Retornar conta completa
      return await this.getAccountById(account.id)
    } catch (error) {
      Logger.error('Erro ao autenticar revendedor:', error)
      return null
    }
  }

  /**
   * Listar revendedores ativos
   */
  async getActiveResellers(): Promise<ResellerAccount[]> {
    try {
      const result = await this.getAccounts(1000, 0) // Buscar até 1000 registros
      return result.accounts.filter(account => account.is_active)
    } catch (error) {
      Logger.error('Erro ao buscar revendedores ativos:', error)
      return []
    }
  }

  /**
   * Suspender conta de revendedor
   */
  async suspendAccount(accountId: number): Promise<boolean> {
    try {
      const sql = 'UPDATE reseller_accounts SET is_active = FALSE, updated_at = NOW() WHERE id = ?'
      await this.db.queryPanel(sql, [accountId])

      // Registrar log
      await this.logService.logAdminAction(
        1, // admin
        'RESELLER_ACCOUNT_SUSPENDED',
        `Conta de revendedor suspensa: ID ${accountId}`,
        accountId
      )

      return true
    } catch (error) {
      Logger.error('Erro ao suspender conta de revendedor:', error)
      return false
    }
  }

  /**
   * Reativar conta de revendedor
   */
  async unsuspendAccount(accountId: number): Promise<boolean> {
    try {
      const sql = 'UPDATE reseller_accounts SET is_active = TRUE, updated_at = NOW() WHERE id = ?'
      await this.db.queryPanel(sql, [accountId])

      // Registrar log
      await this.logService.logAdminAction(
        1, // admin
        'RESELLER_ACCOUNT_UNSUSPENDED',
        `Conta de revendedor reativada: ID ${accountId}`,
        accountId
      )

      return true
    } catch (error) {
      Logger.error('Erro ao reativar conta de revendedor:', error)
      return false
    }
  }

  /**
   * Terminar conta de revendedor (deletar permanentemente)
   */
  async terminateAccount(accountId: number): Promise<boolean> {
    return await this.deleteAccount(accountId)
  }

  /**
   * Alterar plano do revendedor
   */
  async changePlan(accountId: number, planId: number): Promise<boolean> {
    try {
      // Verificar se plano existe
      const plan = await this.findById(planId)
      if (!plan) {
        throw new Error('Plano não encontrado')
      }

      const sql = 'UPDATE reseller_accounts SET plan_id = ?, updated_at = NOW() WHERE id = ?'
      await this.db.queryPanel(sql, [planId, accountId])

      // Registrar log
      await this.logService.logAdminAction(
        1, // admin
        'RESELLER_PLAN_CHANGED',
        `Plano do revendedor alterado: Conta ${accountId}, Plano ${planId}`,
        accountId
      )

      return true
    } catch (error) {
      Logger.error('Erro ao alterar plano do revendedor:', error)
      return false
    }
  }
}
