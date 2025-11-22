import { Request, Response } from 'express'
import { RaresService, CreateRareRequest, UpdateRareRequest, CreateSaleRequest } from '@/services/RaresService'
import { Logger } from '@/utils/logger'
import { ApiResponse } from '@/types'
import * as multer from 'multer'
import * as path from 'path'

export class RaresController {
  private raresService: RaresService
  private upload: multer.Multer

  constructor() {
    this.raresService = new RaresService()

    // Configurar multer para upload de imagens
    const storage = multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, process.env.RARES_IMAGES_DIR || './uploads/rares')
      },
      filename: (req, file, cb) => {
        const uniqueName = `temp_${Date.now()}_${file.originalname}`
        cb(null, uniqueName)
      }
    })

    const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
      const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
      const ext = path.extname(file.originalname).toLowerCase()

      if (allowedExtensions.includes(ext)) {
        cb(null, true)
      } else {
        cb(new Error(`Tipo de arquivo não permitido. Apenas ${allowedExtensions.join(', ')} são aceitos.`))
      }
    }

    this.upload = multer({
      storage,
      fileFilter,
      limits: {
        fileSize: parseInt(process.env.MAX_RARE_IMAGE_SIZE || '2097152') // 2MB default
      }
    })
  }

  /**
   * Listar itens raros
   */
  async index(req: Request, res: Response): Promise<void> {
    try {
      const activeOnly = req.query.active_only === 'true'
      const items = await this.raresService.findAll(activeOnly)

      const response: ApiResponse = {
        success: true,
        data: items
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar itens raros:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Buscar item raro por ID
   */
  async show(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const itemId = parseInt(id)

      if (isNaN(itemId)) {
        res.status(400).json({
          success: false,
          message: 'ID do item inválido'
        })
        return
      }

      const item = await this.raresService.findById(itemId)

      if (!item) {
        res.status(404).json({
          success: false,
          message: 'Item raro não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        data: item
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar item raro:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Criar item raro
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { name, description, type, rarity_level, value, is_limited, limited_count } = req.body
      const currentUser = (req as any).user

      // Validações
      if (!name?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Nome é obrigatório',
          errors: { name: 'Nome é obrigatório' }
        })
        return
      }

      if (!type || !['furni', 'badge', 'pet', 'clothing', 'other'].includes(type)) {
        res.status(400).json({
          success: false,
          message: 'Tipo inválido',
          errors: { type: 'Tipo deve ser furni, badge, pet, clothing ou other' }
        })
        return
      }

      const rarityLevelNum = parseInt(rarity_level)
      const valueNum = parseFloat(value)

      if (isNaN(rarityLevelNum) || rarityLevelNum < 1 || rarityLevelNum > 5) {
        res.status(400).json({
          success: false,
          message: 'Nível de raridade inválido',
          errors: { rarity_level: 'Raridade deve ser um número entre 1 e 5' }
        })
        return
      }

      if (isNaN(valueNum) || valueNum < 0) {
        res.status(400).json({
          success: false,
          message: 'Valor inválido',
          errors: { value: 'Valor deve ser um número positivo' }
        })
        return
      }

      const request: CreateRareRequest = {
        name: name.trim(),
        description: description?.trim(),
        type: type as 'furni' | 'badge' | 'pet' | 'clothing' | 'other',
        rarity_level: rarityLevelNum,
        value: valueNum,
        is_limited: is_limited === true || is_limited === 'true',
        limited_count: limited_count ? parseInt(limited_count) : undefined
      }

      const item = await this.raresService.create(request, currentUser?.id || 0)

      const response: ApiResponse = {
        success: true,
        message: 'Item raro criado com sucesso',
        data: item
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar item raro:', error)

      if (error.message === 'Item raro com este nome já existe') {
        res.status(409).json({
          success: false,
          message: error.message,
          errors: { name: 'Já existe um item com este nome' }
        })
        return
      }

      if (error.message.includes('raridade') || error.message.includes('Valor') || error.message.includes('limitados')) {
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
   * Atualizar item raro
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const itemId = parseInt(id)

      if (isNaN(itemId)) {
        res.status(400).json({
          success: false,
          message: 'ID do item inválido'
        })
        return
      }

      const { name, description, type, rarity_level, value, is_limited, limited_count, is_active } = req.body

      const updateRequest: UpdateRareRequest = {}

      if (name !== undefined) updateRequest.name = name?.trim()
      if (description !== undefined) updateRequest.description = description?.trim()
      if (type !== undefined) updateRequest.type = type
      if (rarity_level !== undefined) updateRequest.rarity_level = parseInt(rarity_level)
      if (value !== undefined) updateRequest.value = parseFloat(value)
      if (is_limited !== undefined) updateRequest.is_limited = Boolean(is_limited)
      if (limited_count !== undefined) updateRequest.limited_count = parseInt(limited_count)
      if (is_active !== undefined) updateRequest.is_active = Boolean(is_active)

      const item = await this.raresService.update(itemId, updateRequest)

      if (!item) {
        res.status(404).json({
          success: false,
          message: 'Item raro não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Item raro atualizado com sucesso',
        data: item
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao atualizar item raro:', error)

      if (error.message.includes('raridade') || error.message.includes('Valor')) {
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
   * Deletar item raro
   */
  async destroy(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const itemId = parseInt(id)

      if (isNaN(itemId)) {
        res.status(400).json({
          success: false,
          message: 'ID do item inválido'
        })
        return
      }

      const success = await this.raresService.delete(itemId)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Item raro não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Item raro removido com sucesso'
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao deletar item raro:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Upload de imagem
   */
  async uploadImage(req: Request, res: Response): Promise<void> {
    try {
      const uploadSingle = this.upload.single('image')

      uploadSingle(req, res, async (error) => {
        if (error) {
          if (error instanceof multer.MulterError) {
            if (error.code === 'LIMIT_FILE_SIZE') {
              res.status(400).json({
                success: false,
                message: 'Arquivo muito grande. Tamanho máximo: 2MB'
              })
              return
            }
          }

          res.status(400).json({
            success: false,
            message: error.message || 'Erro no upload'
          })
          return
        }

        if (!req.file) {
          res.status(400).json({
            success: false,
            message: 'Nenhum arquivo enviado'
          })
          return
        }

        try {
          const { id } = req.params
          const itemId = parseInt(id)

          if (isNaN(itemId)) {
            res.status(400).json({
              success: false,
              message: 'ID do item inválido'
            })
            return
          }

          const imagePath = await this.raresService.uploadImage(itemId, req.file.path, req.file.originalname)

          const response: ApiResponse = {
            success: true,
            message: 'Imagem atualizada com sucesso',
            data: { image_path: imagePath }
          }

          res.json(response)
        } catch (uploadError: any) {
          Logger.error('Erro ao fazer upload de imagem:', uploadError)
          res.status(500).json({
            success: false,
            message: uploadError.message || 'Erro ao fazer upload da imagem'
          })
        }
      })
    } catch (error) {
      Logger.error('Erro no upload de imagem:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar vendas
   */
  async sales(req: Request, res: Response): Promise<void> {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0

      const sales = await this.raresService.findAllSales(limit, offset)

      const response: ApiResponse = {
        success: true,
        data: sales
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar vendas:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Registrar venda
   */
  async createSale(req: Request, res: Response): Promise<void> {
    try {
      const { item_id, buyer_username, buyer_id, seller_username, seller_id, price, transaction_id, notes } = req.body

      // Validações
      if (!item_id) {
        res.status(400).json({
          success: false,
          message: 'ID do item é obrigatório',
          errors: { item_id: 'ID do item é obrigatório' }
        })
        return
      }

      if (!buyer_username?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Nome do comprador é obrigatório',
          errors: { buyer_username: 'Nome do comprador é obrigatório' }
        })
        return
      }

      if (!seller_username?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Nome do vendedor é obrigatório',
          errors: { seller_username: 'Nome do vendedor é obrigatório' }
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

      const itemIdNum = parseInt(item_id)
      const buyerIdNum = buyer_id ? parseInt(buyer_id) : undefined
      const sellerIdNum = seller_id ? parseInt(seller_id) : undefined
      const priceNum = parseFloat(price)

      if (isNaN(itemIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do item inválido',
          errors: { item_id: 'ID deve ser um número' }
        })
        return
      }

      if (buyerIdNum && isNaN(buyerIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do comprador inválido',
          errors: { buyer_id: 'ID deve ser um número' }
        })
        return
      }

      if (sellerIdNum && isNaN(sellerIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do vendedor inválido',
          errors: { seller_id: 'ID deve ser um número' }
        })
        return
      }

      if (isNaN(priceNum) || priceNum < 0) {
        res.status(400).json({
          success: false,
          message: 'Preço inválido',
          errors: { price: 'Preço deve ser um número positivo' }
        })
        return
      }

      const request: CreateSaleRequest = {
        item_id: itemIdNum,
        buyer_username: buyer_username.trim(),
        buyer_id: buyerIdNum,
        seller_username: seller_username.trim(),
        seller_id: sellerIdNum,
        price: priceNum,
        transaction_id: transaction_id?.trim(),
        notes: notes?.trim()
      }

      const sale = await this.raresService.createSale(request)

      const response: ApiResponse = {
        success: true,
        message: 'Venda registrada com sucesso',
        data: sale
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao registrar venda:', error)

      if (error.message.includes('não encontrado')) {
        res.status(404).json({
          success: false,
          message: error.message
        })
        return
      }

      if (error.message.includes('Preço')) {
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
   * Buscar por tipo
   */
  async getByType(req: Request, res: Response): Promise<void> {
    try {
      const { type } = req.params

      if (!['furni', 'badge', 'pet', 'clothing', 'other'].includes(type)) {
        res.status(400).json({
          success: false,
          message: 'Tipo inválido',
          errors: { type: 'Tipo deve ser furni, badge, pet, clothing ou other' }
        })
        return
      }

      const items = await this.raresService.findByType(type)

      const response: ApiResponse = {
        success: true,
        data: items
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar itens por tipo:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Buscar por raridade
   */
  async getByRarity(req: Request, res: Response): Promise<void> {
    try {
      const { rarityLevel } = req.params
      const rarityNum = parseInt(rarityLevel)

      if (isNaN(rarityNum) || rarityNum < 1 || rarityNum > 5) {
        res.status(400).json({
          success: false,
          message: 'Nível de raridade inválido',
          errors: { rarity_level: 'Raridade deve ser um número entre 1 e 5' }
        })
        return
      }

      const items = await this.raresService.findByRarityLevel(rarityNum)

      const response: ApiResponse = {
        success: true,
        data: items
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar itens por raridade:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Histórico de vendas de um item
   */
  async getSaleHistory(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const itemId = parseInt(id)

      if (isNaN(itemId)) {
        res.status(400).json({
          success: false,
          message: 'ID do item inválido'
        })
        return
      }

      const sales = await this.raresService.getItemSaleHistory(itemId)
      const averagePrice = await this.raresService.getAverageSalePrice(itemId)

      const response: ApiResponse = {
        success: true,
        data: {
          item_id: itemId,
          sales,
          average_price: averagePrice
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter histórico de vendas:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Estatísticas dos raros
   */
  async stats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this.raresService.getRaresStats()

      const response: ApiResponse = {
        success: true,
        data: stats
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas dos raros:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
}
