import { IFileService } from '@/types'
import { Logger } from '@/utils/logger'
import { createReadStream, createWriteStream, copyFile, access, constants } from 'fs'
import { mkdir, unlink } from 'fs/promises'
import path from 'path'
import axios from 'axios'
import { Client } from 'ssh2'
import { config } from '@/config'

export class FileService implements IFileService {
  /**
   * Faz upload de arquivo para o servidor
   */
  async upload(file: Express.Multer.File, destination: string): Promise<string> {
    try {
      // Garante que o diretório existe
      await mkdir(path.dirname(destination), { recursive: true })

      // Move o arquivo
      const readStream = createReadStream(file.path)
      const writeStream = createWriteStream(destination)

      return new Promise((resolve, reject) => {
        readStream.pipe(writeStream)
          .on('finish', () => {
            // Remove arquivo temporário
            unlink(file.path).catch(err => Logger.warn('Erro ao remover arquivo temporário:', err))
            resolve(destination)
          })
          .on('error', reject)
      })
    } catch (error) {
      Logger.error('Erro no upload de arquivo:', error)
      throw error
    }
  }

  /**
   * Baixa arquivo de uma URL
   */
  async download(url: string, filename: string): Promise<boolean> {
    try {
      const response = await axios.get(url, {
        responseType: 'stream',
        timeout: 30000
      })

      // Garante que o diretório existe
      await mkdir(path.dirname(filename), { recursive: true })

      const writer = createWriteStream(filename)

      return new Promise((resolve, reject) => {
        response.data.pipe(writer)
        writer.on('finish', () => resolve(true))
        writer.on('error', reject)
      })
    } catch (error) {
      Logger.error('Erro ao baixar arquivo:', error)
      return false
    }
  }

  /**
   * Remove um arquivo
   */
  async delete(filePath: string): Promise<boolean> {
    try {
      await unlink(filePath)
      Logger.info(`Arquivo removido: ${filePath}`)
      return true
    } catch (error) {
      Logger.error(`Erro ao remover arquivo ${filePath}:`, error)
      return false
    }
  }

  /**
   * Copia um arquivo
   */
  async copyFile(source: string, destination: string): Promise<boolean> {
    return this.copy(source, destination)
  }

  async ensureDirectory(dirPath: string): Promise<void> {
    try {
      await mkdir(dirPath, { recursive: true })
    } catch (error) {
      if ((error as any).code !== 'EEXIST') {
        throw error
      }
    }
  }

  async deleteFile(filePath: string): Promise<boolean> {
    return this.delete(filePath)
  }

  async fileExists(filePath: string): Promise<boolean> {
    try {
      const fs = await import('fs/promises')
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  }

  async readFile(filePath: string): Promise<string> {
    const fs = await import('fs/promises')
    return fs.readFile(filePath, 'utf8')
  }

  async copy(source: string, destination: string): Promise<boolean> {
    try {
      // Garante que o diretório de destino existe
      await mkdir(path.dirname(destination), { recursive: true })

      const fs = await import('fs/promises')
      await fs.copyFile(source, destination)
      Logger.info(`Arquivo copiado de ${source} para ${destination}`)
      return true
    } catch (error) {
      Logger.error(`Erro ao copiar arquivo de ${source} para ${destination}:`, error)
      return false
    }
  }

  /**
   * Verifica se um arquivo existe
   */
  async exists(filePath: string): Promise<boolean> {
    try {
      const fs = await import('fs/promises')
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  }

  /**
   * Obtém informações do arquivo
   */
  async getFileInfo(filePath: string): Promise<any> {
    try {
      const stats = await import('fs/promises').then(fs => fs.stat(filePath))
      return {
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        isDirectory: stats.isDirectory(),
        isFile: stats.isFile()
      }
    } catch (error) {
      Logger.error(`Erro ao obter informações do arquivo ${filePath}:`, error)
      return null
    }
  }

  /**
   * Lista arquivos em um diretório
   */
  async listDirectory(dirPath: string): Promise<string[]> {
    try {
      const fs = await import('fs/promises')
      const files = await fs.readdir(dirPath)
      return files
    } catch (error) {
      Logger.error(`Erro ao listar diretório ${dirPath}:`, error)
      return []
    }
  }

  /**
   * Cria diretório recursivamente
   */
  async createDirectory(dirPath: string): Promise<boolean> {
    try {
      await mkdir(dirPath, { recursive: true })
      return true
    } catch (error) {
      Logger.error(`Erro ao criar diretório ${dirPath}:`, error)
      return false
    }
  }

  /**
   * Remove diretório recursivamente
   */
  async removeDirectory(dirPath: string): Promise<boolean> {
    try {
      const fs = await import('fs/promises')
      await fs.rm(dirPath, { recursive: true, force: true })
      Logger.info(`Diretório removido: ${dirPath}`)
      return true
    } catch (error) {
      Logger.error(`Erro ao remover diretório ${dirPath}:`, error)
      return false
    }
  }

  /**
   * Comprime arquivos em ZIP
   */
  async createZip(files: string[], zipPath: string): Promise<boolean> {
    try {
      const archiver = require('archiver')
      const output = createWriteStream(zipPath)
      const archive = archiver('zip', { zlib: { level: 9 } })

      return new Promise((resolve, reject) => {
        output.on('close', () => {
          Logger.info(`ZIP criado com ${archive.pointer()} bytes`)
          resolve(true)
        })

        output.on('error', (err: Error) => {
          Logger.error('Erro ao criar ZIP:', err)
          reject(err)
        })

        archive.on('error', (err: Error) => {
          Logger.error('Erro no archiver:', err)
          reject(err)
        })

        archive.pipe(output)

        files.forEach(file => {
          archive.file(file, { name: path.basename(file) })
        })

        archive.finalize()
      })
    } catch (error) {
      Logger.error('Erro ao criar ZIP:', error)
      return false
    }
  }

  /**
   * Extrai arquivo ZIP
   */
  async extractZip(zipPath: string, destination: string): Promise<boolean> {
    try {
      const AdmZip = require('adm-zip')
      const zip = new AdmZip(zipPath)
      zip.extractAllTo(destination, true)
      Logger.info(`ZIP extraído para: ${destination}`)
      return true
    } catch (error) {
      Logger.error('Erro ao extrair ZIP:', error)
      return false
    }
  }

  /**
   * Calcula hash MD5 do arquivo
   */
  async getFileHash(filePath: string): Promise<string | null> {
    try {
      const crypto = require('crypto')
      const fs = await import('fs/promises')
      const fileBuffer = await fs.readFile(filePath)
      const hash = crypto.createHash('md5').update(fileBuffer).digest('hex')
      return hash
    } catch (error) {
      Logger.error(`Erro ao calcular hash do arquivo ${filePath}:`, error)
      return null
    }
  }

  /**
   * Valida tipo de arquivo
   */
  validateFileType(filename: string, allowedTypes: string[]): boolean {
    const ext = path.extname(filename).toLowerCase().substring(1)
    return allowedTypes.includes(ext)
  }

  /**
   * Sanitiza nome de arquivo
   */
  sanitizeFilename(filename: string): string {
    return filename.replace(/[^a-zA-Z0-9.-]/g, '_')
  }
}
