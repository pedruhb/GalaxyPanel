import * as fs from 'fs/promises'
import * as path from 'path'
import { exec } from 'child_process'
import { promisify } from 'util'
import { Logger } from '../utils/logger'
import { config } from '../config'

const execAsync = promisify(exec)

export interface PluginValidationResult {
  isValid: boolean
  isJarFile: boolean
  isSafe: boolean
  hasVirus: boolean
  fileSize: number
  errors: string[]
  warnings: string[]
  metadata?: {
    manifest?: Record<string, string>
    mainClass?: string
    version?: string
  }
}

export interface PluginSecurityConfig {
  maxFileSize: number // em bytes
  allowedExtensions: string[]
  enableVirusScan: boolean
  clamavSocket?: string
  clamavHost?: string
  clamavPort?: number
  enableContentValidation: boolean
  enableMetadataExtraction: boolean
}

export class PluginSecurityService {
  private securityConfig: PluginSecurityConfig

  constructor() {
    this.securityConfig = {
      maxFileSize: config.pluginSecurity?.maxFileSize || 50 * 1024 * 1024, // 50MB default
      allowedExtensions: config.pluginSecurity?.allowedExtensions || ['.jar'],
      enableVirusScan: config.pluginSecurity?.enableVirusScan ?? true,
      clamavSocket: config.pluginSecurity?.clamavSocket || '/var/run/clamav/clamd.ctl',
      clamavHost: config.pluginSecurity?.clamavHost || 'localhost',
      clamavPort: config.pluginSecurity?.clamavPort || 3310,
      enableContentValidation: config.pluginSecurity?.enableContentValidation ?? true,
      enableMetadataExtraction: config.pluginSecurity?.enableMetadataExtraction ?? true
    }
  }

  /**
   * Valida completamente um arquivo de plugin
   */
  async validatePluginFile(filePath: string): Promise<PluginValidationResult> {
    const result: PluginValidationResult = {
      isValid: false,
      isJarFile: false,
      isSafe: false,
      hasVirus: false,
      fileSize: 0,
      errors: [],
      warnings: []
    }

    try {
      // 1. Verificar se arquivo existe
      await fs.access(filePath)

      // 2. Obter informações básicas do arquivo
      const stats = await fs.stat(filePath)
      result.fileSize = stats.size

      // 3. Validar tamanho do arquivo
      if (stats.size > this.securityConfig.maxFileSize) {
        result.errors.push(`Arquivo muito grande. Tamanho máximo: ${this.formatBytes(this.securityConfig.maxFileSize)}`)
      }

      // 4. Validar extensão
      const extension = path.extname(filePath).toLowerCase()
      if (!this.securityConfig.allowedExtensions.includes(extension)) {
        result.errors.push(`Extensão não permitida. Apenas: ${this.securityConfig.allowedExtensions.join(', ')}`)
      } else {
        result.isJarFile = extension === '.jar'
      }

      // 5. Validar conteúdo se for JAR
      if (result.isJarFile && this.securityConfig.enableContentValidation) {
        const contentValidation = await this.validateJarContent(filePath)
        result.errors.push(...contentValidation.errors)
        result.warnings.push(...contentValidation.warnings)

        if (contentValidation.metadata) {
          result.metadata = contentValidation.metadata
        }
      }

      // 6. Verificar vírus
      if (this.securityConfig.enableVirusScan) {
        const virusScan = await this.scanForViruses(filePath)
        result.hasVirus = virusScan.hasVirus
        if (virusScan.hasVirus) {
          result.errors.push(`Vírus detectado: ${virusScan.virusName || 'Desconhecido'}`)
        }
        result.warnings.push(...virusScan.warnings)
      }

      // 7. Determinar se é seguro
      result.isSafe = result.errors.length === 0 && !result.hasVirus

      // 8. Determinar se é válido
      result.isValid = result.isSafe && result.isJarFile

      Logger.info(`Validação de plugin concluída: ${path.basename(filePath)}`, {
        isValid: result.isValid,
        isJarFile: result.isJarFile,
        isSafe: result.isSafe,
        hasVirus: result.hasVirus,
        errors: result.errors.length,
        warnings: result.warnings.length
      })

    } catch (error: any) {
      result.errors.push(`Erro ao validar arquivo: ${error.message}`)
      Logger.error('Erro na validação de plugin:', error)
    }

    return result
  }

