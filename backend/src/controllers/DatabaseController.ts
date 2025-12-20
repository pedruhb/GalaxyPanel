import { Request, Response } from 'express'
import { DatabaseService, CreateDatabaseReleaseRequest, UpdateDatabaseReleaseRequest } from '@/services/DatabaseService'
import { Logger } from '@/utils/logger'
import { ApiResponse } from '@/types'
import { config } from '@/config'
import multer from 'multer'
import * as path from 'path'

export class DatabaseController {
  private databaseService: DatabaseService
  private upload: multer.Multer

  constructor() {
    this.databaseService = new DatabaseService()

    // Configurar multer para upload de arquivos SQL
    const storage = multer.diskStorage({
      destination: async (req, file, cb) => {
        try {
          const uploadPath = config.database?.uploadPath || './uploads/database-releases'
          const absolutePath = path.isAbsolute(uploadPath) 
            ? uploadPath 
            : path.join(process.cwd(), uploadPath)
          
          // Garantir que o diretório existe
          const fs = await import('fs/promises')
          await fs.mkdir(absolutePath, { recursive: true })
          
          Logger.info('📤 DATABASE CONTROLLER: Diretório de upload preparado:', absolutePath)
          cb(null, absolutePath)
        } catch (error: any) {
          Logger.error('❌ DATABASE CONTROLLER: Erro ao criar diretório de upload:', error)
          cb(error, '')
        }
      },
      filename: (req, file, cb) => {
        const uniqueName = `temp_${Date.now()}_${file.originalname}`
        cb(null, uniqueName)
      }
    })

    const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
      if (path.extname(file.originalname).toLowerCase() === '.sql') {
        cb(null, true)
      } else {
        cb(new Error('Apenas arquivos SQL são aceitos'))
      }
    }

