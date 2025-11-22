import api, { ApiResponse } from './api'

// Tipos baseados no backend
export interface MobisItem {
  id: number
  item_id: number
  item_name: string
  public_name: string
  sprite_id: number
  width: number
  height: number
  length: number
  stack_height: number
  allow_stack: boolean
  allow_sit: boolean
  allow_lay: boolean
  allow_walk: boolean
  allow_gift: boolean
  allow_trade: boolean
  allow_recycle: boolean
  allow_marketplace: boolean
  allow_inventory_stack: boolean
  type: 's' | 'i' | 'e' | 'h' | 'v' | 'b' | 'r'
  interaction_type: string
  interaction_modes_count: number
  vending_ids: string
  multiheight: string
  customparams: string
  effect_id_male?: number
  effect_id_female?: number
  clothing_on_walk?: string
  rare: boolean
  can_stand_on: boolean
  created_at: string
  updated_at: string
}

export interface CreateMobisRequest {
  item_id: number
  item_name: string
  public_name: string
  sprite_id: number
  width?: number
  height?: number
  length?: number
  stack_height?: number
  allow_stack?: boolean
  allow_sit?: boolean
  allow_lay?: boolean
  allow_walk?: boolean
  allow_gift?: boolean
  allow_trade?: boolean
  allow_recycle?: boolean
  allow_marketplace?: boolean
  allow_inventory_stack?: boolean
  type: 's' | 'i' | 'e' | 'h' | 'v' | 'b' | 'r'
  interaction_type?: string
  interaction_modes_count?: number
  vending_ids?: string
  multiheight?: string
  customparams?: string
  effect_id_male?: number
  effect_id_female?: number
  clothing_on_walk?: string
  rare?: boolean
  can_stand_on?: boolean
}

export interface UpdateMobisRequest {
  item_name?: string
  public_name?: string
  sprite_id?: number
  width?: number
  height?: number
  length?: number
  stack_height?: number
  allow_stack?: boolean
  allow_sit?: boolean
  allow_lay?: boolean
  allow_walk?: boolean
  allow_gift?: boolean
  allow_trade?: boolean
  allow_recycle?: boolean
  allow_marketplace?: boolean
  allow_inventory_stack?: boolean
  type?: 's' | 'i' | 'e' | 'h' | 'v' | 'b' | 'r'
  interaction_type?: string
  interaction_modes_count?: number
  vending_ids?: string
  multiheight?: string
  customparams?: string
  effect_id_male?: number
  effect_id_female?: number
  clothing_on_walk?: string
  rare?: boolean
  can_stand_on?: boolean
}

export interface MobisStats {
  total_items: number
  rare_items: number
  items_by_type: Record<string, number>
  stackable_items: number
  tradeable_items: number
  marketplace_items: number
  top_types: string[]
}

export class MobisService {
  async getMobis(filters: {
    type?: string
    rare?: boolean
    search?: string
    page?: number
    limit?: number
  } = {}): Promise<{
    items: MobisItem[]
    total: number
    page: number
    pages: number
  }> {
    const response = await api.get<ApiResponse<MobisItem[]>>('/mobis', {
      params: filters
    })

    const data = response.data
    return {
      items: data.data || [],
      total: data.pagination?.total || 0,
      page: data.pagination?.page || 1,
      pages: data.pagination?.pages || 0
    }
  }

  async getMobi(id: number | string): Promise<MobisItem | null> {
    try {
      const response = await api.get<ApiResponse<MobisItem>>(`/mobis/${id}`)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar mobi:', error)
      return null
    }
  }

  async createMobi(data: CreateMobisRequest): Promise<MobisItem> {
    const response = await api.post<ApiResponse<MobisItem>>('/mobis', data)
    return response.data.data!
  }

  async updateMobi(id: number, data: UpdateMobisRequest): Promise<MobisItem | null> {
    try {
      const response = await api.put<ApiResponse<MobisItem>>(`/mobis/${id}`, data)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao atualizar mobi:', error)
      return null
    }
  }

  async deleteMobi(id: number): Promise<boolean> {
    try {
      await api.delete(`/mobis/${id}`)
      return true
    } catch (error) {
      console.error('Erro ao deletar mobi:', error)
      return false
    }
  }

  async findSimilar(spriteId: number, excludeId?: number): Promise<MobisItem[]> {
    const response = await api.get<ApiResponse<MobisItem[]>>(`/mobis/similar/${spriteId}`, {
      params: excludeId ? { excludeId } : undefined
    })
    return response.data.data || []
  }

  async exportMobis(type?: string, rare?: boolean): Promise<MobisItem[]> {
    const response = await api.get<ApiResponse<MobisItem[]>>('/mobis/export/all', {
      params: { type, rare }
    })
    return response.data.data || []
  }

  async importMobis(items: CreateMobisRequest[]): Promise<number> {
    const response = await api.post<ApiResponse<{ imported_count: number }>>('/mobis/import', { items })
    return response.data.data?.imported_count || 0
  }

  async getStats(): Promise<MobisStats | null> {
    try {
      const response = await api.get<ApiResponse<MobisStats>>('/mobis/stats/overview')
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar estatísticas de mobis:', error)
      return null
    }
  }

  async cleanUnusedMobis(): Promise<number> {
    const response = await api.post<ApiResponse<{ cleaned_count: number }>>('/mobis/clean-unused')
    return response.data.data?.cleaned_count || 0
  }

  // Helpers
  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      's': 'Parede',
      'i': 'Piso',
      'e': 'Efeitos',
      'h': 'Cabeça',
      'v': 'Vestuário',
      'b': 'Badge',
      'r': 'Robô'
    }
    return labels[type] || type
  }

  getTypeIcon(type: string): string {
    const icons: Record<string, string> = {
      's': 'pi pi-image',
      'i': 'pi pi-th-large',
      'e': 'pi pi-star',
      'h': 'pi pi-user',
      'v': 'pi pi-shirt',
      'b': 'pi pi-shield',
      'r': 'pi pi-android'
    }
    return icons[type] || 'pi pi-question'
  }

  getSeverityColor(severity: string): string {
    const colors: Record<string, string> = {
      'warning': 'orange',
      'mute': 'yellow',
      'kick': 'red',
      'ban': 'darkred'
    }
    return colors[severity] || 'grey'
  }
}

// Instância singleton
export const mobisService = new MobisService()
