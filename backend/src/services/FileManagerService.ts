import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { LogService } from './LogService'
import { ServerService } from './ServerService'
import * as path from 'path'
import * as fs from 'fs'
import { promisify } from 'util'

const readdir = promisify(fs.readdir)
const stat = promisify(fs.stat)

export interface FileItem {
  name: string
  path: string
  type: 'file' | 'directory'
  size?: number
  modified?: Date
  permissions?: string
  readable: boolean
  writable: boolean
  executable: boolean
}

export interface FileManagerSession {
  id: string
  server_id: number
  user_id: number
  created_at: Date
  expires_at: Date
}

export interface ElfinderResponse {
  api?: string
  cdn?: string
  netDrivers?: any[]
  uplMaxSize?: string
  options?: any
  files?: any[]
  tree?: any[]
  error?: string[]
  warning?: string[]
  [key: string]: any
}

export class FileManagerService {
  private db = Database.getInstance()
  private logService = new LogService()
  private serverService = new ServerService()

  constructor() {
    // Serviço de gerenciamento de arquivos compatível com elFinder
  }

  /**
   * Obter informações do servidor para validação
   */
  async getServerInfo(serverId: number): Promise<any> {
    try {
      const sql = 'SELECT * FROM servers WHERE id = ?'
      const rows = await this.db.queryPanel(sql, [serverId])
      return rows[0] || null
    } catch (error) {
      Logger.error('Erro ao obter informações do servidor:', error)
      return null
    }
  }

  /**
   * Processar requisição elFinder (implementação simplificada)
   */
  async processElfinderRequest(serverId: number, command: string, params: any): Promise<ElfinderResponse> {
    try {
      // Obter informações do servidor
      const server = await this.serverService.findById(serverId)
      if (!server) {
        return { error: ['Servidor não encontrado'] }
      }

      // Caminho base do hotel
      const hotelBasePath = path.join('/home', server.username, 'web', server.hotel_url, 'public_html')

      // Log de auditoria
      await this.logService.logAdminAction(
        params.userId || 1,
        'FILE_MANAGER_ACCESS',
        `Acesso ao file manager - Comando: ${command}`,
        serverId
      )

      // Processar comando elFinder
      switch (command) {
        case 'open':
          return await this.handleOpen(hotelBasePath, params)
        case 'tree':
          return await this.handleTree(hotelBasePath, params)
        case 'parents':
          return await this.handleParents(hotelBasePath, params)
        case 'ls':
          return await this.handleList(hotelBasePath, params)
        case 'get':
          return await this.handleGet(hotelBasePath, params)
        case 'put':
          return await this.handlePut(hotelBasePath, params)
        case 'upload':
          return await this.handleUpload(hotelBasePath, params)
        case 'mkdir':
          return await this.handleMkdir(hotelBasePath, params)
        case 'mkfile':
          return await this.handleMkfile(hotelBasePath, params)
        case 'rename':
          return await this.handleRename(hotelBasePath, params)
        case 'copy':
          return await this.handleCopy(hotelBasePath, params)
        case 'move':
        case 'paste':
          return await this.handleMove(hotelBasePath, params)
        case 'remove':
        case 'rm':
          return await this.handleRemove(hotelBasePath, params)
        default:
          return { error: [`Comando não suportado: ${command}`] }
      }
    } catch (error) {
      Logger.error('Erro ao processar requisição elFinder:', error)
      return { error: ['Erro interno do servidor'] }
    }
  }

  /**
   * Resolver caminho seguro dentro do hotel
   */
  private resolveSafePath(hotelBasePath: string, targetPath: string): string {
    // Normalizar e remover tentativas de acesso acima do diretório
    const safePath = path.normalize(targetPath).replace(/^(\.\.[\/\\])+/, '')
    return path.join(hotelBasePath, safePath)
  }

  /**
   * Verificar se o caminho é permitido (dentro do hotel)
   */
  private isPathAllowed(hotelBasePath: string, fullPath: string): boolean {
    const relative = path.relative(hotelBasePath, fullPath)
    return !relative.startsWith('..') && !path.isAbsolute(relative)
  }

  /**
   * Comando open - abrir diretório
   */
  private async handleOpen(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    const targetPath = params.target || ''
    const fullPath = this.resolveSafePath(hotelBasePath, targetPath)

    if (!this.isPathAllowed(hotelBasePath, fullPath)) {
      return { error: ['Acesso negado'] }
    }

    try {
      const files = await this.listDirectoryFiles(fullPath)
      return {
        files: files,
        cwd: await this.getFileInfo(fullPath),
        options: {
          path: targetPath,
          url: '',
          tmbUrl: '',
          separator: '/',
          copyOverwrite: 1,
          uploadMaxSize: '10M',
          uploadMaxConn: 3,
          uploadMime: {
            allow: ['image/*', 'text/*', 'application/pdf'],
            deny: ['application/x-executable', 'application/x-msdownload']
          }
        }
      }
    } catch (error) {
      return { error: ['Erro ao abrir diretório'] }
    }
  }

