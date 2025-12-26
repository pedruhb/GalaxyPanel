import Database from '@/config/database'
import { Logger } from '@/utils/logger'

export class PortService {
  private db = Database.getInstance()

  /**
   * Obtém próxima porta TCP disponível
   */
  async getNextTcpPort(): Promise<number> {
    try {
      const sql = 'SELECT tcp_port FROM servers ORDER BY tcp_port DESC LIMIT 1'
      const rows = await this.db.queryPanel(sql) as any[]

      const lastPort = rows.length > 0 ? rows[0].tcp_port : 3499
      return lastPort + 3
    } catch (error) {
      Logger.error('Erro ao obter próxima porta TCP:', error)
      return 3500
    }
  }

  /**
   * Obtém próxima porta MUS disponível
   */
  async getNextMusPort(): Promise<number> {
    try {
      const sql = 'SELECT mus_port FROM servers ORDER BY mus_port DESC LIMIT 1'
      const rows = await this.db.queryPanel(sql) as any[]

      const lastPort = rows.length > 0 ? rows[0].mus_port : 3500
      return lastPort + 3
    } catch (error) {
      Logger.error('Erro ao obter próxima porta MUS:', error)
      return 3501
    }
  }

  /**
   * Obtém próxima porta Nitro disponível
   */
  async getNextNitroPort(): Promise<number> {
    try {
      const sql = 'SELECT nitro_port FROM servers ORDER BY nitro_port DESC LIMIT 1'
      const rows = await this.db.queryPanel(sql) as any[]

      const lastPort = rows.length > 0 ? rows[0].nitro_port : 3501
      return lastPort + 3
    } catch (error) {
      Logger.error('Erro ao obter próxima porta Nitro:', error)
      return 3502
    }
  }
}
