import { Request, Response } from 'express'
import { CMSService } from '@/services/CMSService'
import { LogService } from '@/services/LogService'
import { Logger } from '@/utils/logger'
import multer from 'multer'
import path from 'path'
import fs from 'fs/promises'

export class CMSController {
  private cmsService: CMSService
  private logService: LogService

  constructor() {
    this.cmsService = new CMSService()
    this.logService = new LogService()
  }

  // Configuração do multer para upload de arquivos CMS
  private upload = multer({
    storage: multer.diskStorage({
      destination: async (req, file, cb) => {
        const uploadDir = path.join(process.cwd(), 'uploads', 'cms')
        try {
          await fs.mkdir(uploadDir, { recursive: true })
          cb(null, uploadDir)
        } catch (error) {
          cb(error as any, uploadDir)
        }
      },
      filename: (req, file, cb) => {
        const uniqueName = `${Date.now()}-${file.originalname}`
        cb(null, uniqueName)
      }
    }),
    fileFilter: (req, file, cb) => {
      // Aceitar apenas arquivos ZIP
      if (file.mimetype === 'application/zip' || file.mimetype === 'application/x-zip-compressed') {
        cb(null, true)
      } else {
        cb(new Error('Apenas arquivos ZIP são permitidos') as any, false)
      }
    },
    limits: {
      fileSize: 100 * 1024 * 1024 // 100MB
    }
  })

