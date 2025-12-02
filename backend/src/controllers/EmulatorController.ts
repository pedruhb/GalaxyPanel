import { Request, Response } from 'express'
import { EmulatorService } from '../services/EmulatorService'
import { Logger } from '../utils/logger'
import { ApiResponse } from '../types'

export class EmulatorController {
  private emulatorService: EmulatorService

  constructor() {
    this.emulatorService = new EmulatorService()
  }

  /**
   * Lista todas as instâncias de emulador
   */
  async index(req: Request, res: Response): Promise<void> {
    try {
      const instances = await this.emulatorService.findAll()

      const response: ApiResponse = {
        success: true,
        data: instances
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar instâncias de emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Busca instância por servidor ID
   */
  async show(req: Request, res: Response): Promise<void> {
    try {
      const { serverId } = req.params
      const serverIdNum = parseInt(serverId)

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const instance = await this.emulatorService.findByServerId(serverIdNum)

      if (!instance) {
        res.status(404).json({
          success: false,
          message: 'Instância de emulador não encontrada'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        data: instance
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar instância de emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Cria uma nova instância de emulador
   */
  async store(req: Request, res: Response): Promise<void> {
    try {
      const { serverId, username } = req.body

      if (!serverId || !username) {
        res.status(400).json({
          success: false,
          message: 'Servidor ID e username são obrigatórios'
        })
        return
      }

      const instance = await this.emulatorService.createInstance(serverId, username)

      const response: ApiResponse = {
        success: true,
        message: 'Instância de emulador criada com sucesso',
        data: instance
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('Erro ao criar instância de emulador:', error)
      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Inicia o emulador
   */
  async start(req: Request, res: Response): Promise<void> {
    try {
      const { serverId } = req.params
      const serverIdNum = parseInt(serverId)

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const instance = await this.emulatorService.findByServerId(serverIdNum)

      if (!instance) {
        res.status(404).json({
          success: false,
          message: 'Instância de emulador não encontrada'
        })
        return
      }

      const success = await this.emulatorService.startEmulator(instance)

      if (success) {
        const response: ApiResponse = {
          success: true,
          message: 'Emulador iniciado com sucesso'
        }
        res.json(response)
      } else {
        res.status(500).json({
          success: false,
          message: 'Falha ao iniciar emulador'
        })
      }
    } catch (error) {
      Logger.error('Erro ao iniciar emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Para o emulador
   */
  async stop(req: Request, res: Response): Promise<void> {
    try {
      const { serverId } = req.params
      const serverIdNum = parseInt(serverId)

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const instance = await this.emulatorService.findByServerId(serverIdNum)

      if (!instance) {
        res.status(404).json({
          success: false,
          message: 'Instância de emulador não encontrada'
        })
        return
      }

      const success = await this.emulatorService.stopEmulator(instance)

      if (success) {
        const response: ApiResponse = {
          success: true,
          message: 'Emulador parado com sucesso'
        }
        res.json(response)
      } else {
        res.status(500).json({
          success: false,
          message: 'Falha ao parar emulador'
        })
      }
    } catch (error) {
      Logger.error('Erro ao parar emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Reinicia o emulador
   */
  async restart(req: Request, res: Response): Promise<void> {
    try {
      const { serverId } = req.params
      const serverIdNum = parseInt(serverId)

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const instance = await this.emulatorService.findByServerId(serverIdNum)

      if (!instance) {
        res.status(404).json({
          success: false,
          message: 'Instância de emulador não encontrada'
        })
        return
      }

      const success = await this.emulatorService.restartEmulator(instance)

      if (success) {
        const response: ApiResponse = {
          success: true,
          message: 'Emulador reiniciado com sucesso'
        }
        res.json(response)
      } else {
        res.status(500).json({
          success: false,
          message: 'Falha ao reiniciar emulador'
        })
      }
    } catch (error) {
      Logger.error('Erro ao reiniciar emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obtém status do emulador
   */
  async status(req: Request, res: Response): Promise<void> {
    try {
      const { serverId } = req.params
      const serverIdNum = parseInt(serverId)

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const instance = await this.emulatorService.findByServerId(serverIdNum)

      if (!instance) {
        res.status(404).json({
          success: false,
          message: 'Instância de emulador não encontrada'
        })
        return
      }

      const status = await this.emulatorService.getStatus(instance)

      const response: ApiResponse = {
        success: true,
        data: { status }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter status do emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obtém logs do emulador
   */
  async logs(req: Request, res: Response): Promise<void> {
    try {
      const { serverId } = req.params
      const serverIdNum = parseInt(serverId)
      const lines = parseInt(req.query.lines as string) || 100

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const instance = await this.emulatorService.findByServerId(serverIdNum)

      if (!instance) {
        res.status(404).json({
          success: false,
          message: 'Instância de emulador não encontrada'
        })
        return
      }

      const logs = await this.emulatorService.getLogs(instance, lines)

      const response: ApiResponse = {
        success: true,
        data: { logs }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter logs do emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Envia comando para o emulador
   */
  async command(req: Request, res: Response): Promise<void> {
    try {
      const { serverId } = req.params
      const { command } = req.body
      const serverIdNum = parseInt(serverId)

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      if (!command || typeof command !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Comando é obrigatório'
        })
        return
      }

      const instance = await this.emulatorService.findByServerId(serverIdNum)

      if (!instance) {
        res.status(404).json({
          success: false,
          message: 'Instância de emulador não encontrada'
        })
        return
      }

      const success = await this.emulatorService.sendCommand(instance, command)

      if (success) {
        const response: ApiResponse = {
          success: true,
          message: 'Comando enviado com sucesso'
        }
        res.json(response)
      } else {
        res.status(500).json({
          success: false,
          message: 'Falha ao enviar comando'
        })
      }
    } catch (error) {
      Logger.error('Erro ao enviar comando para emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Lista plugins do emulador
   */
  async plugins(req: Request, res: Response): Promise<void> {
    try {
      const { serverId } = req.params
      const serverIdNum = parseInt(serverId)

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const instance = await this.emulatorService.findByServerId(serverIdNum)

      if (!instance) {
        res.status(404).json({
          success: false,
          message: 'Instância de emulador não encontrada'
        })
        return
      }

      const plugins = await this.emulatorService.listPlugins(instance)

      const response: ApiResponse = {
        success: true,
        data: { plugins }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar plugins:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Remove instância de emulador
   */
  async destroy(req: Request, res: Response): Promise<void> {
    try {
      const { serverId } = req.params
      const serverIdNum = parseInt(serverId)

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const instance = await this.emulatorService.findByServerId(serverIdNum)

      if (!instance) {
        res.status(404).json({
          success: false,
          message: 'Instância de emulador não encontrada'
        })
        return
      }

      const success = await this.emulatorService.removeInstance(instance)

      if (success) {
        const response: ApiResponse = {
          success: true,
          message: 'Instância de emulador removida com sucesso'
        }
        res.json(response)
      } else {
        res.status(500).json({
          success: false,
          message: 'Falha ao remover instância de emulador'
        })
      }
    } catch (error) {
      Logger.error('Erro ao remover instância de emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
}