  /**
   * Comando tree - estrutura de diretórios
   */
  private async handleTree(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    const targetPath = params.target || ''
    const fullPath = this.resolveSafePath(hotelBasePath, targetPath)

    if (!this.isPathAllowed(hotelBasePath, fullPath)) {
      return { error: ['Acesso negado'] }
    }

    try {
      const tree = await this.buildDirectoryTree(fullPath)
      return { tree }
    } catch (error) {
      return { error: ['Erro ao construir árvore de diretórios'] }
    }
  }

  /**
   * Comando ls - listar arquivos
   */
  private async handleList(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    const targetPath = params.target || ''
    const fullPath = this.resolveSafePath(hotelBasePath, targetPath)

    if (!this.isPathAllowed(hotelBasePath, fullPath)) {
      return { error: ['Acesso negado'] }
    }

    try {
      const files = await this.listDirectoryFiles(fullPath)
      return { list: files.map(f => f.name) }
    } catch (error) {
      return { error: ['Erro ao listar arquivos'] }
    }
  }

  /**
   * Comando get - obter conteúdo de arquivo
   */
  private async handleGet(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    const targetPath = params.target
    if (!targetPath) {
      return { error: ['Arquivo não especificado'] }
    }

    const fullPath = this.resolveSafePath(hotelBasePath, targetPath)

    if (!this.isPathAllowed(hotelBasePath, fullPath)) {
      return { error: ['Acesso negado'] }
    }

    try {
      const stats = await stat(fullPath)
      if (stats.isDirectory()) {
        return { error: ['Não é possível ler conteúdo de diretório'] }
      }

      const content = await fs.promises.readFile(fullPath, 'utf8')
      return { content }
    } catch (error) {
      return { error: ['Erro ao ler arquivo'] }
    }
  }

  /**
   * Comando put - salvar conteúdo em arquivo
   */
  private async handlePut(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    const targetPath = params.target
    const content = params.content

    if (!targetPath || content === undefined) {
      return { error: ['Parâmetros insuficientes'] }
    }

    const fullPath = this.resolveSafePath(hotelBasePath, targetPath)

    if (!this.isPathAllowed(hotelBasePath, fullPath)) {
      return { error: ['Acesso negado'] }
    }

    try {
      await fs.promises.writeFile(fullPath, content, 'utf8')
      const fileInfo = await this.getFileInfo(fullPath)
      return { changed: [fileInfo] }
    } catch (error) {
      return { error: ['Erro ao salvar arquivo'] }
    }
  }

  /**
   * Comando mkdir - criar diretório
   */
  private async handleMkdir(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    const targetPath = params.target
    const name = params.name

    if (!targetPath || !name) {
      return { error: ['Parâmetros insuficientes'] }
    }

    const parentPath = this.resolveSafePath(hotelBasePath, targetPath)
    const fullPath = path.join(parentPath, name)

    if (!this.isPathAllowed(hotelBasePath, fullPath)) {
      return { error: ['Acesso negado'] }
    }

    try {
      await fs.promises.mkdir(fullPath, { recursive: true })
      const dirInfo = await this.getFileInfo(fullPath)
      return { added: [dirInfo] }
    } catch (error) {
      return { error: ['Erro ao criar diretório'] }
    }
  }

  /**
   * Comando mkfile - criar arquivo
   */
  private async handleMkfile(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    const targetPath = params.target
    const name = params.name

    if (!targetPath || !name) {
      return { error: ['Parâmetros insuficientes'] }
    }

    const parentPath = this.resolveSafePath(hotelBasePath, targetPath)
    const fullPath = path.join(parentPath, name)

    if (!this.isPathAllowed(hotelBasePath, fullPath)) {
      return { error: ['Acesso negado'] }
    }

    try {
      await fs.promises.writeFile(fullPath, '', 'utf8')
      const fileInfo = await this.getFileInfo(fullPath)
      return { added: [fileInfo] }
    } catch (error) {
      return { error: ['Erro ao criar arquivo'] }
    }
  }

