import * as net from 'net'
import { Logger } from '../utils/logger'
import Database from '../config/database'
import { config } from '../config'

export class PHBSocketService {
  private db = Database.getInstance()

  /**
   * Envia mensagem via socket para o emulador
   */
  async sendMessage(message: string, serverId?: number): Promise<string | false> {
    return new Promise(async (resolve) => {
      try {
        let servicePort: number
        let address: string

        if (serverId) {
          // Para servidor específico
          const sql = 'SELECT porta_mus FROM servidores WHERE id = ?'
          const rows = await this.db.query(sql, [serverId]) as any[]

          if (rows.length === 0) {
            resolve(false)
            return
          }

          servicePort = rows[0].porta_mus
          address = '127.0.0.1' // Local para servidores específicos
        } else {
          // Para o servidor atual do usuário
          // Aqui você precisaria obter o contexto do usuário atual
          // Por enquanto, assumimos que é passado o serverId
          resolve(false)
          return
        }

        const client = new net.Socket()

        client.connect(servicePort, address, () => {
          Logger.info(`Conectado ao emulador ${address}:${servicePort}`)
          client.write(message)
        })

        client.on('data', (data) => {
          const response = data.toString()
          Logger.info('Resposta do emulador:', response)
          client.destroy()
          resolve(response)
        })

        client.on('error', (error) => {
          Logger.error('Erro na conexão socket:', error)
          resolve(false)
        })

        client.on('timeout', () => {
          Logger.error('Timeout na conexão socket')
          client.destroy()
          resolve(false)
        })

        // Timeout de 5 segundos
        client.setTimeout(5000)

      } catch (error) {
        Logger.error('Erro ao enviar mensagem via socket:', error)
        resolve(false)
      }
    })
  }

  /**
   * Envia mensagem para um hotel específico
   */
  async sendMessageToHotel(message: string, hotelId: number): Promise<string | false> {
    return this.sendMessage(message, hotelId)
  }

  /**
   * Comando para parar o emulador
   */
  async stopEmulator(hotelId: number): Promise<boolean> {
    const response = await this.sendMessageToHotel('stop', hotelId)
    return response !== false
  }

  /**
   * Comando para reiniciar o emulador
   */
  async restartEmulator(hotelId: number): Promise<boolean> {
    const response = await this.sendMessageToHotel('restart', hotelId)
    return response !== false
  }

  /**
   * Comando para obter status do emulador
   */
  async getEmulatorStatus(hotelId: number): Promise<string | false> {
    return await this.sendMessageToHotel('status', hotelId)
  }

  /**
   * Verifica se o emulador está respondendo
   */
  async checkEmulatorConnection(hotelId: number): Promise<boolean> {
    const response = await this.getEmulatorStatus(hotelId)
    return response !== false && response !== 'offline'
  }

  /**
   * Envia comando personalizado para o emulador
   */
  async sendCustomCommand(hotelId: number, command: string): Promise<string | false> {
    return await this.sendMessageToHotel(command, hotelId)
  }

  /**
   * Comando para alertar usuários no hotel
   */
  async sendHotelAlert(hotelId: number, message: string, username?: string): Promise<boolean> {
    const command = username
      ? `alert_user ${username} ${message}`
      : `alert_hotel ${message}`

    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para dar créditos a um usuário
   */
  async giveCredits(hotelId: number, username: string, amount: number): Promise<boolean> {
    const command = `give_credits ${username} ${amount}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para dar duckets a um usuário
   */
  async giveDuckets(hotelId: number, username: string, amount: number): Promise<boolean> {
    const command = `give_duckets ${username} ${amount}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para dar diamonds a um usuário
   */
  async giveDiamonds(hotelId: number, username: string, amount: number): Promise<boolean> {
    const command = `give_diamonds ${username} ${amount}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para banir usuário
   */
  async banUser(hotelId: number, username: string, reason: string, hours: number): Promise<boolean> {
    const command = `ban_user ${username} ${reason} ${hours}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para desbanir usuário
   */
  async unbanUser(hotelId: number, username: string): Promise<boolean> {
    const command = `unban_user ${username}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para kickar usuário
   */
  async kickUser(hotelId: number, username: string, reason?: string): Promise<boolean> {
    const command = reason ? `kick_user ${username} ${reason}` : `kick_user ${username}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para atualizar motd (mensagem do dia)
   */
  async updateMOTD(hotelId: number, message: string): Promise<boolean> {
    const command = `update_motd ${message}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para executar manutenção no hotel
   */
  async setMaintenance(hotelId: number, enabled: boolean): Promise<boolean> {
    const command = `maintenance ${enabled ? 'on' : 'off'}`
    const response = await this.sendMessageToHotel(command, hotelId)
    return response !== false
  }

  /**
   * Comando para atualizar configurações do emulador
   */
  async reloadConfig(hotelId: number): Promise<boolean> {
    const response = await this.sendMessageToHotel('reload_config', hotelId)
    return response !== false
  }

  /**
   * Comando para obter estatísticas do hotel
   */
  async getHotelStats(hotelId: number): Promise<any | false> {
    const response = await this.sendMessageToHotel('stats', hotelId)

    if (response === false) {
      return false
    }

    try {
      // Assumindo que o emulador retorna JSON
      return JSON.parse(response as string)
    } catch (error) {
      Logger.error('Erro ao parsear estatísticas:', error)
      return false
    }
  }

  /**
   * Comando para executar housekeeping (limpeza)
   */
  async runHousekeeping(hotelId: number): Promise<boolean> {
    const response = await this.sendMessageToHotel('housekeeping', hotelId)
    return response !== false
  }
}
