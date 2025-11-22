import api, { ApiResponse } from './api'

// Tipos baseados no backend
export interface ResellerPlan {
  id: number
  name: string
  description?: string
  max_hotels: number
  max_disk_space: number
  price: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ResellerAccount {
  id: number
  username: string
  email: string
  plan_id: number
  plan: ResellerPlan
  used_hotels: number
  used_disk_space: number
  is_active: boolean
  created_by: number
  created_at: string
  updated_at: string
}

export interface CreateResellerPlanRequest {
  name: string
  description?: string
  max_hotels: number
  max_disk_space: number
  price: number
}

export interface UpdateResellerPlanRequest {
  name?: string
  description?: string
  max_hotels?: number
  max_disk_space?: number
  price?: number
  is_active?: boolean
}

export interface CreateResellerAccountRequest {
  username: string
  email: string
  password: string
  plan_id: number
}

export interface UpdateResellerAccountRequest {
  email?: string
  plan_id?: number
  is_active?: boolean
}

export interface ResellerDashboard {
  account: ResellerAccount
  limits: {
    can_create_hotel: boolean
    remaining_hotels: number
    remaining_disk_space: number
    plan: ResellerPlan
  }
  usage_percentage: {
    hotels: number
    disk_space: number
  }
}

export interface ResellerStats {
  total_plans: number
  active_plans: number
  total_resellers: number
  active_resellers: number
  total_hotels_created: number
  total_disk_used: number
  plans_usage: Record<string, number>
}

export class ResellerService {
  // ===== PLANOS =====

  async getPlans(activeOnly = false): Promise<ResellerPlan[]> {
    const response = await api.get<ApiResponse<ResellerPlan[]>>('/resellers/plans', {
      params: { active_only: activeOnly }
    })
    return response.data.data || []
  }

  async getPlan(id: number): Promise<ResellerPlan | null> {
    try {
      const response = await api.get<ApiResponse<ResellerPlan>>(`/resellers/plans/${id}`)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar plano:', error)
      return null
    }
  }

  async createPlan(data: CreateResellerPlanRequest): Promise<ResellerPlan> {
    const response = await api.post<ApiResponse<ResellerPlan>>('/resellers/plans', data)
    return response.data.data!
  }

  async updatePlan(id: number, data: UpdateResellerPlanRequest): Promise<ResellerPlan | null> {
    try {
      const response = await api.put<ApiResponse<ResellerPlan>>(`/resellers/plans/${id}`, data)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao atualizar plano:', error)
      return null
    }
  }

  async deletePlan(id: number): Promise<boolean> {
    try {
      await api.delete(`/resellers/plans/${id}`)
      return true
    } catch (error) {
      console.error('Erro ao deletar plano:', error)
      return false
    }
  }

  // ===== CONTAS =====

  async getAccounts(page = 1, limit = 50): Promise<{
    accounts: ResellerAccount[]
    total: number
    page: number
    pages: number
  }> {
    const response = await api.get<ApiResponse<ResellerAccount[]>>('/resellers/accounts', {
      params: { page, limit }
    })

    const data = response.data
    return {
      accounts: data.data || [],
      total: data.pagination?.total || 0,
      page: data.pagination?.page || 1,
      pages: data.pagination?.pages || 0
    }
  }

  async getAccount(id: number): Promise<ResellerAccount | null> {
    try {
      const response = await api.get<ApiResponse<ResellerAccount>>(`/resellers/accounts/${id}`)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar conta:', error)
      return null
    }
  }

  async createAccount(data: CreateResellerAccountRequest): Promise<ResellerAccount> {
    const response = await api.post<ApiResponse<ResellerAccount>>('/resellers/accounts', data)
    return response.data.data!
  }

  async updateAccount(id: number, data: UpdateResellerAccountRequest): Promise<ResellerAccount | null> {
    try {
      const response = await api.put<ApiResponse<ResellerAccount>>(`/resellers/accounts/${id}`, data)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao atualizar conta:', error)
      return null
    }
  }

  async deleteAccount(id: number): Promise<boolean> {
    try {
      await api.delete(`/resellers/accounts/${id}`)
      return true
    } catch (error) {
      console.error('Erro ao deletar conta:', error)
      return false
    }
  }

  // ===== DASHBOARD REVENDEDOR =====

  async getDashboard(): Promise<ResellerDashboard | null> {
    try {
      const response = await api.get<ApiResponse<ResellerDashboard>>('/resellers/dashboard')
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar dashboard:', error)
      return null
    }
  }

  async checkLimits(resellerId: number): Promise<{
    can_create_hotel: boolean
    remaining_hotels: number
    remaining_disk_space: number
    plan: ResellerPlan
  } | null> {
    try {
      const response = await api.get<ApiResponse>(`/resellers/limits/${resellerId}`)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao verificar limites:', error)
      return null
    }
  }

  // ===== ESTATÍSTICAS =====

  async getStats(): Promise<ResellerStats | null> {
    try {
      const response = await api.get<ApiResponse<ResellerStats>>('/resellers/stats')
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error)
      return null
    }
  }

  // ===== AUTENTICAÇÃO REVENDEDOR =====

  async login(username: string, password: string): Promise<{
    account: ResellerAccount
    token?: string
  } | null> {
    try {
      const response = await api.post<ApiResponse<{
        account: ResellerAccount
        token?: string
      }>>('/resellers/login', { username, password })

      const result = response.data.data
      if (result) {
        // Salvar token se fornecido
        if (result.token) {
          localStorage.setItem('auth_token', result.token)
          localStorage.setItem('user', JSON.stringify(result.account))
        }
        return result
      }
      return null
    } catch (error) {
      console.error('Erro no login:', error)
      return null
    }
  }
}

// Instância singleton
export const resellerService = new ResellerService()
