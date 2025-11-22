import { Request, Response } from 'express'
import { VIPService, CreateVIPPlanRequest, UpdateVIPPlanRequest, CreateVIPUserRequest } from '@/services/VIPService'
import { Logger } from '@/utils/logger'
import { ApiResponse } from '@/types'

export class VIPController {
  private vipService: VIPService

  constructor() {
    this.vipService = new VIPService()
  }

  /**
   * Listar planos VIP
   */
  async indexPlans(req: Request, res: Response): Promise<void> {
    try {
      const plans = await this.vipService.findAllPlans()

      const response: ApiResponse = {
        success: true,
        data: plans
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar planos VIP:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Buscar plano VIP por ID
   */
  async showPlan(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const planId = parseInt(id)

      if (isNaN(planId)) {
        res.status(400).json({
          success: false,
          message: 'ID do plano inválido'
        })
        return
      }

      const plan = await this.vipService.findPlanById(planId)

      if (!plan) {
        res.status(404).json({
          success: false,
          message: 'Plano VIP não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        data: plan
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar plano VIP:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Criar plano VIP
   */
  async createPlan(req: Request, res: Response): Promise<void> {
    try {
      const { name, description, price, duration_days, benefits } = req.body

      // Validações
      if (!name?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Nome é obrigatório',
          errors: { name: 'Nome é obrigatório' }
        })
        return
      }

      if (price === undefined || price === null) {
        res.status(400).json({
          success: false,
          message: 'Preço é obrigatório',
          errors: { price: 'Preço é obrigatório' }
        })
        return
      }

      if (duration_days === undefined || duration_days === null) {
        res.status(400).json({
          success: false,
          message: 'Duração é obrigatória',
          errors: { duration_days: 'Duração é obrigatória' }
        })
        return
      }

      const priceNum = parseFloat(price)
      const durationNum = parseInt(duration_days)

      if (isNaN(priceNum) || priceNum < 0) {
        res.status(400).json({
          success: false,
          message: 'Preço inválido',
          errors: { price: 'Preço deve ser um número positivo' }
        })
        return
      }

      if (isNaN(durationNum) || durationNum <= 0) {
        res.status(400).json({
          success: false,
          message: 'Duração inválida',
          errors: { duration_days: 'Duração deve ser um número positivo' }
        })
        return
      }

      const request: CreateVIPPlanRequest = {
        name: name.trim(),
        description: description?.trim(),
        price: priceNum,
        duration_days: durationNum,
        benefits: Array.isArray(benefits) ? benefits : []
      }

      const plan = await this.vipService.createPlan(request)

      const response: ApiResponse = {
        success: true,
        message: 'Plano VIP criado com sucesso',
        data: plan
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar plano VIP:', error)

      if (error.message === 'Plano VIP com este nome já existe') {
        res.status(409).json({
          success: false,
          message: error.message,
          errors: { name: 'Já existe um plano com este nome' }
        })
        return
      }

      if (error.message.includes('Preço') || error.message.includes('Duração')) {
        res.status(400).json({
          success: false,
          message: error.message
        })
        return
      }

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Atualizar plano VIP
   */
  async updatePlan(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const planId = parseInt(id)

      if (isNaN(planId)) {
        res.status(400).json({
          success: false,
          message: 'ID do plano inválido'
        })
        return
      }

      const { name, description, price, duration_days, benefits, is_active } = req.body

      const updateRequest: UpdateVIPPlanRequest = {}

      if (name !== undefined) updateRequest.name = name?.trim()
      if (description !== undefined) updateRequest.description = description?.trim()
      if (price !== undefined) updateRequest.price = price ? parseFloat(price) : undefined
      if (duration_days !== undefined) updateRequest.duration_days = duration_days ? parseInt(duration_days) : undefined
      if (benefits !== undefined) updateRequest.benefits = Array.isArray(benefits) ? benefits : undefined
      if (is_active !== undefined) updateRequest.is_active = Boolean(is_active)

      const plan = await this.vipService.updatePlan(planId, updateRequest)

      if (!plan) {
        res.status(404).json({
          success: false,
          message: 'Plano VIP não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Plano VIP atualizado com sucesso',
        data: plan
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao atualizar plano VIP:', error)

      if (error.message.includes('Preço') || error.message.includes('Duração')) {
        res.status(400).json({
          success: false,
          message: error.message
        })
        return
      }

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Deletar plano VIP
   */
  async deletePlan(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const planId = parseInt(id)

      if (isNaN(planId)) {
        res.status(400).json({
          success: false,
          message: 'ID do plano inválido'
        })
        return
      }

      const success = await this.vipService.deletePlan(planId)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Plano VIP não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Plano VIP removido com sucesso'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao deletar plano VIP:', error)

      if (error.message === 'Não é possível deletar plano com usuários ativos') {
        res.status(400).json({
          success: false,
          message: error.message
        })
        return
      }

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar usuários VIP
   */
  async indexUsers(req: Request, res: Response): Promise<void> {
    try {
      const includeExpired = req.query.include_expired === 'true'
      const users = await this.vipService.findAllUsers(includeExpired)

      const response: ApiResponse = {
        success: true,
        data: users
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar usuários VIP:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Buscar usuário VIP por ID
   */
  async showUser(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const userId = parseInt(id)

      if (isNaN(userId)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário VIP inválido'
        })
        return
      }

      const vipUser = await this.vipService.findUserById(userId)

      if (!vipUser) {
        res.status(404).json({
          success: false,
          message: 'Usuário VIP não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        data: vipUser
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar usuário VIP:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Verificar se usuário é VIP
   */
  async checkVIPStatus(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params
      const uid = parseInt(userId)

      if (isNaN(uid)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário inválido'
        })
        return
      }

      const isVIP = await this.vipService.isUserVIP(uid)
      const benefits = isVIP ? await this.vipService.getUserBenefits(uid) : []

      const response: ApiResponse = {
        success: true,
        data: {
          is_vip: isVIP,
          benefits
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao verificar status VIP:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Adicionar usuário VIP
   */
  async addVIPUser(req: Request, res: Response): Promise<void> {
    try {
      const { user_id, plan_id, payment_method, transaction_id, auto_renew } = req.body

      // Validações
      if (!user_id) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário é obrigatório',
          errors: { user_id: 'ID do usuário é obrigatório' }
        })
        return
      }

      if (!plan_id) {
        res.status(400).json({
          success: false,
          message: 'ID do plano é obrigatório',
          errors: { plan_id: 'ID do plano é obrigatório' }
        })
        return
      }

      const userIdNum = parseInt(user_id)
      const planIdNum = parseInt(plan_id)

      if (isNaN(userIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário inválido',
          errors: { user_id: 'ID deve ser um número' }
        })
        return
      }

      if (isNaN(planIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do plano inválido',
          errors: { plan_id: 'ID deve ser um número' }
        })
        return
      }

      const request: CreateVIPUserRequest = {
        user_id: userIdNum,
        plan_id: planIdNum,
        payment_method: payment_method?.trim(),
        transaction_id: transaction_id?.trim(),
        auto_renew: auto_renew === true || auto_renew === 'true'
      }

      const vipUser = await this.vipService.addVIPUser(request)

      const response: ApiResponse = {
        success: true,
        message: 'Usuário VIP adicionado com sucesso',
        data: vipUser
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao adicionar usuário VIP:', error)

      if (error.message.includes('não encontrado') || error.message.includes('já possui')) {
        res.status(400).json({
          success: false,
          message: error.message
        })
        return
      }

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Remover usuário VIP
   */
  async removeVIPUser(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const vipUserId = parseInt(id)

      if (isNaN(vipUserId)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário VIP inválido'
        })
        return
      }

      const success = await this.vipService.removeVIPUser(vipUserId)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Usuário VIP não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Usuário VIP removido com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao remover usuário VIP:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Renovar assinatura VIP
   */
  async renewVIPUser(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const vipUserId = parseInt(id)

      if (isNaN(vipUserId)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário VIP inválido'
        })
        return
      }

      const vipUser = await this.vipService.renewVIPUser(vipUserId)

      if (!vipUser) {
        res.status(404).json({
          success: false,
          message: 'Usuário VIP não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Assinatura VIP renovada com sucesso',
        data: vipUser
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao renovar assinatura VIP:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Processar renovações automáticas
   */
  async processAutoRenewals(req: Request, res: Response): Promise<void> {
    try {
      const renewedCount = await this.vipService.processAutoRenewals()

      const response: ApiResponse = {
        success: true,
        message: `${renewedCount} assinaturas renovadas automaticamente`,
        data: { renewed_count: renewedCount }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao processar renovações automáticas:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter benefícios do usuário
   */
  async getUserBenefits(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params
      const uid = parseInt(userId)

      if (isNaN(uid)) {
        res.status(400).json({
          success: false,
          message: 'ID do usuário inválido'
        })
        return
      }

      const benefits = await this.vipService.getUserBenefits(uid)

      const response: ApiResponse = {
        success: true,
        data: benefits
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter benefícios do usuário:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Estatísticas do sistema VIP
   */
  async stats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this.vipService.getVIPStats()

      const response: ApiResponse = {
        success: true,
        data: stats
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas VIP:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
}
