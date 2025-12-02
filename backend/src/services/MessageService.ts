import Database from '@/config/database'
import { Logger } from '@/utils/logger'

export interface Message {
  id: number
  title: string
  content: string
  target: 'resellers' | 'servers' | 'all'
  active: boolean
  created_by: number
  created_at: Date
  updated_at: Date
}

export interface CreateMessageData {
  title: string
  content: string
  target: 'resellers' | 'servers' | 'all'
  active: boolean
  created_by: number
}

export interface UpdateMessageData {
  title?: string
  content?: string
  target?: 'resellers' | 'servers' | 'all'
  active?: boolean
}

export class MessageService {
  private db = Database.getInstance()

  /**
   * Buscar mensagens com paginação
   */
  async getMessages(page: number = 1, limit: number = 25, target?: string): Promise<{
    messages: Message[]
    pagination: {
      page: number
      limit: number
      total: number
      pages: number
      has_next: boolean
      has_prev: boolean
    }
  }> {
    try {
      const offset = (page - 1) * limit

      // Construir query base
      let whereClause = ''
      let params: any[] = []

      if (target && target !== 'all') {
        whereClause = 'WHERE target = ?'
        params.push(target)
      }

      // DEBUG: Testar query simples primeiro
      const [testResult] = await this.db.query('SELECT COUNT(*) as total FROM admin_messages')
      console.log('DEBUG: Total messages in DB:', (testResult as any)[0].total)

      // Contar total
      const [countResult] = await this.db.query(
        `SELECT COUNT(*) as total FROM admin_messages ${whereClause}`,
        params
      )
      const total = (countResult as any)[0].total
      console.log('DEBUG: Filtered count:', total, 'whereClause:', whereClause, 'params:', params)

      // Buscar mensagens
      const [messages] = await this.db.query(
        `SELECT * FROM admin_messages ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      )
      console.log('DEBUG: Messages found:', (messages as any[]).length)

      const totalPages = Math.ceil(total / limit)

      return {
        messages: (messages as any[]).map(msg => ({
          id: msg.id,
          title: msg.title,
          content: msg.content,
          target: msg.target,
          active: Boolean(msg.active),
          created_by: msg.created_by,
          created_at: new Date(msg.created_at),
          updated_at: new Date(msg.updated_at)
        })),
        pagination: {
          page,
          limit,
          total,
          pages: totalPages,
          has_next: page < totalPages,
          has_prev: page > 1
        }
      }
    } catch (error) {
      Logger.error('Erro ao buscar mensagens:', error)
      return {
        messages: [],
        pagination: {
          page,
          limit,
          total: 0,
          pages: 0,
          has_next: false,
          has_prev: false
        }
      }
    }
  }

  /**
   * Criar nova mensagem
   */
  async createMessage(data: CreateMessageData): Promise<Message> {
    try {
      const [result] = await this.db.query(
        `INSERT INTO admin_messages (title, content, target, active, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
        [data.title, data.content, data.target, data.active, data.created_by]
      )

      const insertId = (result as any).insertId

      // Buscar a mensagem criada
      const [messages] = await this.db.query(
        'SELECT * FROM admin_messages WHERE id = ?',
        [insertId]
      )

      const message = (messages as any[])[0]

      Logger.info(`Mensagem criada: ${message.title} (ID: ${message.id})`)

      return {
        id: message.id,
        title: message.title,
        content: message.content,
        target: message.target,
        active: Boolean(message.active),
        created_by: message.created_by,
        created_at: new Date(message.created_at),
        updated_at: new Date(message.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao criar mensagem:', error)
      throw error
    }
  }

  /**
   * Atualizar mensagem
   */
  async updateMessage(id: number, data: UpdateMessageData): Promise<Message | null> {
    try {
      const updates: string[] = []
      const values: any[] = []

      if (data.title !== undefined) {
        updates.push('title = ?')
        values.push(data.title)
      }

      if (data.content !== undefined) {
        updates.push('content = ?')
        values.push(data.content)
      }

      if (data.target !== undefined) {
        updates.push('target = ?')
        values.push(data.target)
      }

      if (data.active !== undefined) {
        updates.push('active = ?')
        values.push(data.active)
      }

      if (updates.length === 0) {
        throw new Error('Nenhum campo para atualizar')
      }

      updates.push('updated_at = NOW()')
      values.push(id)

      await this.db.query(
        `UPDATE admin_messages SET ${updates.join(', ')} WHERE id = ?`,
        values
      )

      // Buscar mensagem atualizada
      const [messages] = await this.db.query(
        'SELECT * FROM admin_messages WHERE id = ?',
        [id]
      )

      if ((messages as any[]).length === 0) {
        return null
      }

      const message = (messages as any[])[0]

      Logger.info(`Mensagem atualizada: ${message.title} (ID: ${message.id})`)

      return {
        id: message.id,
        title: message.title,
        content: message.content,
        target: message.target,
        active: Boolean(message.active),
        created_by: message.created_by,
        created_at: new Date(message.created_at),
        updated_at: new Date(message.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao atualizar mensagem:', error)
      throw error
    }
  }

  /**
   * Excluir mensagem
   */
  async deleteMessage(id: number): Promise<boolean> {
    try {
      const [result] = await this.db.query(
        'DELETE FROM admin_messages WHERE id = ?',
        [id]
      )

      const affectedRows = (result as any).affectedRows

      if (affectedRows > 0) {
        Logger.info(`Mensagem excluída (ID: ${id})`)
        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao excluir mensagem:', error)
      throw error
    }
  }

  /**
   * Ativar/desativar mensagem
   */
  async toggleMessageActive(id: number): Promise<Message | null> {
    try {
      // Primeiro buscar o status atual
      const [messages] = await this.db.query(
        'SELECT active FROM admin_messages WHERE id = ?',
        [id]
      )

      if ((messages as any[]).length === 0) {
        return null
      }

      const currentActive = Boolean((messages as any[])[0].active)
      const newActive = !currentActive

      // Atualizar status
      await this.db.query(
        'UPDATE admin_messages SET active = ?, updated_at = NOW() WHERE id = ?',
        [newActive, id]
      )

      // Buscar mensagem atualizada
      const [updatedMessages] = await this.db.query(
        'SELECT * FROM admin_messages WHERE id = ?',
        [id]
      )

      const message = (updatedMessages as any[])[0]

      Logger.info(`Mensagem ${newActive ? 'ativada' : 'desativada'}: ${message.title} (ID: ${message.id})`)

      return {
        id: message.id,
        title: message.title,
        content: message.content,
        target: message.target,
        active: Boolean(message.active),
        created_by: message.created_by,
        created_at: new Date(message.created_at),
        updated_at: new Date(message.updated_at)
      }
    } catch (error) {
      Logger.error('Erro ao alterar status da mensagem:', error)
      throw error
    }
  }
}
