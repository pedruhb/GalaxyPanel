import { Request, Response } from 'express'
import { FilterService, CreateWordFilterRequest, UpdateWordFilterRequest } from '@/services/FilterService'
import { Logger } from '@/utils/logger'
import { ApiResponse } from '@/types'

export class FilterController {
  private filterService: FilterService

  constructor() {
    this.filterService = new FilterService()
  }

  /**
   * Listar filtros de palavras
   */
  async index(req: Request, res: Response): Promise<void> {
    try {
      const activeOnly = req.query.active_only === 'true'
      const page = Math.max(1, parseInt(req.query.page as string) || 1)
      const limit = Math.min(100, Math.max(10, parseInt(req.query.limit as string) || 50))
      const offset = (page - 1) * limit

      let filters = await this.filterService.findAll(activeOnly)
      const total = filters.length

      // Aplicar paginação
      filters = filters.slice(offset, offset + limit)

      const totalPages = Math.ceil(total / limit)

      const response: ApiResponse = {
        success: true,
        data: filters,
        pagination: {
          page,
          limit,
          total,
          pages: totalPages,
          has_next: page < totalPages,
          has_prev: page > 1
        },
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar filtros:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Buscar filtro por ID
   */
  async show(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params

      if (!id || isNaN(parseInt(id))) {
        res.status(400).json({
          success: false,
          message: 'ID do filtro é obrigatório e deve ser numérico',
          timestamp: new Date().toISOString()
        })
        return
      }

      const filter = await this.filterService.findById(parseInt(id))

      if (!filter) {
        res.status(404).json({
          success: false,
          message: 'Filtro não encontrado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        data: filter,
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar filtro:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Criar filtro de palavra
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { word, replacement, severity, is_regex } = req.body

      // Validações
      if (!word || typeof word !== 'string' || word.trim().length === 0) {
        res.status(400).json({
          success: false,
          message: 'Palavra é obrigatória',
          errors: { word: 'Palavra é obrigatória' },
          timestamp: new Date().toISOString()
        })
        return
      }

      if (!severity || !['warning', 'mute', 'kick', 'ban'].includes(severity)) {
        res.status(400).json({
          success: false,
          message: 'Severidade deve ser: warning, mute, kick ou ban',
          errors: { severity: 'Severidade inválida' },
          timestamp: new Date().toISOString()
        })
        return
      }

      const currentUser = (req as any).user
      if (!currentUser?.id) {
        res.status(401).json({
          success: false,
          message: 'Usuário não autenticado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const request: CreateWordFilterRequest = {
        word: word.trim(),
        replacement: replacement?.trim(),
        severity,
        is_regex: is_regex === true
      }

      const filter = await this.filterService.create(request, currentUser.id)

      const response: ApiResponse = {
        success: true,
        message: 'Filtro criado com sucesso',
        data: filter,
        timestamp: new Date().toISOString()
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar filtro:', error)

      if (error.message.includes('já existe')) {
        res.status(409).json({
          success: false,
          message: error.message,
          timestamp: new Date().toISOString()
        })
        return
      }

      if (error.message.includes('Expressão regular inválida')) {
        res.status(400).json({
          success: false,
          message: error.message,
          errors: { word: 'Expressão regular inválida' },
          timestamp: new Date().toISOString()
        })
        return
      }

      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Atualizar filtro de palavra
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const { word, replacement, severity, is_regex, is_active } = req.body

      if (!id || isNaN(parseInt(id))) {
        res.status(400).json({
          success: false,
          message: 'ID do filtro é obrigatório e deve ser numérico',
          timestamp: new Date().toISOString()
        })
        return
      }

      // Validar severidade se fornecida
      if (severity && !['warning', 'mute', 'kick', 'ban'].includes(severity)) {
        res.status(400).json({
          success: false,
          message: 'Severidade deve ser: warning, mute, kick ou ban',
          errors: { severity: 'Severidade inválida' },
          timestamp: new Date().toISOString()
        })
        return
      }

      const request: UpdateWordFilterRequest = {}

      if (word !== undefined) request.word = word?.trim()
      if (replacement !== undefined) request.replacement = replacement?.trim()
      if (severity !== undefined) request.severity = severity
      if (is_regex !== undefined) request.is_regex = is_regex === true
      if (is_active !== undefined) request.is_active = is_active === true

      const filter = await this.filterService.update(parseInt(id), request)

      if (!filter) {
        res.status(404).json({
          success: false,
          message: 'Filtro não encontrado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Filtro atualizado com sucesso',
        data: filter,
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao atualizar filtro:', error)

      if (error.message.includes('já existe')) {
        res.status(409).json({
          success: false,
          message: error.message,
          timestamp: new Date().toISOString()
        })
        return
      }

      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Deletar filtro de palavra
   */
  async destroy(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params

      if (!id || isNaN(parseInt(id))) {
        res.status(400).json({
          success: false,
          message: 'ID do filtro é obrigatório e deve ser numérico',
          timestamp: new Date().toISOString()
        })
        return
      }

      const success = await this.filterService.delete(parseInt(id))

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Filtro não encontrado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Filtro removido com sucesso',
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao deletar filtro:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Verificar texto contra filtros
   */
  async checkText(req: Request, res: Response): Promise<void> {
    try {
      const { text } = req.body

      if (!text || typeof text !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Texto é obrigatório',
          errors: { text: 'Texto é obrigatório' },
          timestamp: new Date().toISOString()
        })
        return
      }

      const result = await this.filterService.checkText(text)

      const response: ApiResponse = {
        success: true,
        data: result,
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao verificar texto:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Exportar filtros
   */
  async export(req: Request, res: Response): Promise<void> {
    try {
      const filters = await this.filterService.exportFilters()

      const response: ApiResponse = {
        success: true,
        data: filters,
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao exportar filtros:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Importar filtros
   */
  async import(req: Request, res: Response): Promise<void> {
    try {
      const { filters } = req.body

      if (!filters || !Array.isArray(filters)) {
        res.status(400).json({
          success: false,
          message: 'Lista de filtros é obrigatória',
          errors: { filters: 'Lista de filtros deve ser um array' },
          timestamp: new Date().toISOString()
        })
        return
      }

      const currentUser = (req as any).user
      if (!currentUser?.id) {
        res.status(401).json({
          success: false,
          message: 'Usuário não autenticado',
          timestamp: new Date().toISOString()
        })
        return
      }

      const importedCount = await this.filterService.importFilters(filters, currentUser.id)

      const response: ApiResponse = {
        success: true,
        message: `${importedCount} filtros importados com sucesso`,
        data: { imported_count: importedCount },
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao importar filtros:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Estatísticas dos filtros
   */
  async stats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this.filterService.getFilterStats()

      const response: ApiResponse = {
        success: true,
        data: stats,
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas dos filtros:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Limpar filtros antigos
   */
  async cleanOld(req: Request, res: Response): Promise<void> {
    try {
      const daysToKeep = parseInt(req.query.days as string) || 90
      const cleanedCount = await this.filterService.cleanOldInactiveFilters(daysToKeep)

      const response: ApiResponse = {
        success: true,
        message: `${cleanedCount} filtros antigos removidos`,
        data: { cleaned_count: cleanedCount },
        timestamp: new Date().toISOString()
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao limpar filtros antigos:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        timestamp: new Date().toISOString()
      })
    }
  }
}
