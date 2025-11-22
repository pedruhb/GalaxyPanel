import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogService } from './LogService'
import { FileService } from './FileService'

export interface RareItem {
  id: number
  name: string
  description?: string
  image?: string
  type: 'furni' | 'badge' | 'pet' | 'clothing' | 'other'
  rarity_level: number
  value: number
  is_limited: boolean
  limited_count?: number
  is_active: boolean
  added_by: number
  created_at: Date
  updated_at: Date
}

export interface RareSale {
  id: number
  item_id: number
  buyer_username: string
  buyer_id?: number
  seller_username: string
  seller_id?: number
  price: number
  sale_date: Date
  transaction_id?: string
  notes?: string
}

export interface CreateRareRequest {
  name: string
  description?: string
  type: 'furni' | 'badge' | 'pet' | 'clothing' | 'other'
  rarity_level: number
  value: number
  is_limited?: boolean
  limited_count?: number
}

export interface UpdateRareRequest {
  name?: string
  description?: string
  type?: 'furni' | 'badge' | 'pet' | 'clothing' | 'other'
  rarity_level?: number
  value?: number
  is_limited?: boolean
  limited_count?: number
  is_active?: boolean
}

export interface CreateSaleRequest {
  item_id: number
  buyer_username: string
  buyer_id?: number
  seller_username: string
  seller_id?: number
  price: number
  transaction_id?: string
  notes?: string
}

export class RaresService {
  private db = Database.getInstance()
  private logService = new LogService()
  private fileService = new FileService()

  private imagesDir = process.env.RARES_IMAGES_DIR || './uploads/rares'

  /**
   * Inicializar diretório de imagens
   */
  async initialize(): Promise<void> {
    try {
      await this.fileService.ensureDirectory(this.imagesDir)
      Logger.info(`Diretório de imagens de raros inicializado: ${this.imagesDir}`)
    } catch (error) {
      Logger.error('Erro ao inicializar diretório de imagens de raros:', error)
      throw error
    }
  }

