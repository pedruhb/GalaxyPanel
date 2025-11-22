import { IHestiaCPService } from '@/types'
import { Logger } from '@/utils/logger'
import { exec } from 'child_process'
import { promisify } from 'util'
import axios, { AxiosInstance } from 'axios'
import * as https from 'https'

const execAsync = promisify(exec)

export class HestiaCPService implements IHestiaCPService {
  private client: AxiosInstance
  private readonly apiUrl: string

  constructor() {
    const { host, port, protocol } = process.env.NODE_ENV === 'production'
      ? { host: 'localhost', port: 8083, protocol: 'https' as const }
      : {
          host: process.env.HESTIA_HOST || 'localhost',
          port: parseInt(process.env.HESTIA_PORT || '8083'),
          protocol: (process.env.HESTIA_PROTOCOL as 'http' | 'https') || 'https'
        }

    this.apiUrl = `${protocol}://${host}:${port}/api/`

    this.client = axios.create({
      baseURL: this.apiUrl,
      timeout: 30000,
      httpsAgent: new https.Agent({
        rejectUnauthorized: false // Para certificados auto-assinados
      })
    })
  }

  /**
   * Faz chamada para API do HestiaCP
   */
  private async apiCall(endpoint: string, params: Record<string, any>): Promise<any> {
    try {
      const formData = new URLSearchParams()
      formData.append('user', process.env.HESTIA_USERNAME || 'admin')
      formData.append('password', process.env.HESTIA_PASSWORD || '')

      Object.entries(params).forEach(([key, value]) => {
        formData.append(key, String(value))
      })

      const response = await this.client.post(endpoint, formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      })

      return response.data
    } catch (error) {
      Logger.error(`Erro na chamada API ${endpoint}:`, error)
      throw error
    }
  }

  /**
   * Cria conta de hospedagem no HestiaCP
   */
  async createAccount(username: string, password: string, email: string, plan: string): Promise<boolean> {
    try {
      Logger.info(`Criando conta HestiaCP: ${username}`)

      const result = await this.apiCall('', {
        cmd: 'v-add-user',
        arg1: username,
        arg2: password,
        arg3: email,
        arg4: plan,
        returncode: 'yes'
      })

      if (result === 0) {
        Logger.info(`Conta HestiaCP criada com sucesso: ${username}`)
        return true
      } else {
        Logger.error(`Erro ao criar conta HestiaCP: ${username}`, result)
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao criar conta HestiaCP: ${username}`, error)
      return false
    }
  }

  /**
   * Suspende conta no HestiaCP
   */
  async suspendAccount(username: string): Promise<boolean> {
    try {
      Logger.info(`Suspendendo conta HestiaCP: ${username}`)

      const result = await this.apiCall('', {
        cmd: 'v-suspend-user',
        arg1: username,
        returncode: 'yes'
      })

      if (result === 0) {
        Logger.info(`Conta HestiaCP suspensa: ${username}`)
        return true
      } else {
        Logger.error(`Erro ao suspender conta HestiaCP: ${username}`, result)
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao suspender conta HestiaCP: ${username}`, error)
      return false
    }
  }

  /**
   * Reativa conta no HestiaCP
   */
  async unsuspendAccount(username: string): Promise<boolean> {
    try {
      Logger.info(`Reativando conta HestiaCP: ${username}`)

      const result = await this.apiCall('', {
        cmd: 'v-unsuspend-user',
        arg1: username,
        returncode: 'yes'
      })

      if (result === 0) {
        Logger.info(`Conta HestiaCP reativada: ${username}`)
        return true
      } else {
        Logger.error(`Erro ao reativar conta HestiaCP: ${username}`, result)
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao reativar conta HestiaCP: ${username}`, error)
      return false
    }
  }

  /**
   * Remove conta do HestiaCP
   */
  async deleteAccount(username: string): Promise<boolean> {
    try {
      Logger.info(`Removendo conta HestiaCP: ${username}`)

      const result = await this.apiCall('', {
        cmd: 'v-delete-user',
        arg1: username,
        returncode: 'yes'
      })

      if (result === 0) {
        Logger.info(`Conta HestiaCP removida: ${username}`)
        return true
      } else {
        Logger.error(`Erro ao remover conta HestiaCP: ${username}`, result)
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao remover conta HestiaCP: ${username}`, error)
      return false
    }
  }

  /**
   * Adiciona domínio à conta
   */
  async addDomain(username: string, domain: string): Promise<boolean> {
    try {
      Logger.info(`Adicionando domínio ${domain} para ${username}`)

      const result = await this.apiCall('', {
        cmd: 'v-add-domain',
        arg1: username,
        arg2: domain,
        returncode: 'yes'
      })

      if (result === 0) {
        Logger.info(`Domínio adicionado: ${domain}`)
        return true
      } else {
        Logger.error(`Erro ao adicionar domínio: ${domain}`, result)
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao adicionar domínio ${domain}:`, error)
      return false
    }
  }

  /**
   * Remove domínio da conta
   */
  async removeDomain(username: string, domain: string): Promise<boolean> {
    try {
      Logger.info(`Removendo domínio ${domain} de ${username}`)

      const result = await this.apiCall('', {
        cmd: 'v-delete-domain',
        arg1: username,
        arg2: domain,
        returncode: 'yes'
      })

      if (result === 0) {
        Logger.info(`Domínio removido: ${domain}`)
        return true
      } else {
        Logger.error(`Erro ao remover domínio: ${domain}`, result)
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao remover domínio ${domain}:`, error)
      return false
    }
  }

  /**
   * Cria banco de dados para a conta
   */
  async createDatabase(username: string, dbName: string): Promise<boolean> {
    try {
      Logger.info(`Criando banco de dados ${dbName} para ${username}`)

      // Nome completo do banco: usuario_dbname
      const fullDbName = `${username}_${dbName}`

      const result = await this.apiCall('', {
        cmd: 'v-add-database',
        arg1: username,
        arg2: fullDbName,
        arg3: fullDbName, // usuário do banco
        arg4: username,   // senha (usando senha do usuário)
        returncode: 'yes'
      })

      if (result === 0) {
        Logger.info(`Banco de dados criado: ${fullDbName}`)
        return true
      } else {
        Logger.error(`Erro ao criar banco de dados: ${fullDbName}`, result)
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao criar banco de dados ${dbName}:`, error)
      return false
    }
  }

  /**
   * Lista domínios da conta
   */
  async listDomains(username: string): Promise<string[]> {
    try {
      const result = await this.apiCall('', {
        cmd: 'v-list-web-domains',
        arg1: username,
        format: 'json'
      })

      if (result && Array.isArray(result)) {
        return result
      }

      return []
    } catch (error) {
      Logger.error(`Erro ao listar domínios de ${username}:`, error)
      return []
    }
  }

  /**
   * Lista bancos de dados da conta
   */
  async listDatabases(username: string): Promise<string[]> {
    try {
      const result = await this.apiCall('', {
        cmd: 'v-list-databases',
        arg1: username,
        format: 'json'
      })

      if (result && Array.isArray(result)) {
        return result
      }

      return []
    } catch (error) {
      Logger.error(`Erro ao listar bancos de dados de ${username}:`, error)
      return []
    }
  }

  /**
   * Verifica status da conta
   */
  async getAccountStatus(username: string): Promise<any> {
    try {
      const result = await this.apiCall('', {
        cmd: 'v-list-user',
        arg1: username,
        format: 'json'
      })

      return result
    } catch (error) {
      Logger.error(`Erro ao obter status da conta ${username}:`, error)
      return null
    }
  }

  /**
   * Reinicia serviços do HestiaCP
   */
  async restartService(service: string): Promise<boolean> {
    try {
      Logger.info(`Reiniciando serviço: ${service}`)

      const { stdout, stderr } = await execAsync(`sudo systemctl restart ${service}`)

      if (stderr) {
        Logger.warn(`Aviso ao reiniciar ${service}:`, stderr)
      }

      Logger.info(`Serviço reiniciado: ${service}`, stdout)
      return true
    } catch (error) {
      Logger.error(`Erro ao reiniciar serviço ${service}:`, error)
      return false
    }
  }

  /**
   * Verifica se o HestiaCP está respondendo
   */
  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.apiCall('', {
        cmd: 'v-list-sys-info',
        format: 'json'
      })

      return result !== null
    } catch (error) {
      Logger.error('Health check do HestiaCP falhou:', error)
      return false
    }
  }

  /**
   * Obtém informações do sistema
   */
  async getSystemInfo(): Promise<any> {
    try {
      const result = await this.apiCall('', {
        cmd: 'v-list-sys-info',
        format: 'json'
      })

      return result
    } catch (error) {
      Logger.error('Erro ao obter informações do sistema:', error)
      return null
    }
  }

  /**
   * Lista todos os usuários
   */
  async listUsers(): Promise<string[]> {
    try {
      const result = await this.apiCall('', {
        cmd: 'v-list-users',
        format: 'json'
      })

      if (result && Array.isArray(result)) {
        return result
      }

      return []
    } catch (error) {
      Logger.error('Erro ao listar usuários:', error)
      return []
    }
  }

  /**
   * Adiciona registro DNS
   */
  async addDNSRecord(username: string, domain: string, record: string, type: string, value: string): Promise<boolean> {
    try {
      Logger.info(`Adicionando registro DNS: ${record} ${type} ${value} para ${domain}`)

      const result = await this.apiCall('', {
        cmd: 'v-add-dns-record',
        arg1: username,
        arg2: domain,
        arg3: record,
        arg4: type,
        arg5: value,
        returncode: 'yes'
      })

      if (result === 0) {
        Logger.info(`Registro DNS adicionado: ${record}`)
        return true
      } else {
        Logger.error(`Erro ao adicionar registro DNS: ${record}`, result)
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao adicionar registro DNS ${record}:`, error)
      return false
    }
  }

  /**
   * Remove registro DNS
   */
  async removeDNSRecord(username: string, domain: string, recordId: string): Promise<boolean> {
    try {
      Logger.info(`Removendo registro DNS: ${recordId} de ${domain}`)

      const result = await this.apiCall('', {
        cmd: 'v-delete-dns-record',
        arg1: username,
        arg2: domain,
        arg3: recordId,
        returncode: 'yes'
      })

      if (result === 0) {
        Logger.info(`Registro DNS removido: ${recordId}`)
        return true
      } else {
        Logger.error(`Erro ao remover registro DNS: ${recordId}`, result)
        return false
      }
    } catch (error) {
      Logger.error(`Erro ao remover registro DNS ${recordId}:`, error)
      return false
    }
  }
}
