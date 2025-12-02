import * as fs from 'fs/promises'
import * as path from 'path'
import { exec } from 'child_process'
import { promisify } from 'util'
import { Logger } from '../utils/logger'
import { config } from '../config'

const execAsync = promisify(exec)

export interface BadgeValidationResult {
  isValid: boolean
  isImageFile: boolean
  isSafe: boolean
  hasVirus: boolean
  fileSize: number
  imageDimensions?: {
    width: number
    height: number
  }
  errors: string[]
  warnings: string[]
}

export interface BadgeSecurityConfig {
  maxFileSize: number // em bytes
  allowedExtensions: string[]
  enableVirusScan: boolean
  enableImageValidation: boolean
  enableDimensionCheck: boolean
  maxWidth: number
  maxHeight: number
}

export class BadgeSecurityService {
  private securityConfig: BadgeSecurityConfig

  constructor() {
    this.securityConfig = {
      maxFileSize: config.badges?.maxFileSize || 1024 * 1024, // 1MB default
      allowedExtensions: config.badges?.allowedExtensions || ['gif'],
      enableVirusScan: config.badges?.enableVirusScan ?? true,
      enableImageValidation: config.badges?.enableImageValidation ?? true,
      enableDimensionCheck: config.badges?.enableDimensionCheck ?? false,
      maxWidth: config.badges?.maxWidth || 256,
      maxHeight: config.badges?.maxHeight || 256
    }
  }

  /**
   * Valida arquivo de emblema
   */
  async validateBadgeFile(filePath: string, originalName: string): Promise<BadgeValidationResult> {
    const result: BadgeValidationResult = {
      isValid: false,
      isImageFile: false,
      isSafe: false,
      hasVirus: false,
      fileSize: 0,
      errors: [],
      warnings: []
    }

    try {
      // Verificar se arquivo existe
      const stats = await fs.stat(filePath)
      result.fileSize = stats.size

      // Verificar tamanho do arquivo
      if (result.fileSize > this.securityConfig.maxFileSize) {
        result.errors.push(`Arquivo muito grande. Tamanho máximo: ${this.formatBytes(this.securityConfig.maxFileSize)}`)
        return result
      }

      // Verificar extensão
      const extension = path.extname(originalName).toLowerCase().slice(1)
      if (!this.securityConfig.allowedExtensions.includes(extension)) {
        result.errors.push(`Tipo de arquivo não permitido. Apenas ${this.securityConfig.allowedExtensions.join(', ')} são aceitos.`)
        return result
      }

      result.isImageFile = true

      // Verificar se é uma imagem válida (para tipos que não são SVG)
      if (extension !== 'svg' && this.securityConfig.enableImageValidation) {
        const imageValidation = await this.validateImageFile(filePath, extension)
        if (!imageValidation.isValid) {
          result.errors.push(...imageValidation.errors)
          return result
        }
        result.imageDimensions = imageValidation.dimensions
      }

      // Verificar dimensões se habilitado
      if (this.securityConfig.enableDimensionCheck && result.imageDimensions) {
        if (result.imageDimensions.width > this.securityConfig.maxWidth ||
            result.imageDimensions.height > this.securityConfig.maxHeight) {
          result.errors.push(`Imagem muito grande. Dimensões máximas: ${this.securityConfig.maxWidth}x${this.securityConfig.maxHeight}px`)
          return result
        }
      }

      // Verificar vírus se habilitado
      if (this.securityConfig.enableVirusScan) {
        const virusScan = await this.scanForViruses(filePath)
        result.hasVirus = virusScan.hasVirus
        if (virusScan.hasVirus) {
          result.errors.push(`Vírus detectado: ${virusScan.virusName || 'Desconhecido'}`)
        }
        result.warnings.push(...virusScan.warnings)
      }

      // Se chegou até aqui, arquivo é válido
      result.isValid = result.errors.length === 0
      result.isSafe = !result.hasVirus

      return result
    } catch (error) {
      Logger.error('Erro ao validar arquivo de emblema:', error)
      result.errors.push('Erro interno ao validar arquivo')
      return result
    }
  }

