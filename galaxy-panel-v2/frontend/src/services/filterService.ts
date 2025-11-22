import api, { ApiResponse } from './api'

// Tipos baseados no backend
export interface WordFilter {
  id: number
  word: string
  replacement?: string
  severity: 'warning' | 'mute' | 'kick' | 'ban'
  is_active: boolean
  is_regex: boolean
  created_by: number
  created_at: string
  updated_at: string
}

export interface CreateWordFilterRequest {
  word: string
  replacement?: string
  severity: 'warning' | 'mute' | 'kick' | 'ban'
  is_regex?: boolean
}

export interface UpdateWordFilterRequest {
  word?: string
  replacement?: string
  severity?: 'warning' | 'mute' | 'kick' | 'ban'
  is_regex?: boolean
  is_active?: boolean
}

export interface FilterCheckResult {
  filtered: boolean
  original: string
  filtered_text: string
  violations: WordFilter[]
  severity: 'warning' | 'mute' | 'kick' | 'ban' | null
}

export interface FilterStats {
  total_filters: number
  active_filters: number
  filters_by_severity: Record<string, number>
  regex_filters: number
  replacement_filters: number
}

export class FilterService {
  async getFilters(activeOnly = false, page = 1, limit = 50): Promise<{
    filters: WordFilter[]
    total: number
    page: number
    pages: number
  }> {
    const response = await api.get<ApiResponse<WordFilter[]>>('/filters', {
      params: { active_only: activeOnly, page, limit }
    })

    const data = response.data
    return {
      filters: data.data || [],
      total: data.pagination?.total || 0,
      page: data.pagination?.page || 1,
      pages: data.pagination?.pages || 0
    }
  }

  async getFilter(id: number): Promise<WordFilter | null> {
    try {
      const response = await api.get<ApiResponse<WordFilter>>(`/filters/${id}`)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar filtro:', error)
      return null
    }
  }

  async createFilter(data: CreateWordFilterRequest): Promise<WordFilter> {
    const response = await api.post<ApiResponse<WordFilter>>('/filters', data)
    return response.data.data!
  }

  async updateFilter(id: number, data: UpdateWordFilterRequest): Promise<WordFilter | null> {
    try {
      const response = await api.put<ApiResponse<WordFilter>>(`/filters/${id}`, data)
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao atualizar filtro:', error)
      return null
    }
  }

  async deleteFilter(id: number): Promise<boolean> {
    try {
      await api.delete(`/filters/${id}`)
      return true
    } catch (error) {
      console.error('Erro ao deletar filtro:', error)
      return false
    }
  }

  async checkText(text: string): Promise<FilterCheckResult> {
    const response = await api.post<ApiResponse<FilterCheckResult>>('/filters/check', { text })
    return response.data.data!
  }

  async exportFilters(): Promise<WordFilter[]> {
    const response = await api.get<ApiResponse<WordFilter[]>>('/filters/export/all')
    return response.data.data || []
  }

  async importFilters(filters: CreateWordFilterRequest[]): Promise<number> {
    const response = await api.post<ApiResponse<{ imported_count: number }>>('/filters/import', { filters })
    return response.data.data?.imported_count || 0
  }

  async getStats(): Promise<FilterStats | null> {
    try {
      const response = await api.get<ApiResponse<FilterStats>>('/filters/stats/overview')
      return response.data.data || null
    } catch (error) {
      console.error('Erro ao buscar estatísticas de filtros:', error)
      return null
    }
  }

  async cleanOldFilters(daysToKeep = 90): Promise<number> {
    const response = await api.post<ApiResponse<{ cleaned_count: number }>>('/filters/clean-old', {
      days: daysToKeep
    })
    return response.data.data?.cleaned_count || 0
  }
}

// Instância singleton
export const filterService = new FilterService()
