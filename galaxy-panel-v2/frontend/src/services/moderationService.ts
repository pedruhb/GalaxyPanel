import api, { ApiResponse } from './api'

// Tipos baseados no backend
export interface Ban {
  id: number
  user_id?: number
  username: string
  ip_address?: string
  machine_id?: string
  reason: string
  moderator_id: number
  moderator_name: string
  ban_type: 'user' | 'ip' | 'machine'
  duration?: number
  is_active: boolean
  expires_at?: string
  created_at: string
  updated_at: string
}

export interface Mute {
  id: number
  user_id: number
  username: string
  reason: string
  moderator_id: number
  moderator_name: string
  duration?: number
  is_active: boolean
  expires_at?: string
  created_at: string
  updated_at: string
}

export interface Kick {
  id: number
  user_id: number
  username: string
  reason: string
  moderator_id: number
  moderator_name: string
  created_at: string
}

export interface CreateBanRequest {
  user_id?: number
  username: string
  ip_address?: string
  machine_id?: string
  reason: string
  ban_type: 'user' | 'ip' | 'machine'
  duration?: number
}

export interface CreateMuteRequest {
  user_id: number
  username: string
  reason: string
  duration?: number
}

export interface CreateKickRequest {
  user_id: number
  username: string
  reason: string
}

export interface ModerationStats {
  total_bans: number
  active_bans: number
  permanent_bans: number
  total_mutes: number
  active_mutes: number
  permanent_mutes: number
  total_kicks: number
  bans_by_type: Record<string, number>
  bans_by_moderator: Record<string, number>
}

export class ModerationService {
  // ===== BANS =====

  async getBans(activeOnly = false, page = 1, limit = 50): Promise<{
    bans: Ban[]
    total: number
    page: number
    pages: number
  }> {
    const response = await api.get<ApiResponse<Ban[]>>('/moderation/bans', {
      params: { active_only: activeOnly, page, limit }
    })

    const data = response.data
    return {
      bans: data.data || [],
      total: data.pagination?.total || 0,
      page: data.pagination?.page || 1,
      pages: data.pagination?.pages || 0
    }
  }

  async createBan(data: CreateBanRequest): Promise<Ban> {
    const response = await api.post<ApiResponse<Ban>>('/moderation/bans', data)
    return response.data.data!
  }

  async revokeBan(id: number): Promise<boolean> {
    try {
      await api.post(`/moderation/bans/${id}/revoke`)
      return true
    } catch (error) {
      console.error('Erro ao revogar ban:', error)
      return false
    }
  }

  async checkBan(username?: string, ipAddress?: string, machineId?: string): Promise<{
    banned: boolean
    ban?: Ban
  }> {
    const response = await api.get<ApiResponse<{
      banned: boolean
      ban?: Ban
    }>>('/moderation/bans/check', {
      params: { username, ip_address: ipAddress, machine_id: machineId }
    })

    return response.data.data || { banned: false }
  }

  // ===== MUTES =====

  async getMutes(activeOnly = false, page = 1, limit = 50): Promise<{
    mutes: Mute[]
    total: number
    page: number
    pages: number
  }> {
    const response = await api.get<ApiResponse<Mute[]>>('/moderation/mutes', {
      params: { active_only: activeOnly, page, limit }
    })

    const data = response.data
    return {
      mutes: data.data || [],
      total: data.pagination?.total || 0,
      page: data.pagination?.page || 1,
      pages: data.pagination?.pages || 0
    }
  }

  async createMute(data: CreateMuteRequest): Promise<Mute> {
    const response = await api.post<ApiResponse<Mute>>('/moderation/mutes', data)
    return response.data.data!
  }

  async revokeMute(id: number): Promise<boolean> {
    try {
      await api.post(`/moderation/mutes/${id}/revoke`)
      return true
    } catch (error) {
      console.error('Erro ao revogar mute:', error)
      return false
    }
  }

  async checkMute(userId: number): Promise<{
    muted: boolean
    mute?: Mute
  }> {
    try {
      const response = await api.get<ApiResponse<{
        muted: boolean
        mute?: Mute
      }>>(`/moderation/mutes/check/${userId}`)

      return response.data.data || { muted: false }
    } catch (error) {
      console.error('Erro ao verificar mute:', error)
      return { muted: false }
    }
  }

  // ===== KICKS =====

  async getKicks(page = 1, limit = 50): Promise<{
    kicks: Kick[]
    total: number
    page: number
    pages: number
  }> {
    const response = await api.get<ApiResponse<Kick[]>>('/moderation/kicks', {
      params: { page, limit }
    })

    const data = response.data
    return {
      kicks: data.data || [],
      total: data.pagination?.total || 0,
      page: data.pagination?.page || 1,
      pages: data.pagination?.pages || 0
    }
  }

  async createKick(data: CreateKickRequest): Promise<Kick> {
    const response = await api.post<ApiResponse<Kick>>('/moderation/kicks', data)
    return response.data.data!
  }

  // ===== ESTATÍSTICAS =====

  async getStats(): Promise<ModerationStats | null> {
    try {
      const response = await api.get<ApiResponse<ModerationStats>>('/moderation/stats')
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar estatísticas de moderação:', error)
      return null
    }
  }

  // ===== MANUTENÇÃO =====

  async cleanExpired(): Promise<{
    expired_bans: number
    expired_mutes: number
  }> {
    const response = await api.post<ApiResponse<{
      expired_bans: number
      expired_mutes: number
    }>>('/moderation/clean-expired')

    return response.data.data!
  }
}

// Instância singleton
export const moderationService = new ModerationService()