    this.upload = multer({
      storage,
      fileFilter,
      limits: {
        fileSize: config.database?.maxFileSize || 50 * 1024 * 1024 // 50MB default
      }
    })
  }

  /**
   * Listar releases de banco de dados
   */
  async index(req: Request, res: Response): Promise<void> {
    try {
      Logger.info('DatabaseController.index: Iniciando busca de releases')
      const releases = await this.databaseService.findAll()
      Logger.info(`DatabaseController.index: Encontrados ${releases.length} releases`)

      const response: ApiResponse = {
        success: true,
        data: releases
      }

      res.json(response)
    } catch (error) {
      Logger.error('DatabaseController.index: Erro detalhado:', error)
      Logger.error('DatabaseController.index: Stack:', error.stack)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      })
    }
  }

  /**
   * Buscar release por ID
   */
  async show(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const releaseId = parseInt(id)

      if (isNaN(releaseId)) {
        res.status(400).json({
          success: false,
          message: 'ID do release inválido'
        })
        return
      }

      const release = await this.databaseService.findById(releaseId)

      if (!release) {
        res.status(404).json({
          success: false,
          message: 'Release não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        data: release
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar release:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Obter último release ativo
   */
  async getLatestActive(req: Request, res: Response): Promise<void> {
    try {
      const release = await this.databaseService.getLatestActive()

      const response: ApiResponse = {
        success: true,
        data: release
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao buscar último release ativo:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Criar release de banco
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      Logger.info('📦 DATABASE CONTROLLER: Método create chamado')
      Logger.info('📦 DATABASE CONTROLLER: Body:', req.body)
      Logger.info('📦 DATABASE CONTROLLER: File:', req.file ? {
        originalname: req.file.originalname,
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size,
        mimetype: req.file.mimetype
      } : 'nenhum arquivo')
      
      const { name, version, description } = req.body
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

      if (!version?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Versão é obrigatória',
          errors: { version: 'Versão é obrigatória' }
        })
        return
      }

      if (!description?.trim()) {
        res.status(400).json({
          success: false,
          message: 'Descrição é obrigatória',
          errors: { description: 'Descrição é obrigatória' }
        })
        return
      }

      if (!req.file) {
        res.status(400).json({
          success: false,
          message: 'Arquivo SQL é obrigatório',
          errors: { arquivo: 'Arquivo SQL é obrigatório' }
        })
        return
      }

      const request: CreateDatabaseReleaseRequest = {
        name: name.trim(),
        version: version.trim(),
        description: description.trim(),
        file: req.file
      }

      Logger.info('📦 DATABASE CONTROLLER: Dados recebidos:', {
        name: request.name,
        version: request.version,
        description: request.description,
        file: {
          originalname: req.file?.originalname,
          filename: req.file?.filename,
          path: req.file?.path,
          size: req.file?.size
        },
        userId: currentUser?.id || 0
      })

      const release = await this.databaseService.create(request, currentUser?.id || 0)

      const response: ApiResponse = {
        success: true,
        message: 'Release de banco criado com sucesso',
        data: release
      }

      res.status(201).json(response)
    } catch (error: any) {
      Logger.error('❌ DATABASE CONTROLLER: Erro ao criar release de banco:', error)
      Logger.error('❌ DATABASE CONTROLLER: Stack:', error.stack)
      Logger.error('❌ DATABASE CONTROLLER: Tipo do erro:', error.constructor.name)
      Logger.error('❌ DATABASE CONTROLLER: Mensagem:', error.message)

      if (error.message?.includes('já existe')) {
        res.status(400).json({
          success: false,
          message: error.message
        })
        return
      }

      // Retornar mensagem mais detalhada em desenvolvimento
      const errorMessage = process.env.NODE_ENV === 'development' 
        ? error.message || 'Erro interno do servidor'
        : error.message || 'Erro interno do servidor'

      res.status(500).json({
        success: false,
        message: errorMessage,
        ...(process.env.NODE_ENV === 'development' && {
          error: error.stack,
          type: error.type || error.constructor.name
        })
      })
    }
  }

  /**
   * Atualizar release
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      Logger.info('📝 DATABASE CONTROLLER: Método update chamado')
      Logger.info('📝 DATABASE CONTROLLER: Params:', req.params)
      Logger.info('📝 DATABASE CONTROLLER: Body:', req.body)
      Logger.info('📝 DATABASE CONTROLLER: File:', req.file ? {
        originalname: req.file.originalname,
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size
      } : 'nenhum arquivo')
      
      const { id } = req.params
      const releaseId = parseInt(id)

      if (isNaN(releaseId)) {
        res.status(400).json({
          success: false,
          message: 'ID do release inválido'
        })
        return
      }

      // Extrair dados do body (pode ser JSON ou FormData)
      const name = req.body.name
      const version = req.body.version
      const description = req.body.description
      const status = req.body.status

      Logger.info('📝 DATABASE CONTROLLER: Dados extraídos:', {
        name,
        version,
        description,
        status,
        hasFile: !!req.file
      })

      const updateRequest: UpdateDatabaseReleaseRequest = {}

      // Só adicionar campos que foram fornecidos e não estão vazios
      if (name !== undefined && name !== null && String(name).trim() !== '') {
        updateRequest.name = String(name).trim()
      }
      if (version !== undefined && version !== null && String(version).trim() !== '') {
        updateRequest.version = String(version).trim()
      }
      if (description !== undefined && description !== null && String(description).trim() !== '') {
        updateRequest.description = String(description).trim()
      }
      if (status !== undefined && status !== null) {
        updateRequest.status = status
      }

      Logger.info('📝 DATABASE CONTROLLER: UpdateRequest:', updateRequest)

      // Se há arquivo, processar upload
      if (req.file) {
        Logger.info('📝 DATABASE CONTROLLER: Processando upload de arquivo...')
        // TODO: Implementar lógica para substituir arquivo se necessário
        // Por enquanto, apenas atualizamos os campos de texto
      }

      const release = await this.databaseService.update(releaseId, updateRequest)

      if (!release) {
        res.status(404).json({
          success: false,
          message: 'Release não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Release atualizado com sucesso',
        data: release
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao atualizar release:', error)

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Deletar release
   */
  async destroy(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const releaseId = parseInt(id)

      if (isNaN(releaseId)) {
        res.status(400).json({
          success: false,
          message: 'ID do release inválido'
        })
        return
      }

      const success = await this.databaseService.delete(releaseId)

      if (!success) {
        res.status(404).json({
          success: false,
          message: 'Release não encontrado'
        })
        return
      }

      const response: ApiResponse = {
        success: true,
        message: 'Release removido com sucesso'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao deletar release:', error)

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Download do arquivo SQL
   */
  async download(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const releaseId = parseInt(id)

      if (isNaN(releaseId)) {
        res.status(400).json({
          success: false,
          message: 'ID do release inválido'
        })
        return
      }

      const release = await this.databaseService.findById(releaseId)

      if (!release || !release.file_path) {
        res.status(404).json({
          success: false,
          message: 'Arquivo não encontrado'
        })
        return
      }

      // Verificar se arquivo existe
      const fs = require('fs')
      if (!fs.existsSync(release.file_path)) {
        res.status(404).json({
          success: false,
          message: 'Arquivo não encontrado no sistema'
        })
        return
      }

      // Enviar arquivo
      const fileName = `${release.name}_${release.version}.sql`
      res.download(release.file_path, fileName, (error) => {
        if (error) {
          Logger.error('Erro ao fazer download do arquivo:', error)
        }
      })
    } catch (error) {
      Logger.error('Erro no download:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Executar SQL ativo em servidor (para criação/reinstalação de hotéis)
   */
  async executeActiveOnServer(req: Request, res: Response): Promise<void> {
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

      const success = await this.databaseService.executeActiveSqlOnServer(serverIdNum)

      const response: ApiResponse = {
        success: true,
        message: 'SQL ativo executado com sucesso no servidor'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao executar SQL ativo:', error)

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Executar SQL em servidor
   */
  async executeOnServer(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const { serverId } = req.body
      const releaseId = parseInt(id)
      const serverIdNum = parseInt(serverId)

      if (isNaN(releaseId)) {
        res.status(400).json({
          success: false,
          message: 'ID do release inválido'
        })
        return
      }

      if (isNaN(serverIdNum)) {
        res.status(400).json({
          success: false,
          message: 'ID do servidor inválido'
        })
        return
      }

      const success = await this.databaseService.executeSqlOnServer(releaseId, serverIdNum)

      const response: ApiResponse = {
        success: true,
        message: 'SQL executado com sucesso no servidor'
      }

      res.json(response)
    } catch (error: any) {
      Logger.error('Erro ao executar SQL:', error)

      res.status(500).json({
        success: false,
        message: error.message || 'Erro interno do servidor'
      })
    }
  }

  /**
   * Estatísticas dos releases
   */
  async stats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await this.databaseService.getStats()

      const response: ApiResponse = {
        success: true,
        data: stats
      }

      res.json(response)
    } catch (error) {
      Logger.error('Erro ao obter estatísticas:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  /**
   * Middleware de upload com tratamento de erro (obrigatório para POST)
   */
  uploadFile() {
    return (req: Request, res: Response, next: any) => {
      Logger.info('📤 DATABASE CONTROLLER: Iniciando upload de arquivo')
      
      const uploadSingle = this.upload.single('arquivo')
      
      uploadSingle(req, res, (err: any) => {
        if (err) {
          Logger.error('❌ DATABASE CONTROLLER: Erro no middleware de upload:', err)
          Logger.error('❌ DATABASE CONTROLLER: Stack:', err.stack)
          
          if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
              return res.status(400).json({
                success: false,
                message: 'Arquivo muito grande. Tamanho máximo: 50MB'
              })
            }
            return res.status(400).json({
              success: false,
              message: `Erro no upload: ${err.message}`
            })
          }
          
          return res.status(400).json({
            success: false,
            message: err.message || 'Erro ao processar arquivo'
          })
        }
        
        Logger.info('📤 DATABASE CONTROLLER: Upload processado com sucesso', {
          file: req.file ? {
            originalname: req.file.originalname,
            filename: req.file.filename,
            path: req.file.path,
            size: req.file.size
          } : 'nenhum arquivo'
        })
        
        next()
      })
    }
  }

  /**
   * Middleware de upload opcional (para PUT - arquivo não obrigatório)
   */
  uploadFileOptional() {
    return (req: Request, res: Response, next: any) => {
      // Se não é multipart/form-data, apenas continua (será JSON)
      if (!req.headers['content-type']?.includes('multipart/form-data')) {
        Logger.info('📤 DATABASE CONTROLLER: Request é JSON, pulando upload')
        return next()
      }
      
      Logger.info('📤 DATABASE CONTROLLER: Request é FormData, processando upload opcional')
      
      // Usar .fields() para permitir arquivo opcional e campos de texto
      const uploadFields = this.upload.fields([
        { name: 'arquivo', maxCount: 1 }
      ])
      
      uploadFields(req, res, (err: any) => {
        if (err) {
          Logger.error('❌ DATABASE CONTROLLER: Erro no middleware de upload opcional:', err)
          
          if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
              return res.status(400).json({
                success: false,
                message: 'Arquivo muito grande. Tamanho máximo: 50MB'
              })
            }
            // Outros erros do multer são ignorados se arquivo é opcional
            Logger.warn('⚠️ DATABASE CONTROLLER: Erro do multer (ignorado se arquivo opcional):', err.message)
          }
          
          // Se não é erro crítico, continua
          if (err.message?.includes('Unexpected field') || (err instanceof multer.MulterError && err.code === 'LIMIT_UNEXPECTED_FILE')) {
            Logger.info('📤 DATABASE CONTROLLER: Campo inesperado ignorado (arquivo opcional)')
            return next()
          }
          
          return res.status(400).json({
            success: false,
            message: err.message || 'Erro ao processar arquivo'
          })
        }
        
        // Mapear arquivo de fields para req.file para compatibilidade
        const files = req.files as { [fieldname: string]: Express.Multer.File[] }
        if (files && files['arquivo'] && files['arquivo'][0]) {
          (req as any).file = files['arquivo'][0]
        }
        
        Logger.info('📤 DATABASE CONTROLLER: Upload opcional processado', {
          body: req.body,
          file: (req as any).file ? {
            originalname: (req as any).file.originalname,
            filename: (req as any).file.filename,
            path: (req as any).file.path,
            size: (req as any).file.size
          } : 'nenhum arquivo'
        })
        
        next()
      })
    }
  }
}
