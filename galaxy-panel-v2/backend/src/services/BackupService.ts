import Database from '@/config/database'
import { Logger } from '@/utils/logger'
import { FileService } from './FileService'
import { HestiaCPService } from './HestiaCPService'
import { ServerService } from './ServerService'
import { LogService } from './LogService'
import * as fs from 'fs'
import * as path from 'path'
import { promisify } from 'util'

const mkdir = promisify(fs.mkdir)
const stat = promisify(fs.stat)

export interface BackupRequest {
  server_id: number
  type: 'database' | 'files' | 'full'
  description?: string
  admin_id?: number
}

export interface BackupInfo {
  id: number
  server_id: number
  type: string
  filename: string
  size: number
  status: 'pending' | 'running' | 'completed' | 'failed'
  description?: string
  created_by: number
  created_at: Date
  completed_at?: Date
  error_message?: string
}

export interface RestoreRequest {
  backup_id: number
  admin_id: number
  description?: string
}

export class BackupService {
  private db = Database.getInstance()
  private fileService = new FileService()
  private hestiaService = new HestiaCPService()
  private serverService = new ServerService()
  private logService = new LogService()

  private backupDir = process.env.BACKUP_DIR || './backups'

  /**
   * Inicializar diretório de backups
   */
  async initialize(): Promise<void> {
    try {
      await mkdir(this.backupDir, { recursive: true })
      Logger.info(`Diretório de backups inicializado: ${this.backupDir}`)
    } catch (error) {
      Logger.error('Erro ao inicializar diretório de backups:', error)
      throw error
    }
  }