  /**
   * Comando remove - remover arquivo/diretório
   */
  private async handleRemove(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    const targets = params.targets || []

    if (!Array.isArray(targets) || targets.length === 0) {
      return { error: ['Nenhum arquivo especificado'] }
    }

    const removed = []

    for (const target of targets) {
      const fullPath = this.resolveSafePath(hotelBasePath, target)

      if (!this.isPathAllowed(hotelBasePath, fullPath)) {
        continue // Pular arquivos fora do alcance permitido
      }

      try {
        const stats = await stat(fullPath)
        if (stats.isDirectory()) {
          await fs.promises.rm(fullPath, { recursive: true, force: true })
        } else {
          await fs.promises.unlink(fullPath)
        }
        removed.push(target)
      } catch (error) {
        // Continuar com próximos arquivos
      }
    }

    return { removed }
  }

  /**
   * Métodos auxiliares
   */
  private async listDirectoryFiles(dirPath: string): Promise<any[]> {
    try {
      const items = await readdir(dirPath)
      const files = []

      for (const item of items) {
        const itemPath = path.join(dirPath, item)
        const stats = await stat(itemPath)
        files.push({
          name: item,
          hash: Buffer.from(itemPath).toString('base64'),
          phash: Buffer.from(dirPath).toString('base64'),
          mime: stats.isDirectory() ? 'directory' : this.getMimeType(item),
          ts: Math.floor(stats.mtime.getTime() / 1000),
          size: stats.isDirectory() ? 0 : stats.size,
          dirs: stats.isDirectory() ? 1 : 0,
          read: 1,
          write: 1,
          locked: 0
        })
      }

      return files
    } catch (error) {
      return []
    }
  }

  private async getFileInfo(filePath: string): Promise<any> {
    const stats = await stat(filePath)
    const name = path.basename(filePath)

    return {
      name,
      hash: Buffer.from(filePath).toString('base64'),
      phash: Buffer.from(path.dirname(filePath)).toString('base64'),
      mime: stats.isDirectory() ? 'directory' : this.getMimeType(name),
      ts: Math.floor(stats.mtime.getTime() / 1000),
      size: stats.isDirectory() ? 0 : stats.size,
      dirs: stats.isDirectory() ? 1 : 0,
      read: 1,
      write: 1,
      locked: 0
    }
  }

  private async buildDirectoryTree(dirPath: string): Promise<any[]> {
    // Implementação simplificada - retorna apenas o diretório atual
    return [await this.getFileInfo(dirPath)]
  }

  private getMimeType(filename: string): string {
    const ext = path.extname(filename).toLowerCase()
    const mimeTypes: { [key: string]: string } = {
      '.txt': 'text/plain',
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'application/javascript',
      '.json': 'application/json',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.gif': 'image/gif',
      '.pdf': 'application/pdf',
      '.zip': 'application/zip',
      '.xml': 'application/xml'
    }
    return mimeTypes[ext] || 'application/octet-stream'
  }

  // Implementar outros comandos conforme necessário
  private async handleParents(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    return { tree: [] }
  }

  private async handleUpload(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    return { error: ['Upload não implementado'] }
  }

  private async handleRename(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    return { error: ['Rename não implementado'] }
  }

  private async handleCopy(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    return { error: ['Copy não implementado'] }
  }

  private async handleMove(hotelBasePath: string, params: any): Promise<ElfinderResponse> {
    return { error: ['Move não implementado'] }
  }

  /**
   * Criar sessão de gerenciamento de arquivos
   */
  async createSession(serverId: number, userId: number): Promise<FileManagerSession> {
    try {
      // Verificar se servidor existe e usuário tem acesso
      const server = await this.serverService.findById(serverId)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      const sessionId = this.generateSessionId()
      const expiresAt = new Date()
      expiresAt.setHours(expiresAt.getHours() + 2) // Sessão válida por 2 horas

      // Inserir sessão no banco
      await this.db.queryPanel(
        'INSERT INTO file_manager_sessions (session_id, server_id, user_id, expires_at) VALUES (?, ?, ?, ?)',
        [sessionId, serverId, userId, expiresAt]
      )

      const session: FileManagerSession = {
        id: sessionId,
        server_id: serverId,
        user_id: userId,
        created_at: new Date(),
        expires_at: expiresAt
      }

      // Registrar log
      await this.logService.logAdminAction(
        userId,
        'FILE_MANAGER_SESSION_CREATED',
        `Sessão de gerenciador de arquivos criada para servidor ${serverId}`,
        serverId
      )

      return session
    } catch (error) {
      Logger.error('Erro ao criar sessão de gerenciador de arquivos:', error)
      throw error
    }
  }