  /**
   * Valida se arquivo é uma imagem válida
   */
  private async validateImageFile(filePath: string, extension: string): Promise<{
    isValid: boolean
    dimensions?: { width: number; height: number }
    errors: string[]
  }> {
    try {
      // Para arquivos PNG, JPG, GIF, podemos tentar ler o cabeçalho
      const buffer = await fs.readFile(filePath)

      if (extension === 'png') {
        if (buffer.length < 24 || buffer.slice(0, 8).toString('hex') !== '89504e470d0a1a0a') {
          return { isValid: false, errors: ['Arquivo PNG inválido'] }
        }

        // Ler dimensões PNG (bytes 16-23)
        const width = buffer.readUInt32BE(16)
        const height = buffer.readUInt32BE(20)
        return { isValid: true, dimensions: { width, height }, errors: [] }
      }

      if (extension === 'jpg' || extension === 'jpeg') {
        if (buffer.length < 2 || buffer.slice(0, 2).toString('hex') !== 'ffd8') {
          return { isValid: false, errors: ['Arquivo JPEG inválido'] }
        }

        // Para JPEG, é mais complexo ler dimensões, vamos aceitar como válido por enquanto
        return { isValid: true, errors: [] }
      }

      if (extension === 'gif') {
        if (buffer.length < 6 || !buffer.slice(0, 6).equals(Buffer.from('GIF87a')) &&
            !buffer.slice(0, 6).equals(Buffer.from('GIF89a'))) {
          return { isValid: false, errors: ['Arquivo GIF inválido'] }
        }

        // Ler dimensões GIF (bytes 6-9)
        const width = buffer.readUInt16LE(6)
        const height = buffer.readUInt16LE(8)
        return { isValid: true, dimensions: { width, height }, errors: [] }
      }

      return { isValid: true, errors: [] }
    } catch (error) {
      Logger.error('Erro ao validar imagem:', error)
      return { isValid: false, errors: ['Erro ao validar imagem'] }
    }
  }

  /**
   * Escaneia arquivo em busca de vírus usando ClamAV
   */
  async scanForViruses(filePath: string): Promise<{
    hasVirus: boolean
    virusName?: string
    warnings: string[]
  }> {
    const result = {
      hasVirus: false,
      virusName: undefined as string | undefined,
      warnings: [] as string[]
    }

    try {
      // Tentar diferentes métodos de escaneamento ClamAV
      try {
        // Método 1: Socket ClamAV
        const socketResult = await this.scanWithClamAVSocket(filePath)
        if (socketResult.hasVirus !== null) {
          result.hasVirus = socketResult.hasVirus
          result.virusName = socketResult.virusName
          return result
        }
      } catch (error) {
        Logger.warn('Falha no escaneamento via socket ClamAV:', error)
      }

      try {
        // Método 2: TCP ClamAV
        const tcpResult = await this.scanWithClamAVTcp(filePath)
        if (tcpResult.hasVirus !== null) {
          result.hasVirus = tcpResult.hasVirus
          result.virusName = tcpResult.virusName
          return result
        }
      } catch (error) {
        Logger.warn('Falha no escaneamento via TCP ClamAV:', error)
      }

      // Fallback: verificar com clamscan se disponível
      try {
        const clamscanResult = await this.scanWithClamScan(filePath)
        result.hasVirus = clamscanResult.hasVirus
        result.virusName = clamscanResult.virusName
        return result
      } catch (error) {
        Logger.warn('Falha no escaneamento com clamscan:', error)
        result.warnings.push('Não foi possível escanear vírus - ClamAV não está disponível')
        return result
      }
    } catch (error) {
      Logger.error('Erro geral no escaneamento de vírus:', error)
      result.warnings.push('Erro ao escanear arquivo em busca de vírus')
      return result
    }
  }

  /**
   * Escaneia usando socket ClamAV
   */
  private async scanWithClamAVSocket(filePath: string): Promise<{
    hasVirus: boolean | null
    virusName?: string
  }> {
    // Implementação simplificada - em produção seria necessário conectar ao socket
    // Por enquanto, retorna null para indicar que não conseguiu escanear
    return { hasVirus: null }
  }

  /**
   * Escaneia usando TCP ClamAV
   */
  private async scanWithClamAVTcp(filePath: string): Promise<{
    hasVirus: boolean | null
    virusName?: string
  }> {
    // Implementação simplificada - em produção seria necessário conectar via TCP
    // Por enquanto, retorna null para indicar que não conseguiu escanear
    return { hasVirus: null }
  }

  /**
   * Escaneia usando clamscan (linha de comando)
   */
  private async scanWithClamScan(filePath: string): Promise<{
    hasVirus: boolean
    virusName?: string
  }> {
    try {
      const { stdout, stderr } = await execAsync(`clamscan --no-summary "${filePath}"`)

      // Verificar se encontrou vírus
      if (stdout.includes('FOUND')) {
        const virusMatch = stdout.match(/(.+)\s+FOUND/)
        return {
          hasVirus: true,
          virusName: virusMatch ? virusMatch[1].trim() : 'Desconhecido'
        }
      }

      return { hasVirus: false }
    } catch (error: any) {
      // Se o comando falhou, verificar stderr por vírus
      if (error.stdout && error.stdout.includes('FOUND')) {
        const virusMatch = error.stdout.match(/(.+)\s+FOUND/)
        return {
          hasVirus: true,
          virusName: virusMatch ? virusMatch[1].trim() : 'Desconhecido'
        }
      }

      throw new Error(`clamscan falhou: ${error.message}`)
    }
  }

  /**
   * Formatar bytes para leitura humana
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
}
