import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogService } from './LogService'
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
          disk_space,
          emulator_ram as ram_memory,
          price,
          CASE WHEN status IS NOT NULL THEN status ELSE CASE WHEN is_active = 1 THEN 'active' ELSE 'inactive' END END as status,
          created_at,
          updated_at
        FROM plans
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
        max_hotels: 999, // Ilimitado para planos de admin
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
          disk_space,
          emulator_ram as ram_memory,
          price,
          CASE WHEN status IS NOT NULL THEN status ELSE CASE WHEN is_active = 1 THEN 'active' ELSE 'inactive' END END as status,
          created_at,
          updated_at
        FROM plans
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
        max_hotels: 999, // Ilimitado para planos de admin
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
   * Criar novo plano de revendedor
   */
  async createPlan(planData: CreateResellerPlanRequest, createdBy: number): Promise<ResellerPlan> {
    // Implementação básica
    throw new Error('Método não implementado')
  }

  /**
   * Atualizar plano de revendedor
   */
  async updatePlan(id: number, updates: UpdateResellerPlanRequest): Promise<ResellerPlan | null> {
    // Implementação básica
    throw new Error('Método não implementado')
  }

  /**
   * Deletar plano de revendedor
   */
  async deletePlan(id: number): Promise<boolean> {
    // Implementação básica
    throw new Error('Método não implementado')
  }

  /**
   * Criar conta de revendedor
   */
  async createAccount(accountData: CreateResellerAccountRequest): Promise<ResellerAccount> {
    // Implementação básica
    throw new Error('Método não implementado')
  }

  /**
   * Buscar conta por ID
   */
  async findAccountById(id: number): Promise<ResellerAccount | null> {
    // Implementação básica
    throw new Error('Método não implementado')
  }

  /**
   * Atualizar conta de revendedor
   */
  async updateAccount(id: number, updates: UpdateResellerAccountRequest): Promise<ResellerAccount | null> {
    // Implementação básica
    throw new Error('Método não implementado')
  }

  /**
   * Deletar conta de revendedor
   */
  async deleteAccount(id: number): Promise<boolean> {
    // Implementação básica
    throw new Error('Método não implementado')
  }
}
