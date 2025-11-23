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

  // Métodos de backup manual removidos - agora usamos apenas API do HestiaCP

  /**
   * Restaurar backup usando API do HestiaCP
   */
  async restoreBackup(request: RestoreRequest): Promise<void> {
    try {
      // Buscar informações do backup
      const backup = await this.findById(request.backup_id)
      if (!backup) {
        throw new Error('Backup não encontrado')
      }

      // Buscar servidor
      const server = await this.serverService.findById(backup.server_id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // Obter lista de backups disponíveis do HestiaCP
      const backups = await this.hestiaService.listBackups(server.usuario)
      
      // O backupName deve ser passado no request ou extraído do filename
      // Por enquanto, vamos usar o nome do arquivo sem extensão
      const backupName = backup.filename.replace(/\.(tar|tar\.gz)$/, '')

      // Verificar se o backup existe na lista do HestiaCP
      if (!backups[backupName]) {
        throw new Error(`Backup ${backupName} não encontrado no HestiaCP`)
      }

      // Registrar início da restauração
      await this.logService.logAdminAction(
        request.admin_id,
        'RESTORE_STARTED',
        `Iniciando restauração do backup ${backup.id} via HestiaCP`,
        backup.server_id
      )

      // Restaurar backup via API do HestiaCP
      const success = await this.hestiaService.restoreBackup(server.usuario, backupName)
      if (!success) {
        throw new Error('Falha ao restaurar backup via HestiaCP')
      }

      // Registrar sucesso
      await this.logService.logAdminAction(
        request.admin_id,
        'RESTORE_COMPLETED',
        `Restauração do backup ${backup.id} concluída via HestiaCP`,
        backup.server_id
      )

      Logger.info(`Restauração do backup ${request.backup_id} concluída via HestiaCP`)
    } catch (error: any) {
      Logger.error('Erro na restauração:', error)

      // Registrar falha
      await this.logService.logAdminAction(
        request.admin_id,
        'RESTORE_FAILED',
        `Falha na restauração: ${error.message}`,
        undefined
      )

      throw error
    }
  }

  /**
   * Listar backups - obtém da API do HestiaCP e sincroniza com banco local
   */
  async findAll(serverId?: number, limit: number = 50, offset: number = 0): Promise<BackupInfo[]> {
    try {
      // Se serverId foi fornecido, buscar backups do HestiaCP
      if (serverId) {
        const server = await this.serverService.findById(serverId)
        if (server) {
          const hestiaBackups = await this.hestiaService.listBackups(server.usuario)
          
          // Converter backups do HestiaCP para formato BackupInfo
          const backups: BackupInfo[] = []
          let index = 0
          
          for (const [backupName, backupData] of Object.entries(hestiaBackups)) {
            if (index >= offset && backups.length < limit) {
              backups.push({
                id: index + 1, // ID temporário
                server_id: serverId,
                type: 'full', // HestiaCP faz backup completo
                filename: backupName,
                size: (backupData as any).SIZE ? parseInt((backupData as any).SIZE) * 1024 * 1024 : 0, // Converter MB para bytes
                status: 'completed',
                description: `Backup do HestiaCP - ${(backupData as any).DATE || ''}`,
                created_by: 0,
                created_at: new Date((backupData as any).DATE || new Date()),
                completed_at: new Date((backupData as any).DATE || new Date())
              })
            }
            index++
          }
          
          return backups
        }
      }

      // Caso contrário, buscar do banco local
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
   * Download de backup - os backups estão no HestiaCP, não localmente
   * Retorna null pois o download deve ser feito diretamente do HestiaCP
   */
  async getBackupDownloadPath(id: number): Promise<string | null> {
    try {
      const backup = await this.findById(id)

      if (!backup || backup.status !== 'completed') {
        return null
      }

      // Backups estão no HestiaCP, não localmente
      // O download deve ser feito via SSH/SCP do diretório /backup/ do HestiaCP
      // Retornar null indica que o arquivo não está disponível localmente
      return null
    } catch (error) {
      Logger.error('Erro ao obter caminho de download do backup:', error)
      return null
    }
  }
}