  /**
   * Lista todas as CMS
   */
  async index(req: Request, res: Response) {
    try {
      const cms = await this.cmsService.findAll()

      res.json({
        success: true,
        data: cms
      })
    } catch (error) {
      Logger.error('Erro ao listar CMS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Busca CMS por ID
   */
  async show(req: Request, res: Response) {
    try {
      const { id } = req.params
      const cmsId = parseInt(id)

      if (isNaN(cmsId)) {
        res.status(400).json({
          success: false,
          message: 'ID inválido'
        })
        return
      }

      const cms = await this.cmsService.findById(cmsId)

      if (!cms) {
        res.status(404).json({
          success: false,
          message: 'CMS não encontrada'
        })
        return
      }

      res.json({
        success: true,
        data: cms
      })
    } catch (error) {
      Logger.error('Erro ao buscar CMS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Cria uma nova CMS
   */
  async store(req: Request, res: Response) {
    try {
      const {
        nome,
        nome_arquivo,
        print1,
        print2,
        print3,
        plano_minimo,
        config_path,
        config_content,
        runComposerInstall
      } = req.body

      Logger.info('CMS create request', {
        nome,
        nome_arquivo,
        runComposerInstall,
        hasFile: !!req.file
      })

      // Validações básicas
      if (!nome || !nome_arquivo || !plano_minimo || !config_path || !config_content) {
        res.status(400).json({
          success: false,
          message: 'Campos obrigatórios não preenchidos'
        })
        return
      }

      // Verificar se arquivo foi enviado
      if (!req.file) {
        res.status(400).json({
          success: false,
          message: 'Arquivo da CMS é obrigatório'
        })
      }

      const cmsData = {
        nome,
        nome_arquivo,
        print1: print1 || undefined,
        print2: print2 || undefined,
        print3: print3 || undefined,
        plano_minimo,
        arquivo_path: req.file.filename,
        config_path,
        config_content,
        runComposerInstall: runComposerInstall === 'true' || runComposerInstall === true
      }

      const cms = await this.cmsService.create(cmsData)

      Logger.info(`CMS created successfully: ${cms.nome} (ID: ${cms.id})`)

      // Registrar log de auditoria
      const adminId = (req as any).user?.id || 1
      await this.logService.logAdminAction(
        adminId,
        'CMS_CREATED',
        `CMS "${cms.nome}" criada com sucesso`,
        cms.id,
        undefined
      )

      res.status(201).json({
        success: true,
        message: 'CMS criada com sucesso',
        data: cms
      })
    } catch (error) {
      Logger.error('Erro ao criar CMS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Atualiza uma CMS
   */
  async update(req: Request, res: Response) {
    try {
      const { id } = req.params
      const cmsId = parseInt(id)

      Logger.info(`CMS update request: ID ${cmsId}`, { body: req.body })

      if (isNaN(cmsId)) {
        res.status(400).json({
          success: false,
          message: 'ID inválido'
        })
        return
      }

      const updateData: any = {}

      const allowedFields = [
        'nome', 'nome_arquivo', 'versao', 'tamanho', 'status',
        'print1', 'print2', 'print3', 'plano_minimo', 'config_path',
        'config_content', 'is_active', 'runComposerInstall'
      ]

      allowedFields.forEach(field => {
        if (req.body[field] !== undefined) {
          updateData[field] = req.body[field]
        }
      })

      // Se um novo arquivo foi enviado, atualizar o arquivo_path
      if (req.file) {
        updateData.arquivo_path = req.file.filename

        // Remover arquivo antigo se existir
        const oldCms = await this.cmsService.findById(cmsId)
        if (oldCms && oldCms.arquivo_path) {
          try {
            const oldFilePath = path.join(process.cwd(), 'uploads', 'cms', oldCms.arquivo_path)
            await fs.unlink(oldFilePath)
          } catch (error) {
            Logger.warn('Erro ao remover arquivo antigo:', error)
          }
        }
      }

      const cms = await this.cmsService.update(cmsId, updateData)

      Logger.info(`CMS updated in service: ${cmsId}`, { updateData, cms: cms ? 'found' : 'not found' })

      if (!cms) {
        res.status(404).json({
          success: false,
          message: 'CMS não encontrada'
        })
        return
      }

      Logger.info(`CMS update successful: ${cmsId}`)

      // Registrar log de auditoria
      const adminId = (req as any).user?.id || 1
      await this.logService.logAdminAction(
        adminId,
        'CMS_UPDATED',
        `CMS "${cms.nome}" foi atualizada`,
        cms.id,
        undefined
      )

      res.json({
        success: true,
        message: 'CMS atualizada com sucesso',
        data: cms
      })
    } catch (error) {
      Logger.error('Erro ao atualizar CMS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Remove uma CMS
   */
  async destroy(req: Request, res: Response) {
    try {
      const { id } = req.params
      const cmsId = parseInt(id)

      if (isNaN(cmsId)) {
        res.status(400).json({
          success: false,
          message: 'ID inválido'
        })
        return
      }

      // Buscar CMS antes de deletar para remover arquivo
      const cms = await this.cmsService.findById(cmsId)
      if (cms && cms.arquivo_path) {
        try {
          const filePath = path.join(process.cwd(), 'uploads', 'cms', cms.arquivo_path)
          await fs.unlink(filePath)
        } catch (error) {
          Logger.warn('Erro ao remover arquivo da CMS:', error)
        }
      }

      const deleted = await this.cmsService.delete(cmsId)

      if (!deleted) {
        res.status(404).json({
          success: false,
          message: 'CMS não encontrada'
        })
        return
      }

      // Registrar log de auditoria (usar dados da CMS que foi buscada antes)
      const adminId = (req as any).user?.id || 1
      await this.logService.logAdminAction(
        adminId,
        'CMS_DELETED',
        `CMS "${cms?.nome || 'Desconhecida'}" foi removida`,
        cmsId,
        undefined
      )

      res.json({
        success: true,
        message: 'CMS removida com sucesso'
      })
    } catch (error) {
      Logger.error('Erro ao remover CMS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Define uma CMS como padrão
   */
  async setDefault(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const cmsId = parseInt(id)

      if (isNaN(cmsId)) {
        res.status(400).json({
          success: false,
          message: 'ID inválido'
        })
        return
      }

      // Verificar se a CMS existe
      const cms = await this.cmsService.findById(cmsId)
      if (!cms) {
        res.status(404).json({
          success: false,
          message: 'CMS não encontrada'
        })
        return
      }

      // Definir como padrão
      await this.cmsService.setAsDefault(cmsId)

      // Registrar log de auditoria
      const adminId = (req as any).user?.id || 1
      await this.logService.logAdminAction(
        adminId,
        'CMS_SET_DEFAULT',
        `CMS "${cms.nome}" definida como padrão`,
        cms.id,
        undefined
      )

      res.json({
        success: true,
        message: `CMS "${cms.nome}" definida como padrão com sucesso`
      })
    } catch (error) {
      Logger.error('Erro ao definir CMS como padrão:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Download de arquivo CMS
   */
  async download(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const cmsId = parseInt(id)

      if (isNaN(cmsId)) {
        res.status(400).json({
          success: false,
          message: 'ID da CMS inválido'
        })
        return
      }

      // Buscar CMS no banco
      const cms = await this.cmsService.findById(cmsId)
      if (!cms) {
        res.status(404).json({
          success: false,
          message: 'CMS não encontrada'
        })
        return
      }

      // Verificar se o arquivo existe
      const filePath = path.join(process.cwd(), 'uploads', 'cms', cms.nome_arquivo)
      try {
        await fs.access(filePath)
      } catch (error) {
        res.status(404).json({
          success: false,
          message: 'Arquivo da CMS não encontrado'
        })
        return
      }

      // Registrar log de auditoria
      await this.logService.logAdminAction(
        (req as any).user?.id || 1,
        'CMS_DOWNLOADED',
        `CMS "${cms.nome}" foi baixada`,
        cmsId,
        'low'
      )

      // Enviar arquivo para download
      res.download(filePath, cms.nome_arquivo, (err) => {
        if (err) {
          Logger.error('Erro ao fazer download do arquivo CMS:', err)
          // Não enviar resposta aqui pois headers já foram enviados
        }
      })

    } catch (error) {
      Logger.error('Erro ao fazer download da CMS:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Upload de arquivo CMS (middleware)
   */
  uploadFile() {
    return this.upload.single('arquivo')
  }

  /**
   * Busca CMS por tipo e plano
   */
  async findByTypeAndPlan(req: Request, res: Response) {
    try {
      const { tipo, planoMinimo } = req.query

      if (!tipo || !planoMinimo) {
        res.status(400).json({
          success: false,
          message: 'Tipo e plano mínimo são obrigatórios'
        })
      }

      const cms = await this.cmsService.findByTypeAndPlan(tipo as string, planoMinimo as string)

      res.json({
        success: true,
        data: cms
      })
    } catch (error) {
      Logger.error('Erro ao buscar CMS por tipo e plano:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }
}