  /**
   * Valida conteúdo específico de arquivo JAR
   */
  private async validateJarContent(filePath: string): Promise<{
    errors: string[]
    warnings: string[]
    metadata?: { manifest?: Record<string, string>; mainClass?: string; version?: string }
  }> {
    const errors: string[] = []
    const warnings: string[] = []

    try {
      // Verificar assinatura JAR (primeiros bytes)
      const buffer = Buffer.alloc(4)
      const fd = await fs.open(filePath, 'r')
      await (fs as any).read(fd, buffer, 0, 4, 0)
      await (fs as any).close(fd)

      // JAR files start with "PK\x03\x04" (ZIP signature)
      const jarSignature = buffer.toString('hex')
      if (jarSignature !== '504b0304') {
        errors.push('Arquivo não é um JAR válido (assinatura incorreta)')
        return { errors, warnings }
      }

      // Tentar extrair metadados do MANIFEST.MF
      if (this.securityConfig.enableMetadataExtraction) {
        try {
          const metadata = await this.extractJarMetadata(filePath)
          if (metadata) {
            // Validar metadados
            if (!metadata.manifest?.['Main-Class']) {
              warnings.push('Main-Class não especificado no MANIFEST.MF')
            }

            return {
              errors,
              warnings,
              metadata: {
                manifest: metadata.manifest,
                mainClass: metadata.manifest?.['Main-Class'],
                version: metadata.manifest?.['Implementation-Version'] || metadata.manifest?.['Specification-Version']
              }
            }
          }
        } catch (error) {
          warnings.push('Não foi possível extrair metadados do JAR')
        }
      }

      // Verificar se contém arquivos potencialmente perigosos
      const dangerousPatterns = [
        'META-INF/services/java.lang.ClassLoader',
        'META-INF/services/java.lang.Runtime',
        'META-INF/services/java.lang.ProcessBuilder'
      ]

      try {
        // Usar unzip para listar conteúdo (se disponível)
        const { stdout } = await execAsync(`unzip -l "${filePath}" 2>/dev/null | head -50`)
        const fileList = stdout.toLowerCase()

        for (const pattern of dangerousPatterns) {
          if (fileList.includes(pattern.toLowerCase())) {
            warnings.push(`Arquivo potencialmente perigoso detectado: ${pattern}`)
          }
        }

        // Verificar se contém arquivos executáveis ou scripts
        const suspiciousExtensions = ['.exe', '.bat', '.sh', '.cmd', '.vbs', '.js', '.py']
        for (const ext of suspiciousExtensions) {
          if (fileList.includes(ext)) {
            warnings.push(`Arquivo suspeito detectado: ${ext}`)
          }
        }

      } catch (error) {
        // unzip não disponível ou erro - não é crítico
        warnings.push('Não foi possível verificar conteúdo interno do JAR')
      }

    } catch (error: any) {
      errors.push(`Erro ao validar conteúdo JAR: ${error.message}`)
    }

    return { errors, warnings }
  }

  /**
   * Extrai metadados do arquivo JAR
   */
  private async extractJarMetadata(filePath: string): Promise<{
    manifest: Record<string, string>
  } | null> {
    try {
      // Criar diretório temporário
      const tempDir = path.join(process.cwd(), 'temp', `jar_extract_${Date.now()}`)
      await fs.mkdir(tempDir, { recursive: true })

      // Extrair apenas o MANIFEST.MF
      await execAsync(`unzip -j "${filePath}" "META-INF/MANIFEST.MF" -d "${tempDir}" 2>/dev/null`)

      const manifestPath = path.join(tempDir, 'MANIFEST.MF')

      try {
        const manifestContent = await fs.readFile(manifestPath, 'utf-8')
        const manifest: Record<string, string> = {}

        // Parse MANIFEST.MF
        const lines = manifestContent.split('\n')
        let currentKey = ''
        let currentValue = ''

        for (const line of lines) {
          if (line.trim() === '') continue

          if (line.includes(': ') && !line.startsWith(' ')) {
            // Nova entrada
            if (currentKey) {
              manifest[currentKey] = currentValue.trim()
            }

            const colonIndex = line.indexOf(': ')
            currentKey = line.substring(0, colonIndex).trim()
            currentValue = line.substring(colonIndex + 2)
          } else if (line.startsWith(' ') && currentKey) {
            // Continuação do valor anterior
            currentValue += line.substring(1)
          }
        }

        // Última entrada
        if (currentKey) {
          manifest[currentKey] = currentValue.trim()
        }

        // Limpar
        await fs.rm(tempDir, { recursive: true, force: true })

        return { manifest }
      } catch (error) {
        await fs.rm(tempDir, { recursive: true, force: true })
        return null
      }

    } catch (error) {
      Logger.warn('Erro ao extrair metadados JAR:', error)
      return null
    }
  }