  /**
   * Listar itens raros
   */
  async findAll(activeOnly: boolean = false): Promise<RareItem[]> {
    try {
      let sql = `
        SELECT ri.*, u.username as added_by_username
        FROM rare_items ri
        LEFT JOIN administrators u ON ri.added_by = u.id
        WHERE 1=1
      `

      const params: any[] = []

      if (activeOnly) {
        sql += ' AND ri.is_active = TRUE'
      }

      sql += ' ORDER BY ri.created_at DESC'

      const rows = await this.db.query(sql, params)

      return rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        image: row.image,
        type: row.type,
        rarity_level: row.rarity_level,
        value: parseFloat(row.value),
        is_limited: row.is_limited === 1,
        limited_count: row.limited_count,
        is_active: row.is_active === 1,
        added_by: row.added_by,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))
    } catch (error) {
      Logger.error('Erro ao listar itens raros:', error)
      return []
    }
  }

  /**
   * Buscar item raro por ID
   */
  async findById(id: number): Promise<RareItem | null> {
    try {
      const sql = `
        SELECT ri.*, u.username as added_by_username
        FROM rare_items ri
        LEFT JOIN administrators u ON ri.added_by = u.id
        WHERE ri.id = ?
      `

      const rows = await this.db.query(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        image: row.image,
        type: row.type,
        rarity_level: row.rarity_level,
        value: parseFloat(row.value),
        is_limited: row.is_limited === 1,
        limited_count: row.limited_count,
        is_active: row.is_active === 1,
        added_by: row.added_by,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao buscar item raro:', error)
      return null
    }
  }

  /**
   * Criar item raro
   */
  async create(request: CreateRareRequest, addedBy: number): Promise<RareItem> {
    try {
      // Verificar se já existe
      const existing = await this.findByName(request.name)
      if (existing) {
        throw new Error('Item raro com este nome já existe')
      }

      // Validar dados
      if (request.value < 0) {
        throw new Error('Valor não pode ser negativo')
      }

      if (request.rarity_level < 1 || request.rarity_level > 5) {
        throw new Error('Nível de raridade deve ser entre 1 e 5')
      }

      if (request.is_limited && (!request.limited_count || request.limited_count <= 0)) {
        throw new Error('Itens limitados devem ter uma quantidade válida')
      }

      const sql = `
        INSERT INTO rare_items (
          name, description, type, rarity_level, value, is_limited, limited_count, is_active, added_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, ?, NOW(), NOW())
      `

      const result = await this.db.query(sql, [
        request.name,
        request.description || null,
        request.type,
        request.rarity_level,
        request.value,
        request.is_limited ? 1 : 0,
        request.limited_count || null,
        addedBy
      ]) as any

      const itemId = result.insertId

      Logger.info(`Item raro criado: ${request.name} (ID: ${itemId})`)

      // Registrar log
      await this.logService.logAdminAction(
        addedBy,
        'RARE_ITEM_ADDED',
        `Item raro ${request.name} adicionado`,
        undefined
      )

      return await this.findById(itemId) as RareItem
    } catch (error) {
      Logger.error('Erro ao criar item raro:', error)
      throw error
    }
  }

  /**
   * Atualizar item raro
   */
  async update(id: number, request: UpdateRareRequest): Promise<RareItem | null> {
    try {
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (request.name !== undefined) {
        updateFields.push('name = ?')
        updateValues.push(request.name)
      }
      if (request.description !== undefined) {
        updateFields.push('description = ?')
        updateValues.push(request.description)
      }
      if (request.type !== undefined) {
        updateFields.push('type = ?')
        updateValues.push(request.type)
      }
      if (request.rarity_level !== undefined) {
        if (request.rarity_level < 1 || request.rarity_level > 5) {
          throw new Error('Nível de raridade deve ser entre 1 e 5')
        }
        updateFields.push('rarity_level = ?')
        updateValues.push(request.rarity_level)
      }
      if (request.value !== undefined) {
        if (request.value < 0) {
          throw new Error('Valor não pode ser negativo')
        }
        updateFields.push('value = ?')
        updateValues.push(request.value)
      }
      if (request.is_limited !== undefined) {
        updateFields.push('is_limited = ?')
        updateValues.push(request.is_limited ? 1 : 0)
      }
      if (request.limited_count !== undefined) {
        updateFields.push('limited_count = ?')
        updateValues.push(request.limited_count)
      }
      if (request.is_active !== undefined) {
        updateFields.push('is_active = ?')
        updateValues.push(request.is_active ? 1 : 0)
      }

      if (updateFields.length === 0) {
        return await this.findById(id)
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `UPDATE rare_items SET ${updateFields.join(', ')} WHERE id = ?`

      await this.db.query(sql, updateValues)

      const item = await this.findById(id)

      if (item) {
        // Registrar log
        await this.logService.logAdminAction(
          0,
          'RARE_ITEM_UPDATED',
          `Item raro ${item.name} atualizado`,
          undefined
        )
      }

      return item
    } catch (error) {
      Logger.error('Erro ao atualizar item raro:', error)
      throw error
    }
  }

  /**
   * Deletar item raro
   */
  async delete(id: number): Promise<boolean> {
    try {
      const item = await this.findById(id)
      if (!item) {
        return false
      }

      // Remover imagem se existir
      if (item.image) {
        try {
          await this.fileService.deleteFile(item.image)
        } catch (error) {
          Logger.warn(`Erro ao remover imagem do item raro ${id}:`, error)
        }
      }

      const sql = 'DELETE FROM rare_items WHERE id = ?'
      const result = await this.db.query(sql, [id]) as any

      if (result.affectedRows > 0) {
        Logger.info(`Item raro removido: ${item.name} (ID: ${id})`)

        // Registrar log
        await this.logService.logAdminAction(
          0,
          'RARE_ITEM_DELETED',
          `Item raro ${item.name} removido`,
          undefined
        )

        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao deletar item raro:', error)
      return false
    }
  }

  /**
   * Buscar item por nome
   */
  private async findByName(name: string): Promise<RareItem | null> {
    try {
      const sql = 'SELECT id FROM rare_items WHERE name = ?'
      const rows = await this.db.query(sql, [name])

      if (rows.length === 0) {
        return null
      }

      return await this.findById(rows[0].id)
    } catch (error) {
      Logger.error('Erro ao buscar item por nome:', error)
      return null
    }
  }

  /**
   * Upload de imagem para item raro
   */
  async uploadImage(id: number, filePath: string, filename: string): Promise<string> {
    try {
      const item = await this.findById(id)
      if (!item) {
        throw new Error('Item raro não encontrado')
      }

      // Gerar nome único para a imagem
      const extension = filename.split('.').pop()
      const imageName = `rare_${id}_${Date.now()}.${extension}`
      const imagePath = `${this.imagesDir}/${imageName}`

      // Mover arquivo para diretório de imagens
      await this.fileService.copyFile(filePath, imagePath)

      // Remover imagem antiga se existir
      if (item.image && item.image !== imagePath) {
        try {
          await this.fileService.deleteFile(item.image)
        } catch (error) {
          Logger.warn('Erro ao remover imagem antiga:', error)
        }
      }

      // Atualizar caminho da imagem no banco
      await this.db.query('UPDATE rare_items SET image = ?, updated_at = NOW() WHERE id = ?', [imagePath, id])

      Logger.info(`Imagem atualizada para item raro ${item.name}`)

      return imagePath
    } catch (error) {
      Logger.error('Erro ao fazer upload de imagem:', error)
      throw error
    }
  }

  /**
   * Listar vendas de raros
   */
  async findAllSales(limit: number = 50, offset: number = 0): Promise<RareSale[]> {
    try {
      const sql = `
        SELECT rs.*, ri.name as item_name, ri.type as item_type
        FROM rare_sales rs
        LEFT JOIN rare_items ri ON rs.item_id = ri.id
        ORDER BY rs.sale_date DESC
        LIMIT ? OFFSET ?
      `

      const rows = await this.db.query(sql, [limit, offset])

      return rows.map(row => ({
        id: row.id,
        item_id: row.item_id,
        buyer_username: row.buyer_username,
        buyer_id: row.buyer_id,
        seller_username: row.seller_username,
        seller_id: row.seller_id,
        price: parseFloat(row.price),
        sale_date: new Date(row.sale_date),
        transaction_id: row.transaction_id,
        notes: row.notes
      }))
    } catch (error) {
      Logger.error('Erro ao listar vendas de raros:', error)
      return []
    }
  }

  /**
   * Registrar venda de raro
   */
  async createSale(request: CreateSaleRequest): Promise<RareSale> {
    try {
      // Verificar se item existe
      const item = await this.findById(request.item_id)
      if (!item) {
        throw new Error('Item raro não encontrado')
      }

      if (request.price < 0) {
        throw new Error('Preço não pode ser negativo')
      }

      const sql = `
        INSERT INTO rare_sales (
          item_id, buyer_username, buyer_id, seller_username, seller_id, price, sale_date, transaction_id, notes
        ) VALUES (?, ?, ?, ?, ?, ?, NOW(), ?, ?)
      `

      const result = await this.db.query(sql, [
        request.item_id,
        request.buyer_username,
        request.buyer_id || null,
        request.seller_username,
        request.seller_id || null,
        request.price,
        request.transaction_id || null,
        request.notes || null
      ]) as any

      const saleId = result.insertId

      Logger.info(`Venda de raro registrada: Item ${item.name}, Comprador ${request.buyer_username}`)

      // Registrar log
      await this.logService.logAdminAction(
        0,
        'RARE_ITEM_SOLD',
        `Item raro ${item.name} vendido para ${request.buyer_username} por ${request.price}`,
        undefined
      )

      // Buscar venda criada
      return await this.findSaleById(saleId) as RareSale
    } catch (error) {
      Logger.error('Erro ao registrar venda:', error)
      throw error
    }
  }

  /**
   * Buscar venda por ID
   */
  async findSaleById(id: number): Promise<RareSale | null> {
    try {
      const sql = `
        SELECT rs.*, ri.name as item_name
        FROM rare_sales rs
        LEFT JOIN rare_items ri ON rs.item_id = ri.id
        WHERE rs.id = ?
      `

      const rows = await this.db.query(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        item_id: row.item_id,
        buyer_username: row.buyer_username,
        buyer_id: row.buyer_id,
        seller_username: row.seller_username,
        seller_id: row.seller_id,
        price: parseFloat(row.price),
        sale_date: new Date(row.sale_date),
        transaction_id: row.transaction_id,
        notes: row.notes
      }
    } catch (error) {
      Logger.error('Erro ao buscar venda:', error)
      return null
    }
  }

  /**
   * Obter estatísticas dos raros
   */
  async getRaresStats(): Promise<{
    total_items: number
    active_items: number
    total_sales: number
    total_revenue: number
    items_by_type: Record<string, number>
    items_by_rarity: Record<number, number>
    recent_sales: RareSale[]
  }> {
    try {
      // Contagens básicas
      const [totalItemsResult] = await this.db.query('SELECT COUNT(*) as count FROM rare_items') as any[]
      const [activeItemsResult] = await this.db.query('SELECT COUNT(*) as count FROM rare_items WHERE is_active = TRUE') as any[]
      const [totalSalesResult] = await this.db.query('SELECT COUNT(*) as count FROM rare_sales') as any[]
      const [totalRevenueResult] = await this.db.query('SELECT SUM(price) as revenue FROM rare_sales') as any[]

      // Por tipo
      const typeResult = await this.db.query('SELECT type, COUNT(*) as count FROM rare_items GROUP BY type') as any[]
      const itemsByType: Record<string, number> = {}
      typeResult.forEach((row: any) => {
        itemsByType[row.type] = row.count
      })

      // Por raridade
      const rarityResult = await this.db.query('SELECT rarity_level, COUNT(*) as count FROM rare_items GROUP BY rarity_level') as any[]
      const itemsByRarity: Record<number, number> = {}
      rarityResult.forEach((row: any) => {
        itemsByRarity[row.rarity_level] = row.count
      })

      // Vendas recentes
      const recentSales = await this.findAllSales(10, 0)

      return {
        total_items: totalItemsResult.count || 0,
        active_items: activeItemsResult.count || 0,
        total_sales: totalSalesResult.count || 0,
        total_revenue: parseFloat(totalRevenueResult.revenue || 0),
        items_by_type: itemsByType,
        items_by_rarity: itemsByRarity,
        recent_sales: recentSales
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas dos raros:', error)
      return {
        total_items: 0,
        active_items: 0,
        total_sales: 0,
        total_revenue: 0,
        items_by_type: {},
        items_by_rarity: {},
        recent_sales: []
      }
    }
  }

  /**
   * Buscar itens por tipo
   */
  async findByType(type: string): Promise<RareItem[]> {
    try {
      const sql = `
        SELECT ri.*, u.username as added_by_username
        FROM rare_items ri
        LEFT JOIN administrators u ON ri.added_by = u.id
        WHERE ri.type = ? AND ri.is_active = TRUE
        ORDER BY ri.created_at DESC
      `

      const rows = await this.db.query(sql, [type])

      return rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        image: row.image,
        type: row.type,
        rarity_level: row.rarity_level,
        value: parseFloat(row.value),
        is_limited: row.is_limited === 1,
        limited_count: row.limited_count,
        is_active: row.is_active === 1,
        added_by: row.added_by,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))
    } catch (error) {
      Logger.error('Erro ao buscar itens por tipo:', error)
      return []
    }
  }

  /**
   * Buscar itens por nível de raridade
   */
  async findByRarityLevel(rarityLevel: number): Promise<RareItem[]> {
    try {
      const sql = `
        SELECT ri.*, u.username as added_by_username
        FROM rare_items ri
        LEFT JOIN administrators u ON ri.added_by = u.id
        WHERE ri.rarity_level = ? AND ri.is_active = TRUE
        ORDER BY ri.created_at DESC
      `

      const rows = await this.db.query(sql, [rarityLevel])

      return rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        image: row.image,
        type: row.type,
        rarity_level: row.rarity_level,
        value: parseFloat(row.value),
        is_limited: row.is_limited === 1,
        limited_count: row.limited_count,
        is_active: row.is_active === 1,
        added_by: row.added_by,
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))
    } catch (error) {
      Logger.error('Erro ao buscar itens por raridade:', error)
      return []
    }
  }

  /**
   * Obter histórico de vendas de um item
   */
  async getItemSaleHistory(itemId: number): Promise<RareSale[]> {
    try {
      const sql = `
        SELECT rs.*, ri.name as item_name
        FROM rare_sales rs
        LEFT JOIN rare_items ri ON rs.item_id = ri.id
        WHERE rs.item_id = ?
        ORDER BY rs.sale_date DESC
      `

      const rows = await this.db.query(sql, [itemId])

      return rows.map(row => ({
        id: row.id,
        item_id: row.item_id,
        buyer_username: row.buyer_username,
        buyer_id: row.buyer_id,
        seller_username: row.seller_username,
        seller_id: row.seller_id,
        price: parseFloat(row.price),
        sale_date: new Date(row.sale_date),
        transaction_id: row.transaction_id,
        notes: row.notes
      }))
    } catch (error) {
      Logger.error('Erro ao obter histórico de vendas:', error)
      return []
    }
  }

  /**
   * Calcular valor médio de vendas de um item
   */
  async getAverageSalePrice(itemId: number): Promise<number> {
    try {
      const sql = 'SELECT AVG(price) as average FROM rare_sales WHERE item_id = ?'
      const rows = await this.db.query(sql, [itemId]) as any[]

      return parseFloat(rows[0].average || 0)
    } catch (error) {
      Logger.error('Erro ao calcular preço médio:', error)
      return 0
    }
  }
}
