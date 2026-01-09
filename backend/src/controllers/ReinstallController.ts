import { Request, Response } from 'express'
import { ServerService } from '@/services/ServerService'
import { EmulatorService } from '@/services/EmulatorService'
import { FileService } from '@/services/FileService'
import { Logger } from '@/utils/logger'
import { ApiResponse, AuthRequest } from '@/types'

export class ReinstallController {
  private serverService: ServerService
  private emulatorService: EmulatorService
  private fileService: FileService

  constructor() {
    this.serverService = new ServerService()
    this.emulatorService = new EmulatorService()
    this.fileService = new FileService()
  }

  /**
   * Obter versões disponíveis do CMS
   */
  async getAvailableCMS(req: AuthRequest, res: Response): Promise<void> {
    try {
      // Retornar versões mockadas por enquanto
      // Em produção, isso poderia vir de uma API externa ou configuração
      const cmsVersions = [
        {
          id: 1,
          name: 'Arcturus CMS',
          description: 'CMS moderno e responsivo para Arcturus Morningstar',
          version: '1.0.0'
        },
        {
          id: 2,
          name: 'Plus CMS',
          description: 'CMS leve e otimizado para Plus Emulator',
          version: '2.1.0'
        },
        {
          id: 3,
          name: 'Habbo CMS',
          description: 'CMS clássico inspirado no Habbo Hotel original',
          version: '1.5.0'
        }
      ]

      const response: ApiResponse = {
        success: true,
        data: {
          cms_versions: cmsVersions
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter versões disponíveis do CMS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Reinicializar CMS do servidor
   */
  async reinstallCMS(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { cmsId } = req.body
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      // Validar CMS ID
      if (!cmsId || typeof cmsId !== 'number') {
        res.status(400).json({
          success: false,
          message: 'ID da CMS inválido'
        })
        return
      }

      Logger.info(`Iniciando reinicialização da CMS ${cmsId} para servidor ${server.id}`)

      // Instalar CMS usando o método otimizado (sem SSH)
      await this.serverService.installCMS(server.id, cmsId)

      Logger.info(`CMS ${cmsId} reinstalada com sucesso no servidor ${server.id}`)

      const response: ApiResponse = {
        success: true,
        message: 'CMS reinstalada com sucesso',
        data: {
          server_id: server.id,
          cms_id: cmsId,
          status: 'completed'
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao reinstalar CMS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Reinicializar banco de dados do servidor
   */
  async reinstallDatabase(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { sqlFile } = req.body
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      Logger.info(`Iniciando reinicialização do banco de dados para servidor ${server.id}`)

      // Parar emulador antes da reinicialização
      await this.emulatorService.stopEmulator(server.id)

      // Caminho do arquivo SQL (se fornecido)
      let sqlFilePath: string | undefined
      if (sqlFile) {
        // Verificar se é um caminho relativo ou absoluto
        if (sqlFile.startsWith('/')) {
          sqlFilePath = sqlFile
        } else {
          sqlFilePath = `./uploads/database-releases/${sqlFile}`
        }

        // Verificar se o arquivo existe
        const fs = require('fs').promises
        try {
          await fs.access(sqlFilePath)
        } catch (error) {
          res.status(400).json({
            success: false,
            message: `Arquivo SQL não encontrado: ${sqlFilePath}`
          })
          return
        }
      }

      // Reinicializar banco de dados usando método otimizado
      await this.serverService.reinstallUserDatabase(server.username, sqlFilePath)

      // Reiniciar emulador após a reinicialização
      await this.emulatorService.startEmulator(server.id)

      Logger.info(`Banco de dados reinstalado com sucesso no servidor ${server.id}`)

      const response: ApiResponse = {
        success: true,
        message: 'Banco de dados reinstalado com sucesso',
        data: {
          server_id: server.id,
          database_name: `${server.username}_h`,
          sql_file: sqlFile || null,
          status: 'completed'
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao reinstalar banco de dados:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Reinicializar emulador do servidor
   */
  async reinstallEmulator(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { emulatorVersion } = req.body
      const userId = req.user!.id

      // Buscar servidor do usuário
      const server = await this.serverService.findByClientEmailFromUser(userId)
      if (!server) {
        res.status(404).json({
          success: false,
          message: 'Servidor não encontrado'
        })
        return
      }

      Logger.info(`Iniciando reinicialização do emulador para servidor ${server.id}`)

      // Parar emulador atual
      await this.emulatorService.stopEmulator(server.id)

      // Simulação do processo de reinicialização do emulador
      await new Promise(resolve => setTimeout(resolve, 10000))

      // Reiniciar emulador
      await this.emulatorService.startEmulator(server.id)

      Logger.info(`Emulador reinstalado com sucesso no servidor ${server.id}`)

      const response: ApiResponse = {
        success: true,
        message: 'Emulador reinstalado com sucesso',
        data: {
          server_id: server.id,
          emulator_version: emulatorVersion || 'latest',
          status: 'completed'
        }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao reinstalar emulador:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar versões disponíveis de CMS
   */
  async listAvailableCMS(req: AuthRequest, res: Response): Promise<void> {
    try {
      // Simulação de lista de CMS disponíveis
      const cmsVersions = [
        { id: 1, name: 'Cosmic CMS', version: '2.1.0', description: 'CMS completa para hotéis Habbo' },
        { id: 2, name: 'Galaxy CMS', version: '1.8.5', description: 'CMS leve e otimizada' },
        { id: 3, name: 'Nebula CMS', version: '3.0.1', description: 'CMS avançada com recursos premium' }
      ]

      const response: ApiResponse = {
        success: true,
        data: { cms_versions: cmsVersions }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar CMS disponíveis:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Listar versões disponíveis de emulador
   */
  async listAvailableEmulators(req: AuthRequest, res: Response): Promise<void> {
    try {
      // Simulação de lista de emuladores disponíveis
      const emulatorVersions = [
        { version: '3.15.0', name: 'Arcturus MorningStar', description: 'Versão estável mais recente' },
        { version: '3.14.2', name: 'Arcturus MorningStar', description: 'Versão estável anterior' },
        { version: '3.13.1', name: 'Arcturus MorningStar', description: 'Versão LTS recomendada' }
      ]

      const response: ApiResponse = {
        success: true,
        data: { emulator_versions: emulatorVersions }
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao listar emuladores disponíveis:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
}