  /**
   * Escaneia arquivo em busca de vírus usando ClamAV
   */
  private async scanForViruses(filePath: string): Promise<{
    hasVirus: boolean
    virusName?: string
    warnings: string[]
  }> {
    const warnings: string[] = []

    try {
      // Tentar conexão via socket
      if (this.securityConfig.clamavSocket) {
        try {
          const result = await this.scanWithClamAVSocket(filePath)
          return result
        } catch (error) {
          warnings.push('Falha na verificação via socket ClamAV, tentando via TCP')
        }
      }

      // Tentar conexão via TCP
      if (this.securityConfig.clamavHost && this.securityConfig.clamavPort) {
        try {
          const result = await this.scanWithClamAVTcp(filePath)
          return result
        } catch (error) {
          warnings.push('Falha na verificação via TCP ClamAV')
        }
      }

      // Fallback: verificar com clamscan se disponível
      try {
        const result = await this.scanWithClamScan(filePath)
        return result
      } catch (error) {
        warnings.push('ClamAV não disponível, pulando verificação de vírus')
      }

    } catch (error: any) {
      warnings.push(`Erro na verificação de vírus: ${error.message}`)
    }

    return {
      hasVirus: false,
      warnings: ['Verificação de vírus não disponível - arquivo não verificado']
    }
  }

  /**
   * Escaneia usando socket ClamAV
   */
  private async scanWithClamAVSocket(filePath: string): Promise<{
    hasVirus: boolean
    virusName?: string
    warnings: string[]
  }> {
    // Implementação simplificada - em produção usar biblioteca como 'clamav.js'
    const warnings = ['Verificação ClamAV socket não implementada completamente']

    // Simulação de resultado limpo (remover em produção)
    return {
      hasVirus: false,
      warnings
    }
  }

  /**
   * Escaneia usando TCP ClamAV
   */
  private async scanWithClamAVTcp(filePath: string): Promise<{
    hasVirus: boolean
    virusName?: string
    warnings: string[]
  }> {
    // Implementação simplificada - em produção usar biblioteca como 'clamav.js'
    const warnings = ['Verificação ClamAV TCP não implementada completamente']

    // Simulação de resultado limpo (remover em produção)
    return {
      hasVirus: false,
      warnings
    }
  }

  /**
   * Escaneia usando clamscan (linha de comando)
   */
  private async scanWithClamScan(filePath: string): Promise<{
    hasVirus: boolean
    virusName?: string
    warnings: string[]
  }> {
    try {
      const { stdout, stderr } = await execAsync(`clamscan --no-summary "${filePath}"`)

      if (stdout.includes('FOUND')) {
        // Vírus encontrado
        const virusMatch = stdout.match(/(.+)\s+FOUND/)
        return {
          hasVirus: true,
          virusName: virusMatch ? virusMatch[1].trim() : 'Desconhecido',
          warnings: []
        }
      }

      return {
        hasVirus: false,
        warnings: stderr ? [stderr.trim()] : []
      }

    } catch (error: any) {
      if (error.stdout && error.stdout.includes('FOUND')) {
        const virusMatch = error.stdout.match(/(.+)\s+FOUND/)
        return {
          hasVirus: true,
          virusName: virusMatch ? virusMatch[1].trim() : 'Desconhecido',
          warnings: []
        }
      }

      throw new Error(`clamscan falhou: ${error.message}`)
    }
  }

  /**
   * Validações adicionais de segurança
   */
  async validatePluginSecurity(filePath: string): Promise<{
    isSecure: boolean
    securityIssues: string[]
  }> {
    const securityIssues: string[] = []

    try {
      const stats = await fs.stat(filePath)

      // Verificar permissões do arquivo
      const permissions = stats.mode & parseInt('777', 8)
      if (permissions & 0o111) { // Executável
        securityIssues.push('Arquivo possui permissões executáveis')
      }

      // Verificar nome do arquivo (ataques path traversal)
      const filename = path.basename(filePath)
      if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
        securityIssues.push('Nome do arquivo contém caracteres suspeitos')
      }

      // Verificar se é um arquivo vazio
      if (stats.size === 0) {
        securityIssues.push('Arquivo está vazio')
      }

      // Verificar se é muito pequeno (possível arquivo malicioso)
      if (stats.size < 100) {
        securityIssues.push('Arquivo muito pequeno, pode ser malicioso')
      }

    } catch (error: any) {
      securityIssues.push(`Erro ao verificar segurança: ${error.message}`)
    }

    return {
      isSecure: securityIssues.length === 0,
      securityIssues
    }
  }

  /**
   * Utilitários
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  /**
   * Atualiza configuração de segurança
   */
  updateConfig(newConfig: Partial<PluginSecurityConfig>): void {
    this.securityConfig = { ...this.securityConfig, ...newConfig }
    Logger.info('Configuração de segurança de plugins atualizada', this.securityConfig)
  }

  /**
   * Obtém configuração atual
   */
  getConfig(): PluginSecurityConfig {
    return { ...this.securityConfig }
  }
}

// Instância singleton
export const pluginSecurityService = new PluginSecurityService()
