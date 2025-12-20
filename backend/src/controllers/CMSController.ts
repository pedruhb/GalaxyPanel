import { Request, Response } from 'express'
import { CMSService } from '@/services/CMSService'
import { CMSCreateInput } from '@/models/CMS'
import { LogService } from '@/services/LogService'
import { Logger } from '@/utils/logger'
import multer from 'multer'
import path from 'path'
import fs from 'fs/promises'

// Tipagem para req.files quando usando fields()
interface UploadedFiles {
  file?: Express.Multer.File[]
  print1?: Express.Multer.File[]
  print2?: Express.Multer.File[]
  print3?: Express.Multer.File[]
  print4?: Express.Multer.File[]
  print5?: Express.Multer.File[]
  print6?: Express.Multer.File[]
  print7?: Express.Multer.File[]
  print8?: Express.Multer.File[]
  print9?: Express.Multer.File[]
  print10?: Express.Multer.File[]
}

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
      // Validação baseada no campo
      if (file.fieldname === 'file') {
        // Arquivo principal deve ser ZIP
        if (file.mimetype === 'application/zip' || file.mimetype === 'application/x-zip-compressed') {
          cb(null, true)
        } else {
          cb(new Error('Apenas arquivos ZIP são permitidos para o arquivo principal') as any, false)
        }
      } else if (file.fieldname.startsWith('print')) {
        // Screenshots devem ser imagens
        if (file.mimetype.startsWith('image/')) {
          cb(null, true)
        } else {
          cb(new Error('Apenas arquivos de imagem são permitidos para screenshots') as any, false)
        }
      } else {
        cb(new Error('Campo de arquivo não reconhecido') as any, false)
      }
    },
    limits: {
      fileSize: 500 * 1024 * 1024, // 500MB - suporta arquivos grandes de CMS
      fieldSize: 500 * 1024 * 1024, // 500MB para campos
      fields: 20, // Número máximo de campos (file + 10 prints + outros campos)
      files: 11 // Número máximo de arquivos (1 file + até 10 prints)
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
      console.log('🎯 BACKEND CMS: ===== INÍCIO STORE =====')
      console.log('🎯 BACKEND CMS: Headers:', req.headers)
      console.log('🎯 BACKEND CMS: Body fields:', Object.keys(req.body))
      const files = req.files as UploadedFiles
      console.log('🎯 BACKEND CMS: Files:', files ? Object.keys(files) : 'none')
      console.log('🎯 BACKEND CMS: Main file:', files?.file?.[0]?.originalname, files?.file?.[0]?.size, 'bytes')

      const {
        name,
        config_path,
        config_content,
        runComposerInstall,
        allowed_plans,
        version,
        description
      } = req.body

      console.log('🎯 BACKEND CMS: Dados extraídos do body:', {
        name,
        version,
        description,
        config_path,
        config_content_length: config_content?.length,
        runComposerInstall,
        allowed_plans,
        screenshots: files ? Object.keys(files).filter(key => key.startsWith('print')).length : 0
      })

      Logger.info('CMS create request', {
        name,
        runComposerInstall,
        hasFile: !!(files?.file?.[0]),
        allowed_plans_count: allowed_plans?.length || 0
      })

      // Validações básicas
      console.log('🎯 BACKEND CMS: Validando campos obrigatórios...')
      console.log('🎯 BACKEND CMS: name:', !!name, '- valor:', name)
      console.log('🎯 BACKEND CMS: config_path:', !!config_path, '- valor:', config_path)
      console.log('🎯 BACKEND CMS: config_content:', !!config_content, '- comprimento:', config_content?.length)
      console.log('🎯 BACKEND CMS: file presente:', !!(files?.file?.[0]))

      if (!name || !config_path || !config_content) {
        console.error('❌ BACKEND CMS: Falha na validação - campos obrigatórios faltando')
        res.status(400).json({
          success: false,
          message: 'Campos obrigatórios não preenchidos'
        })
        return
      }

      // Verificar se arquivo foi enviado
      if (!files?.file?.[0]) {
        res.status(400).json({
          success: false,
          message: 'Arquivo da CMS é obrigatório'
        })
        return
      }

      console.log('🎯 BACKEND CMS: Criando cmsData...')
      const screenshots: string[] = []
      if (files?.print1?.[0]?.filename) screenshots.push(files.print1[0].filename)
      if (files?.print2?.[0]?.filename) screenshots.push(files.print2[0].filename)
      if (files?.print3?.[0]?.filename) screenshots.push(files.print3[0].filename)
      if (files?.print4?.[0]?.filename) screenshots.push(files.print4[0].filename)
      if (files?.print5?.[0]?.filename) screenshots.push(files.print5[0].filename)
      if (files?.print6?.[0]?.filename) screenshots.push(files.print6[0].filename)
      if (files?.print7?.[0]?.filename) screenshots.push(files.print7[0].filename)
      if (files?.print8?.[0]?.filename) screenshots.push(files.print8[0].filename)
      if (files?.print9?.[0]?.filename) screenshots.push(files.print9[0].filename)
      if (files?.print10?.[0]?.filename) screenshots.push(files.print10[0].filename)

      const cmsData: CMSCreateInput = {
        name: name,
        filename: files.file[0].originalname,
        version: version || undefined,
        size: files.file[0].size,
        description: description || undefined,
        is_active: true,
        screenshots: screenshots.length > 0 ? screenshots : undefined,
        file_path: files.file[0].filename,
        config_path,
        config_content,
        run_composer_install: runComposerInstall === 'true' || runComposerInstall === true,
        allowed_plans: allowed_plans ? (typeof allowed_plans === 'string' ? JSON.parse(allowed_plans) : allowed_plans) : undefined
      }

      console.log('🎯 BACKEND CMS: cmsData criado:', {
        name: cmsData.name,
        filename: cmsData.filename,
        version: cmsData.version,
        size: cmsData.size,
        file_path: cmsData.file_path,
        run_composer_install: cmsData.run_composer_install,
        allowed_plans: cmsData.allowed_plans
      })

      console.log('🎯 BACKEND CMS: Chamando cmsService.create...')
      const cms = await this.cmsService.create(cmsData)
      console.log('🎯 BACKEND CMS: CMS criada com sucesso, ID:', cms.id)

      Logger.info(`CMS created successfully: ${cms.name} (ID: ${cms.id})`)

      // Registrar log de auditoria
      const adminId = (req as any).user?.id || 1
      await this.logService.logAdminAction(
        adminId,
        'CMS_CREATED',
        `CMS "${cms.name}" criada com sucesso`,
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
      console.log('🎯 BACKEND CMS: ===== INÍCIO UPDATE =====')
      console.log('🎯 BACKEND CMS: Params:', req.params)
      console.log('🎯 BACKEND CMS: Body fields:', Object.keys(req.body))
      const files = req.files as UploadedFiles
      console.log('🎯 BACKEND CMS: Files:', files ? Object.keys(files) : 'none')
      console.log('🎯 BACKEND CMS: Main file:', files?.file?.[0]?.originalname)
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

      console.log('🎯 BACKEND CMS: Iniciando processamento dos campos...')
      console.log('🎯 BACKEND CMS: Campos recebidos no body:', req.body)

      // Mapear campos do frontend (português) para backend (inglês)
      const fieldMapping: { [key: string]: string } = {
        'name': 'name',
        'version': 'version',
        'tamanho': 'size',
        'status': 'is_active',
        'print1': 'screenshot1',
        'print2': 'screenshot2',
        'print3': 'screenshot3',
        'print4': 'screenshot4',
        'print5': 'screenshot5',
        'print6': 'screenshot6',
        'print7': 'screenshot7',
        'print8': 'screenshot8',
        'print9': 'screenshot9',
        'print10': 'screenshot10',
        'config_path': 'config_path',
        'config_content': 'config_content',
        'is_active': 'is_active',
        'runComposerInstall': 'run_composer_install',
        'allowed_plans': 'allowed_plans',
        'description': 'description',
        'removed_screenshots': 'removed_screenshots'
      }

      const allowedFields = Object.keys(fieldMapping)
      console.log('🎯 BACKEND CMS: Campos permitidos:', allowedFields)

      allowedFields.forEach(field => {
        console.log(`🎯 BACKEND CMS: Verificando campo "${field}":`, {
          exists: req.body[field] !== undefined,
          value: req.body[field],
          type: typeof req.body[field],
          isEmptyString: req.body[field] === '',
          length: req.body[field]?.length
        })

        if (req.body[field] !== undefined) {
          const backendField = fieldMapping[field]
          let value = req.body[field]

          // DEBUG: Log específico para config_content
          if (field === 'config_content') {
            console.log('🎯 BACKEND CMS: DEBUG config_content:', {
              field,
              backendField,
              value,
              type: typeof value,
              length: value?.length,
              firstChars: value?.substring(0, 50)
            })
          }

          // Para campos que podem ser vazios (como config_content), permitir strings vazias
          // Para outros campos, só processar se não for string vazia
          if (field !== 'config_content' && field !== 'config_path' && field !== 'name' && field !== 'version' && value === '') {
            console.log(`🎯 BACKEND CMS: Campo "${field}" não será atualizado (string vazia):`, value)
            return
          }

          // Processar campos especiais
          if (field === 'allowed_plans' && typeof value === 'string') {
            try {
              value = JSON.parse(value)
              console.log('🎯 BACKEND CMS: allowed_plans parseado:', value)
            } catch (e) {
              console.error('Erro ao parsear allowed_plans:', e)
              value = []
            }
          }

          // Processar runComposerInstall (pode vir como string 'true'/'false' do FormData)
          if (field === 'runComposerInstall') {
            if (typeof value === 'string') {
              value = value === 'true' || value === '1'
            }
            value = Boolean(value)
            console.log('🎯 BACKEND CMS: runComposerInstall processado:', value, typeof value)
          }

          updateData[backendField] = value
          console.log(`🎯 BACKEND CMS: Campo "${field}" mapeado para "${backendField}":`, value)
        } else {
          console.log(`🎯 BACKEND CMS: Campo "${field}" não encontrado no body`)
        }
      })

      console.log('🎯 BACKEND CMS: updateData final:', updateData)

      // Se um novo arquivo foi enviado, atualizar o file_path e size
      if (files?.file?.[0]) {
        updateData.file_path = files.file[0].filename
        updateData.size = files.file[0].size

        // Remover arquivo antigo se existir
        const oldCms = await this.cmsService.findById(cmsId)
        if (oldCms && oldCms.file_path) {
          try {
            const oldFilePath = path.join(process.cwd(), 'uploads', 'cms', oldCms.file_path)
            await fs.unlink(oldFilePath)
          } catch (error) {
            Logger.warn('Erro ao remover arquivo antigo:', error)
          }
        }
      }

      // Processar screenshots removidos
      if (updateData.removed_screenshots) {
        const removedScreenshots = JSON.parse(updateData.removed_screenshots)
        console.log('🗑️ BACKEND CMS: Removendo screenshots:', removedScreenshots)

        // Se há screenshots sendo atualizados, filtrar os removidos
        if (updateData.screenshots !== undefined) {
          // updateData.screenshots já é um array de strings (novos screenshots)
          // Os removidos já foram filtrados no frontend
          console.log('🗑️ BACKEND CMS: Screenshots atualizados após remoção:', updateData.screenshots)
        } else {
          // Buscar screenshots atuais da CMS para remover
          const currentCms = await this.cmsService.findById(cmsId)
          if (currentCms && currentCms.screenshots) {
            const filteredScreenshots = currentCms.screenshots.filter(screenshot =>
              !removedScreenshots.includes(screenshot)
            )
            updateData.screenshots = filteredScreenshots
            console.log('🗑️ BACKEND CMS: Screenshots filtrados:', filteredScreenshots)
          }
        }

        delete updateData.removed_screenshots
      }

      // Atualizar tamanho se novo arquivo foi enviado
      if (files?.file?.[0]) {
        updateData.size = files.file[0].size
        updateData.filename = files.file[0].originalname
        console.log('🎯 BACKEND CMS: Novo arquivo enviado, atualizando tamanho:', updateData.size)
      }

      // Processar novos screenshots enviados
      const newScreenshots: string[] = []
      if (files?.print1?.[0]?.filename) newScreenshots.push(files.print1[0].filename)
      if (files?.print2?.[0]?.filename) newScreenshots.push(files.print2[0].filename)
      if (files?.print3?.[0]?.filename) newScreenshots.push(files.print3[0].filename)
      if (files?.print4?.[0]?.filename) newScreenshots.push(files.print4[0].filename)
      if (files?.print5?.[0]?.filename) newScreenshots.push(files.print5[0].filename)
      if (files?.print6?.[0]?.filename) newScreenshots.push(files.print6[0].filename)
      if (files?.print7?.[0]?.filename) newScreenshots.push(files.print7[0].filename)
      if (files?.print8?.[0]?.filename) newScreenshots.push(files.print8[0].filename)
      if (files?.print9?.[0]?.filename) newScreenshots.push(files.print9[0].filename)
      if (files?.print10?.[0]?.filename) newScreenshots.push(files.print10[0].filename)

      // Se há novos screenshots, combinar com os existentes (se não foram processados como removidos)
      if (newScreenshots.length > 0) {
        if (updateData.screenshots === undefined) {
          // Buscar screenshots atuais e adicionar os novos
          const currentCms = await this.cmsService.findById(cmsId)
          const currentScreenshots = currentCms?.screenshots || []
          updateData.screenshots = [...currentScreenshots, ...newScreenshots]
          console.log('🎯 BACKEND CMS: Adicionando novos screenshots:', newScreenshots)
        } else {
          // Já foram processados os removidos, apenas adicionar os novos
          updateData.screenshots = [...updateData.screenshots, ...newScreenshots]
          console.log('🎯 BACKEND CMS: Combinando screenshots existentes com novos:', updateData.screenshots)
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
        `CMS "${cms.name}" foi atualizada`,
        cms.id, // resourceId (serverId parameter)
        undefined // ipAddress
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

      // Buscar CMS antes de deletar para remover arquivos
      const cms = await this.cmsService.findById(cmsId)
      if (cms) {
        // Remover arquivo principal
        if (cms.file_path) {
          try {
            const filePath = path.join(process.cwd(), 'uploads', 'cms', cms.file_path)
            await fs.unlink(filePath)
          } catch (error) {
            Logger.warn('Erro ao remover arquivo principal da CMS:', error)
          }
        }

        // Remover screenshots
        const screenshotFields = ['screenshot1', 'screenshot2', 'screenshot3', 'screenshot4', 'screenshot5', 'screenshot6', 'screenshot7', 'screenshot8', 'screenshot9', 'screenshot10']
        for (const field of screenshotFields) {
          const screenshotPath = (cms as any)[field]
          if (screenshotPath) {
            try {
              const screenshotFilePath = path.join(process.cwd(), 'uploads', 'cms', screenshotPath)
              await fs.unlink(screenshotFilePath)
            } catch (error) {
              Logger.warn(`Erro ao remover screenshot ${field} da CMS:`, error)
            }
          }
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
        `CMS "${cms?.name || 'Desconhecida'}" foi removida`,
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
        `CMS "${cms.name}" definida como padrão`,
        cms.id,
        undefined
      )

      res.json({
        success: true,
        message: `CMS "${cms.name}" definida como padrão com sucesso`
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
   * Alterna o status (ativo/inativo) de uma CMS
   */
  async toggleStatus(req: Request, res: Response): Promise<void> {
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

      // Alternar status
      await this.cmsService.toggleStatus(cmsId)

      // Buscar CMS atualizada para obter novo status
      const updatedCms = await this.cmsService.findById(cmsId)

      // Registrar log de auditoria
      const adminId = (req as any).user?.id || 1
      await this.logService.logAdminAction(
        adminId,
        'CMS_STATUS_TOGGLED',
        `CMS "${cms.name}" ${updatedCms?.is_active ? 'ativada' : 'desativada'}`,
        cms.id,
        undefined
      )

      res.json({
        success: true,
        message: `CMS "${cms.name}" ${updatedCms?.is_active ? 'ativada' : 'desativada'} com sucesso`,
        data: {
          id: cmsId,
          is_active: updatedCms?.is_active
        }
      })
    } catch (error) {
      Logger.error('Erro ao alternar status da CMS:', error)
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
      const filePath = path.join(process.cwd(), 'uploads', 'cms', cms.file_path)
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
        `CMS "${cms.name}" foi baixada`,
        cmsId,
        'low'
      )

      // Enviar arquivo para download
      const downloadName = cms.filename || `${cms.name}.zip`
      res.download(filePath, downloadName, (err) => {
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
    return this.upload.fields([
      { name: 'file', maxCount: 1 },
      { name: 'print1', maxCount: 1 },
      { name: 'print2', maxCount: 1 },
      { name: 'print3', maxCount: 1 },
      { name: 'print4', maxCount: 1 },
      { name: 'print5', maxCount: 1 },
      { name: 'print6', maxCount: 1 },
      { name: 'print7', maxCount: 1 },
      { name: 'print8', maxCount: 1 },
      { name: 'print9', maxCount: 1 },
      { name: 'print10', maxCount: 1 }
    ])
  }

}