  /**
   * Criar backup
   */
  async createBackup(request: BackupRequest): Promise<BackupInfo> {
    try {
      // Verificar se o servidor existe
      const server = await this.serverService.findById(request.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Gerar nome do arquivo
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const filename = `backup_${request.server_id}_${request.type}_${timestamp}.tar.gz`

      // Inserir registro no banco
      const sql = `
        INSERT INTO backups (server_id, type, filename, status, description, created_by, created_at)
        VALUES (?, ?, ?, 'pending', ?, ?, NOW())
      `

      const result = await this.db.query(sql, [
        request.server_id,
        request.type,
        filename,
        request.description || null,
        request.admin_id || null
      ]) as any

      const backupId = result.insertId

      // Iniciar processo de backup em background
      this.performBackup(backupId, request, server)

      // Retornar informações do backup
      return {
        id: backupId,
        server_id: request.server_id,
        type: request.type,
        filename,
        size: 0,
        status: 'pending',
        description: request.description,
        created_by: request.admin_id || 0,
        created_at: new Date()
      }
    } catch (error) {
      Logger.error('Erro ao criar backup:', error)
      throw error
    }
  }

  /**
   * Executar backup em background
   */
  private async performBackup(backupId: number, request: BackupRequest, server: any): Promise<void> {
    try {
      // Atualizar status para running
      await this.updateBackupStatus(backupId, 'running')

      const backupPath = path.join(this.backupDir, `backup_${backupId}`)

      // Criar diretório temporário
      await mkdir(backupPath, { recursive: true })

      if (request.type === 'database' || request.type === 'full') {
        await this.backupDatabase(server, backupPath)
      }

      if (request.type === 'files' || request.type === 'full') {
        await this.backupFiles(server, backupPath)
      }

      // Compactar backup
      const archivePath = await this.createArchive(backupPath, backupId)

      // Calcular tamanho
      const stats = await stat(archivePath)
      const size = stats.size

      // Atualizar backup como concluído
      await this.updateBackupStatus(backupId, 'completed', size)

      // Limpar diretório temporário
      await this.fileService.deleteDirectory(backupPath)

      // Registrar log
      await this.logService.logAdminAction(
        request.admin_id || 0,
        'BACKUP_CREATED',
        `Backup ${request.type} criado para servidor ${request.server_id}`,
        request.server_id
      )

      Logger.info(`Backup ${backupId} concluído com sucesso`)
    } catch (error: any) {
      Logger.error(`Erro ao executar backup ${backupId}:`, error)

      // Atualizar status como failed
      await this.updateBackupStatus(backupId, 'failed', 0, error.message)

      // Registrar log de erro
      await this.logService.logAdminAction(
        request.admin_id || 0,
        'BACKUP_FAILED',
        `Falha no backup: ${error.message}`,
        request.server_id
      )
    }
  }

  /**
   * Backup do banco de dados
   */
  private async backupDatabase(server: any, backupPath: string): Promise<void> {
    try {
      // Conectar ao banco do servidor via SSH e executar mysqldump
      const dumpCommand = `mysqldump -u${server.db_user} -p${server.db_password} ${server.db_name} > database.sql`

      // Executar comando no servidor
      await this.hestiaService.executeCommand(server.username, dumpCommand)

      // Copiar arquivo de dump
      const localDumpPath = path.join(backupPath, 'database.sql')
      await this.fileService.receiveFile(server.username, 'database.sql', localDumpPath)

      Logger.info('Backup do banco de dados concluído')
    } catch (error) {
      Logger.error('Erro no backup do banco de dados:', error)
      throw error
    }
  }

  /**
   * Backup de arquivos
   */
  private async backupFiles(server: any, backupPath: string): Promise<void> {
    try {
      // Copiar diretório public_html
      const remotePath = '/home/${server.username}/web/${server.domain}/public_html'
      const localPath = path.join(backupPath, 'public_html')

      await this.fileService.receiveDirectory(server.username, remotePath, localPath)

      Logger.info('Backup de arquivos concluído')
    } catch (error) {
      Logger.error('Erro no backup de arquivos:', error)
      throw error
    }
  }

  /**
   * Criar arquivo compactado
   */
  private async createArchive(backupPath: string, backupId: number): Promise<string> {
    try {
      const archivePath = path.join(this.backupDir, `backup_${backupId}.tar.gz`)

      // Usar tar para compactar
      const { exec } = require('child_process')
      const { promisify } = require('util')
      const execAsync = promisify(exec)

      const command = `tar -czf ${archivePath} -C ${path.dirname(backupPath)} ${path.basename(backupPath)}`
      await execAsync(command)

      return archivePath
    } catch (error) {
      Logger.error('Erro ao criar arquivo compactado:', error)
      throw error
    }
  }

  /**
   * Restaurar backup
   */
  async restoreBackup(request: RestoreRequest): Promise<void> {
    try {
      // Buscar informações do backup
      const backup = await this.findById(request.backup_id)
      if (!backup) {
        throw new Error('Backup não encontrado')
      }

      if (backup.status !== 'completed') {
        throw new Error('Backup não está disponível para restauração')
      }

      // Buscar servidor
      const server = await this.serverService.findById(backup.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Registrar início da restauração
      await this.logService.logAdminAction(
        request.admin_id,
        'RESTORE_STARTED',
        `Iniciando restauração do backup ${backup.id}`,
        backup.server_id
      )

      // Executar restauração
      await this.performRestore(backup, server, request)

      // Registrar sucesso
      await this.logService.logAdminAction(
        request.admin_id,
        'RESTORE_COMPLETED',
        `Restauração do backup ${backup.id} concluída`,
        backup.server_id
      )

      Logger.info(`Restauração do backup ${request.backup_id} concluída`)
    } catch (error: any) {
      Logger.error('Erro na restauração:', error)

      // Registrar falha
      await this.logService.logAdminAction(
        request.admin_id,
        'RESTORE_FAILED',
        `Falha na restauração: ${error.message}`,
        undefined // server_id será determinado pelo backup
      )

      throw error
    }
  }

  /**
   * Executar restauração
   */
  private async performRestore(backup: BackupInfo, server: any, request: RestoreRequest): Promise<void> {
    try {
      const archivePath = path.join(this.backupDir, backup.filename)
      const extractPath = path.join(this.backupDir, `restore_${backup.id}`)

      // Criar diretório temporário
      await mkdir(extractPath, { recursive: true })

      // Extrair arquivo
      const { exec } = require('child_process')
      const { promisify } = require('util')
      const execAsync = promisify(exec)

      const extractCommand = `tar -xzf ${archivePath} -C ${extractPath}`
      await execAsync(extractCommand)

      const backupContentPath = path.join(extractPath, `backup_${backup.id}`)

      // Restaurar banco de dados se necessário
      if (backup.type === 'database' || backup.type === 'full') {
        await this.restoreDatabase(server, backupContentPath)
      }

      // Restaurar arquivos se necessário
      if (backup.type === 'files' || backup.type === 'full') {
        await this.restoreFiles(server, backupContentPath)
      }

      // Limpar diretório temporário
      await this.fileService.deleteDirectory(extractPath)

    } catch (error) {
      Logger.error('Erro na execução da restauração:', error)
      throw error
    }
  }

  /**
   * Restaurar banco de dados
   */
  private async restoreDatabase(server: any, backupPath: string): Promise<void> {
    try {
      const dumpPath = path.join(backupPath, 'database.sql')

      // Enviar arquivo de dump para o servidor
      await this.fileService.sendFile(server.username, dumpPath, 'database_restore.sql')

      // Restaurar banco de dados
      const restoreCommand = `mysql -u${server.db_user} -p${server.db_password} ${server.db_name} < database_restore.sql`

      await this.hestiaService.executeCommand(server.username, restoreCommand)

      // Limpar arquivo temporário
      await this.hestiaService.executeCommand(server.username, 'rm database_restore.sql')

      Logger.info('Restauração do banco de dados concluída')
    } catch (error) {
      Logger.error('Erro na restauração do banco de dados:', error)
      throw error
    }
  }

  /**
   * Restaurar arquivos
   */
  private async restoreFiles(server: any, backupPath: string): Promise<void> {
    try {
      const filesPath = path.join(backupPath, 'public_html')

      // Fazer backup dos arquivos atuais
      const backupCommand = `cp -r /home/${server.username}/web/${server.domain}/public_html /home/${server.username}/web/${server.domain}/public_html.backup`
      await this.hestiaService.executeCommand(server.username, backupCommand)

      // Remover arquivos atuais
      const removeCommand = `rm -rf /home/${server.username}/web/${server.domain}/public_html/*`
      await this.hestiaService.executeCommand(server.username, removeCommand)

      // Enviar novos arquivos
      const remotePath = `/home/${server.username}/web/${server.domain}/public_html`
      await this.fileService.sendDirectory(server.username, filesPath, remotePath)

      Logger.info('Restauração de arquivos concluída')
    } catch (error) {
      Logger.error('Erro na restauração de arquivos:', error)
      throw error
    }
  }

  /**
   * Listar backups
   */
  async findAll(serverId?: number, limit: number = 50, offset: number = 0): Promise<BackupInfo[]> {
    try {
      let sql = `
        SELECT id, server_id, type, filename, size, status, description, created_by, created_at, completed_at, error_message
        FROM backups
        WHERE 1=1
      `
      const params: any[] = []

      if (serverId) {
        sql += ' AND server_id = ?'
        params.push(serverId)
      }

      sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'
      params.push(limit, offset)

      const rows = await this.db.query(sql, params)

      return rows.map(row => ({
        id: row.id,
        server_id: row.server_id,
        type: row.type,
        filename: row.filename,
        size: row.size || 0,
        status: row.status,
        description: row.description,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        completed_at: row.completed_at ? new Date(row.completed_at) : undefined,
        error_message: row.error_message
      }))
    } catch (error) {
      Logger.error('Erro ao listar backups:', error)
      return []
    }
  }

  /**
   * Buscar backup por ID
   */
  async findById(id: number): Promise<BackupInfo | null> {
    try {
      const sql = `
        SELECT id, server_id, type, filename, size, status, description, created_by, created_at, completed_at, error_message
        FROM backups
        WHERE id = ?
      `

      const rows = await this.db.query(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        server_id: row.server_id,
        type: row.type,
        filename: row.filename,
        size: row.size || 0,
        status: row.status,
        description: row.description,
        created_by: row.created_by,
        created_at: new Date(row.created_at),
        completed_at: row.completed_at ? new Date(row.completed_at) : undefined,
        error_message: row.error_message
      }
    } catch (error) {
      Logger.error('Erro ao buscar backup:', error)
      return null
    }
  }

  /**
   * Atualizar status do backup
   */
  private async updateBackupStatus(
    id: number,
    status: 'pending' | 'running' | 'completed' | 'failed',
    size?: number,
    errorMessage?: string
  ): Promise<void> {
    try {
      const sql = `
        UPDATE backups
        SET status = ?, size = ?, completed_at = ?, error_message = ?
        WHERE id = ?
      `

      await this.db.query(sql, [
        status,
        size || null,
        status === 'completed' || status === 'failed' ? new Date() : null,
        errorMessage || null,
        id
      ])
    } catch (error) {
      Logger.error('Erro ao atualizar status do backup:', error)
    }
  }

  /**
   * Deletar backup
   */
  async deleteBackup(id: number): Promise<boolean> {
    try {
      // Buscar informações do backup
      const backup = await this.findById(id)
      if (!backup) {
        return false
      }

      // Deletar arquivo físico
      const filePath = path.join(this.backupDir, backup.filename)
      try {
        await this.fileService.deleteFile(filePath)
      } catch (error) {
        Logger.warn(`Não foi possível deletar arquivo físico do backup ${id}:`, error)
      }

      // Deletar registro do banco
      const sql = 'DELETE FROM backups WHERE id = ?'
      const result = await this.db.query(sql, [id]) as any

      return result.affectedRows > 0
    } catch (error) {
      Logger.error('Erro ao deletar backup:', error)
      return false
    }
  }

  /**
   * Limpar backups antigos
   */
  async cleanOldBackups(daysToKeep: number = 30): Promise<number> {
    try {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep)

      // Buscar backups antigos
      const sql = 'SELECT id, filename FROM backups WHERE created_at < ? AND status = "completed"'
      const oldBackups = await this.db.query(sql, [cutoffDate]) as any[]

      let deletedCount = 0

      for (const backup of oldBackups) {
        if (await this.deleteBackup(backup.id)) {
          deletedCount++
        }
      }

      Logger.info(`${deletedCount} backups antigos removidos`)
      return deletedCount
    } catch (error) {
      Logger.error('Erro ao limpar backups antigos:', error)
      throw error
    }
  }

  /**
   * Obter estatísticas de backups
   */
  async getBackupStats(): Promise<{
    total_backups: number
    total_size: number
    backups_by_status: Record<string, number>
    backups_by_type: Record<string, number>
    recent_backups: BackupInfo[]
  }> {
    try {
      const [totalResult] = await this.db.query('SELECT COUNT(*) as count FROM backups') as any[]
      const [sizeResult] = await this.db.query('SELECT SUM(size) as total_size FROM backups WHERE status = "completed"') as any[]

      const statusResult = await this.db.query('SELECT status, COUNT(*) as count FROM backups GROUP BY status') as any[]
      const typeResult = await this.db.query('SELECT type, COUNT(*) as count FROM backups GROUP BY type') as any[]

      const backupsByStatus: Record<string, number> = {}
      statusResult.forEach((row: any) => {
        backupsByStatus[row.status] = row.count
      })

      const backupsByType: Record<string, number> = {}
      typeResult.forEach((row: any) => {
        backupsByType[row.type] = row.count
      })

      const recentBackups = await this.findAll(undefined, 10, 0)

      return {
        total_backups: totalResult.count || 0,
        total_size: sizeResult.total_size || 0,
        backups_by_status: backupsByStatus,
        backups_by_type: backupsByType,
        recent_backups: recentBackups
      }
    } catch (error) {
      Logger.error('Erro ao obter estatísticas de backups:', error)
      return {
        total_backups: 0,
        total_size: 0,
        backups_by_status: {},
        backups_by_type: {},
        recent_backups: []
      }
    }
  }

  /**
   * Download de backup
   */
  async getBackupDownloadPath(id: number): Promise<string | null> {
    try {
      const backup = await this.findById(id)

      if (!backup || backup.status !== 'completed') {
        return null
      }

      const filePath = path.join(this.backupDir, backup.filename)
      const exists = await this.fileService.fileExists(filePath)

      return exists ? filePath : null
    } catch (error) {
      Logger.error('Erro ao obter caminho de download do backup:', error)
      return null
    }
  }
}