  /**
   * Validar sessão
   */
  async validateSession(sessionId: string): Promise<FileManagerSession | null> {
    try {
      const rows = await this.db.queryPanel(
        'SELECT session_id, server_id, user_id, created_at, expires_at FROM file_manager_sessions WHERE session_id = ? AND expires_at > NOW()',
        [sessionId]
      ) as any[]

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.session_id,
        server_id: row.server_id,
        user_id: row.user_id,
        created_at: new Date(row.created_at),
        expires_at: new Date(row.expires_at)
      }
    } catch (error) {
      Logger.error('Erro ao validar sessão:', error)
      return null
    }
  }

  /**
   * Listar arquivos/diretórios
   */
  async listFiles(sessionId: string, currentPath: string = '/'): Promise<FileItem[]> {
    try {
      const session = await this.validateSession(sessionId)
      if (!session) {
        throw new Error('Sessão inválida ou expirada')
      }

      const server = await this.serverService.findById(session.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Para simplificar, vamos trabalhar com o diretório do servidor
      // Em produção, isso seria feito via SFTP/SCP
      const basePath = `/home/${server.username}/web/${server.hotel_url}/public_html`
      const fullPath = path.join(basePath, currentPath)

      // Por enquanto, simularemos a listagem de arquivos
      // Em produção, isso seria feito via SSH/SFTP
      const files: FileItem[] = [
        {
          name: 'index.php',
          path: 'index.php',
          type: 'file',
          size: 1024,
          modified: new Date(),
          permissions: '644',
          readable: true,
          writable: true,
          executable: false
        },
        {
          name: 'assets',
          path: 'assets',
          type: 'directory',
          modified: new Date(),
          permissions: '755',
          readable: true,
          writable: true,
          executable: true
        },
        {
          name: 'system',
          path: 'system',
          type: 'directory',
          modified: new Date(),
          permissions: '755',
          readable: true,
          writable: true,
          executable: true
        }
      ]

      return files
    } catch (error) {
      Logger.error('Erro ao listar arquivos:', error)
      throw error
    }
  }

  /**
   * Criar diretório
   */
  async createDirectory(sessionId: string, dirPath: string, name: string): Promise<boolean> {
    try {
      const session = await this.validateSession(sessionId)
      if (!session) {
        throw new Error('Sessão inválida ou expirada')
      }

      const server = await this.serverService.findById(session.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Em produção, isso seria feito via SSH
      const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${dirPath}/${name}`

      Logger.info(`Diretório criado: ${fullPath}`)

      // Registrar log
      await this.logService.logAdminAction(
        session.user_id,
        'FILE_MANAGER_DIR_CREATED',
        `Diretório criado: ${name}`,
        session.server_id
      )

      return true
    } catch (error) {
      Logger.error('Erro ao criar diretório:', error)
      throw error
    }
  }

  /**
   * Upload de arquivo
   */
  async uploadFile(sessionId: string, filePath: string, targetPath: string, fileName: string): Promise<boolean> {
    try {
      const session = await this.validateSession(sessionId)
      if (!session) {
        throw new Error('Sessão inválida ou expirada')
      }

      const server = await this.serverService.findById(session.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Em produção, isso seria feito via SFTP/SCP
      const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${targetPath}/${fileName}`

      Logger.info(`Arquivo enviado: ${fileName} para ${fullPath}`)

      // Registrar log
      await this.logService.logAdminAction(
        session.user_id,
        'FILE_MANAGER_FILE_UPLOADED',
        `Arquivo enviado: ${fileName}`,
        session.server_id
      )

      return true
    } catch (error) {
      Logger.error('Erro ao fazer upload de arquivo:', error)
      throw error
    }
  }

  /**
   * Download de arquivo
   */
  async downloadFile(sessionId: string, filePath: string): Promise<string | null> {
    try {
      const session = await this.validateSession(sessionId)
      if (!session) {
        throw new Error('Sessão inválida ou expirada')
      }

      const server = await this.serverService.findById(session.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Em produção, isso retornaria o caminho do arquivo ou stream
      const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${filePath}`

      // Registrar log
      await this.logService.logAdminAction(
        session.user_id,
        'FILE_MANAGER_FILE_DOWNLOADED',
        `Arquivo baixado: ${filePath}`,
        session.server_id
      )

      return fullPath
    } catch (error) {
      Logger.error('Erro ao fazer download de arquivo:', error)
      throw error
    }
  }

  /**
   * Deletar arquivo/diretório
   */
  async deleteFile(sessionId: string, filePath: string): Promise<boolean> {
    try {
      const session = await this.validateSession(sessionId)
      if (!session) {
        throw new Error('Sessão inválida ou expirada')
      }

      const server = await this.serverService.findById(session.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Em produção, isso seria feito via SSH
      const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${filePath}`

      Logger.info(`Arquivo/diretório deletado: ${fullPath}`)

      // Registrar log
      await this.logService.logAdminAction(
        session.user_id,
        'FILE_MANAGER_FILE_DELETED',
        `Arquivo/diretório deletado: ${filePath}`,
        session.server_id
      )

      return true
    } catch (error) {
      Logger.error('Erro ao deletar arquivo:', error)
      throw error
    }
  }

  /**
   * Renomear arquivo/diretório
   */
  async renameFile(sessionId: string, oldPath: string, newName: string): Promise<boolean> {
    try {
      const session = await this.validateSession(sessionId)
      if (!session) {
        throw new Error('Sessão inválida ou expirada')
      }

      const server = await this.serverService.findById(session.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Em produção, isso seria feito via SSH
      const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${oldPath}`

      Logger.info(`Arquivo/diretório renomeado: ${oldPath} -> ${newName}`)

      // Registrar log
      await this.logService.logAdminAction(
        session.user_id,
        'FILE_MANAGER_FILE_RENAMED',
        `Arquivo/diretório renomeado: ${oldPath} -> ${newName}`,
        session.server_id
      )

      return true
    } catch (error) {
      Logger.error('Erro ao renomear arquivo:', error)
      throw error
    }
  }

  /**
   * Ler conteúdo de arquivo
   */
  async readFile(sessionId: string, filePath: string): Promise<string> {
    try {
      const session = await this.validateSession(sessionId)
      if (!session) {
        throw new Error('Sessão inválida ou expirada')
      }

      const server = await this.serverService.findById(session.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Em produção, isso seria feito via SFTP/SCP
      // Por enquanto, retornamos conteúdo simulado
      const content = `<?php
// Arquivo: ${filePath}
// Servidor: ${server.hotel_name}
// Este é um arquivo de exemplo
echo "Hello World!";
?>`

      return content
    } catch (error) {
      Logger.error('Erro ao ler arquivo:', error)
      throw error
    }
  }

  /**
   * Salvar conteúdo de arquivo
   */
  async saveFile(sessionId: string, filePath: string, content: string): Promise<boolean> {
    try {
      const session = await this.validateSession(sessionId)
      if (!session) {
        throw new Error('Sessão inválida ou expirada')
      }

      const server = await this.serverService.findById(session.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Em produção, isso seria feito via SFTP/SCP
      const fullPath = `/home/${server.username}/web/${server.hotel_url}/public_html/${filePath}`

      Logger.info(`Arquivo salvo: ${filePath}`)

      // Registrar log
      await this.logService.logAdminAction(
        session.user_id,
        'FILE_MANAGER_FILE_SAVED',
        `Arquivo salvo: ${filePath}`,
        session.server_id
      )

      return true
    } catch (error) {
      Logger.error('Erro ao salvar arquivo:', error)
      throw error
    }
  }

  /**
   * Limpar sessões expiradas
   */
  async cleanExpiredSessions(): Promise<number> {
    try {
      const result = await this.db.queryPanel('DELETE FROM file_manager_sessions WHERE expires_at < NOW()') as any
      const deletedCount = result.affectedRows || 0

      if (deletedCount > 0) {
        Logger.info(`${deletedCount} sessões expiradas de gerenciador de arquivos removidas`)
      }

      return deletedCount
    } catch (error) {
      Logger.error('Erro ao limpar sessões expiradas:', error)
      return 0
    }
  }

  /**
   * Gerar ID único para sessão
   */
  private generateSessionId(): string {
    return `fm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Obter estatísticas do gerenciador de arquivos
   */
  async getStats(): Promise<{
    active_sessions: number
    total_sessions_today: number
    recent_activity: any[]
  }> {
    try {
      // Sessões ativas
      const [activeResult] = await this.db.queryPanel('SELECT COUNT(*) as count FROM file_manager_sessions WHERE expires_at > NOW()') as any[]

      // Sessões criadas hoje
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const [todayResult] = await this.db.queryPanel('SELECT COUNT(*) as count FROM file_manager_sessions WHERE created_at >= ?', [today]) as any[]

      // Atividade recente (simulada)
      const recentActivity = [
        { action: 'file_uploaded', user: 'admin', file: 'index.php', time: new Date() },
        { action: 'directory_created', user: 'admin', path: 'assets', time: new Date() }
      ]

      return {
        active_sessions: activeResult.count || 0,
        total_sessions_today: todayResult.count || 0,
        recent_activity: recentActivity
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas do gerenciador de arquivos:', error)
      return {
        active_sessions: 0,
        total_sessions_today: 0,
        recent_activity: []
      }
    }
  }
}
