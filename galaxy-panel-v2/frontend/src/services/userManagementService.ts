import api, { ApiResponse } from './api'

// Tipos baseados no backend
export interface HotelUser {
  id: number
  username: string
  figure?: string
  gender: 'M' | 'F'
  motto: string
  credits: number
  diamonds: number
  duckets: number
  last_online?: string
  online: boolean
  ip_current?: string
  ip_registered: string
  home_room?: number
  rank: number
  created_at: string
  updated_at: string
}

export interface UserInventory {
  id: number
  user_id: number
  item_id: number
  item_name: string
  type: 'furni' | 'badge' | 'pet' | 'bot'
  amount: number
  rare: boolean
  created_at: string
}

export interface StaffMember {
  id: number
  user_id: number
  username: string
  rank: number
  rank_name: string
  permissions: string[]
  motto?: string
  last_login?: string
  online: boolean
  created_at: string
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
  created_at: string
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

export interface UserStats {
  total_users: number
  online_users: number
  total_credits: number
  total_diamonds: number
  total_duckets: number
  users_by_rank: Record<string, number>
  top_credits: HotelUser[]
  top_diamonds: HotelUser[]
  top_duckets: HotelUser[]
}

export interface GiveItemRequest {
  item_id: number
  item_name: string
  type: 'furni' | 'badge' | 'pet' | 'bot'
  amount: number
}

export class UserManagementService {
  // ===== USUÁRIOS =====

  async findUser(identifier: string | number): Promise<HotelUser | null> {
    try {
      const response = await api.get<ApiResponse<HotelUser>>(`/user-management/users/search/${identifier}`)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar usuário:', error)
      return null
    }
  }

  async listUsers(filters: {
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
    const response = await api.get<ApiResponse<HotelUser[]>>('/user-management/users', {
      params: filters
    })

    const data = response.data
    return {
      users: data.data || [],
      total: data.pagination?.total || 0,
      page: data.pagination?.page || 1,
      pages: data.pagination?.pages || 0
    }
  }

  async updateUser(userId: number, updates: UpdateUserRequest): Promise<HotelUser | null> {
    try {
      const response = await api.put<ApiResponse<HotelUser>>(`/user-management/users/${userId}`, updates)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error)
      return null
    }
  }

  // ===== INVENTÁRIO =====

  async getUserInventory(userId: number, type?: 'furni' | 'badge' | 'pet' | 'bot', page = 1, limit = 50): Promise<{
    items: UserInventory[]
    total: number
    page: number
    pages: number
  }> {
    const response = await api.get<ApiResponse<UserInventory[]>>(`/user-management/users/${userId}/inventory`, {
      params: { type, page, limit }
    })

    const data = response.data
    return {
      items: data.data || [],
      total: data.pagination?.total || 0,
      page: data.pagination?.page || 1,
      pages: data.pagination?.pages || 0
    }
  }

  async giveItemToUser(userId: number, itemData: GiveItemRequest): Promise<boolean> {
    try {
      await api.post(`/user-management/users/${userId}/inventory/give`, itemData)
      return true
    } catch (error) {
      console.error('Erro ao dar item ao usuário:', error)
      return false
    }
  }

  async removeItemFromUser(userId: number, itemId: number, type: 'furni' | 'badge' | 'pet' | 'bot', amount?: number): Promise<boolean> {
    try {
      await api.post(`/user-management/users/${userId}/inventory/remove`, { item_id: itemId, type, amount })
      return true
    } catch (error) {
      console.error('Erro ao remover item do usuário:', error)
      return false
    }
  }

  // ===== STAFF =====

  async getStaff(onlineOnly = false): Promise<StaffMember[]> {
    const response = await api.get<ApiResponse<StaffMember[]>>('/user-management/staff', {
      params: { online_only: onlineOnly }
    })
    return response.data.data || []
  }

  // ===== QUARTOS =====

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
    const response = await api.get<ApiResponse<Room[]>>('/user-management/rooms', {
      params: filters
    })

    const data = response.data
    return {
      rooms: data.data || [],
      total: data.pagination?.total || 0,
      page: data.pagination?.page || 1,
      pages: data.pagination?.pages || 0
    }
  }

  async updateRoom(roomId: number, updates: UpdateRoomRequest): Promise<Room | null> {
    try {
      const response = await api.put<ApiResponse<Room>>(`/user-management/rooms/${roomId}`, updates)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao atualizar quarto:', error)
      return null
    }
  }

  async kickUserFromRoom(userId: number, roomId: number, reason?: string): Promise<boolean> {
    try {
      await api.post(`/user-management/rooms/${roomId}/kick/${userId}`, { reason })
      return true
    } catch (error) {
      console.error('Erro ao kickar usuário do quarto:', error)
      return false
    }
  }

  async banUserFromRoom(userId: number, roomId: number, reason?: string): Promise<boolean> {
    try {
      await api.post(`/user-management/rooms/${roomId}/ban/${userId}`, { reason })
      return true
    } catch (error) {
      console.error('Erro ao banir usuário do quarto:', error)
      return false
    }
  }

  // ===== ESTATÍSTICAS =====

  async getUserStats(): Promise<UserStats | null> {
    try {
      const response = await api.get<ApiResponse<UserStats>>('/user-management/stats/users')
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar estatísticas de usuários:', error)
      return null
    }
  }
}

// Instância singleton
export const userManagementService = new UserManagementService()
