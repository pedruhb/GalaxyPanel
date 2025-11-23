import axios, { AxiosInstance } from 'axios'
import { Logger } from '@/utils/Logger'
import * as crypto from 'crypto'

interface HestiaCPConfig {
  host: string
  port: number
  username: string
  password: string
  protocol: 'http' | 'https'
}

interface HestiaCPAccount {
  username: string
  domain: string
  email: string
  package: string
  password: string
}

interface HestiaCPDatabase {
  name: string
  user: string
  password: string
}

export class HestiaCPService {
  private client: AxiosInstance
  private config: HestiaCPConfig

  constructor() {
    this.config = {
      host: process.env.HESTIA_HOST || 'localhost',
      port: parseInt(process.env.HESTIA_PORT || '8083'),
      username: process.env.HESTIA_USERNAME || 'admin',
      password: process.env.HESTIA_PASSWORD || '',
      protocol: (process.env.HESTIA_PROTOCOL || 'https') as 'http' | 'https'
    }

    this.client = axios.create({
      baseURL: `${this.config.protocol}://${this.config.host}:${this.config.port}/api/`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    })
  }

  /**
   * Generate authentication hash for HestiaCP API
   */
  private generateAuthHash(): string {
    const timestamp = Math.floor(Date.now() / 1000)
    const hash = crypto.createHash('sha256')
      .update(`${timestamp}${this.config.password}`)
      .digest('hex')
    return `${this.config.username}:${hash}:${timestamp}`
  }

  /**
   * Make API request to HestiaCP
   */
  private async makeRequest(cmd: string, params: Record<string, any> = {}): Promise<any> {
    try {
      const formData = new URLSearchParams()
      formData.append('hash', this.generateAuthHash())
      formData.append('cmd', cmd)

      // Add parameters
      Object.entries(params).forEach(([key, value]) => {
        formData.append(key, String(value))
      })

      const response = await this.client.post('', formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      })

      if (response.data && response.data.error) {
        throw new Error(`HestiaCP API Error: ${response.data.error}`)
      }

      Logger.info(`HestiaCP API call: ${cmd}`, { params, response: response.data })
      return response.data

    } catch (error: any) {
      Logger.error(`HestiaCP API request failed: ${cmd}`, error)
      throw new Error(`HestiaCP API Error: ${error.message}`)
    }
  }

  /**
   * Test connection to HestiaCP
   */
  async testConnection(): Promise<boolean> {
    try {
      const result = await this.makeRequest('v-list-sys-info')
      return result && !result.error
    } catch (error) {
      Logger.error('HestiaCP connection test failed:', error)
      return false
    }
  }

  /**
   * Create a hosting account in HestiaCP
   */
  async createAccount(account: HestiaCPAccount): Promise<any> {
    Logger.info(`Creating HestiaCP account: ${account.username}`)

    // Create user account
    await this.makeRequest('v-add-user', {
      user: account.username,
      password: account.password,
      email: account.email,
      package: account.package,
      fname: account.username,
      lname: 'User'
    })

    // Add domain
    await this.makeRequest('v-add-domain', {
      user: account.username,
      domain: account.domain
    })

    // Configure PHP for the domain
    await this.makeRequest('v-add-web-domain-backend', {
      user: account.username,
      domain: account.domain,
      backend: 'PHP-8_1'
    })

    Logger.info(`HestiaCP account created successfully: ${account.username}`)
    return { success: true, username: account.username, domain: account.domain }
  }

  /**
   * Suspend a hosting account
   */
  async suspendAccount(username: string): Promise<any> {
    Logger.info(`Suspending HestiaCP account: ${username}`)

    await this.makeRequest('v-suspend-user', {
      user: username
    })

    Logger.info(`HestiaCP account suspended: ${username}`)
    return { success: true }
  }

  /**
   * Unsuspend a hosting account
   */
  async unsuspendAccount(username: string): Promise<any> {
    Logger.info(`Unsuspending HestiaCP account: ${username}`)

    await this.makeRequest('v-unsuspend-user', {
      user: username
    })

    Logger.info(`HestiaCP account unsuspended: ${username}`)
    return { success: true }
  }

  /**
   * Terminate a hosting account
   */
  async terminateAccount(username: string): Promise<any> {
    Logger.info(`Terminating HestiaCP account: ${username}`)

    await this.makeRequest('v-delete-user', {
      user: username,
      confirmed: 'yes'
    })

    Logger.info(`HestiaCP account terminated: ${username}`)
    return { success: true }
  }

  /**
   * Create database for Habbo server
   */
  async createDatabase(database: HestiaCPDatabase): Promise<any> {
    Logger.info(`Creating HestiaCP database: ${database.name}`)

    // Create database
    await this.makeRequest('v-add-database', {
      user: database.user,
      db: database.name,
      dbuser: database.user,
      dbpass: database.password
    })

    Logger.info(`HestiaCP database created: ${database.name}`)
    return { success: true, database: database.name, user: database.user }
  }

  /**
   * Delete database
   */
  async deleteDatabase(username: string, database: string): Promise<any> {
    Logger.info(`Deleting HestiaCP database: ${database}`)

    await this.makeRequest('v-delete-database', {
      user: username,
      db: database
    })

    Logger.info(`HestiaCP database deleted: ${database}`)
    return { success: true }
  }

  /**
   * Create FTP account for file access
   */
  async createFTPAccount(username: string, password: string, domain: string): Promise<any> {
    Logger.info(`Creating HestiaCP FTP account for: ${username}`)

    await this.makeRequest('v-add-web-domain-ftp', {
      user: username,
      domain: domain,
      ftp_user: username,
      ftp_password: password,
      ftp_path: '/'
    })

    Logger.info(`HestiaCP FTP account created: ${username}`)
    return { success: true, ftp_user: username, domain: domain }
  }

  /**
   * Get account information
   */
  async getAccountInfo(username: string): Promise<any> {
    const result = await this.makeRequest('v-list-user', {
      user: username,
      format: 'json'
    })

    return result
  }

  /**
   * Get disk usage for account
   */
  async getDiskUsage(username: string): Promise<any> {
    const result = await this.makeRequest('v-list-user-stats', {
      user: username,
      format: 'json'
    })

    return result
  }

  /**
   * Create SSL certificate for domain
   */
  async createSSL(username: string, domain: string): Promise<any> {
    Logger.info(`Creating SSL certificate for: ${domain}`)

    await this.makeRequest('v-add-letsencrypt-domain', {
      user: username,
      domain: domain
    })

    Logger.info(`SSL certificate created for: ${domain}`)
    return { success: true, domain: domain }
  }

  /**
   * Create email account for notifications
   */
  async createEmailAccount(username: string, email: string, password: string): Promise<any> {
    Logger.info(`Creating email account: ${email}`)

    await this.makeRequest('v-add-mail-domain', {
      user: username,
      domain: email.split('@')[1]
    })

    await this.makeRequest('v-add-mail-account', {
      user: username,
      domain: email.split('@')[1],
      account: email.split('@')[0],
      password: password
    })

    Logger.info(`Email account created: ${email}`)
    return { success: true, email: email }
  }

  /**
   * Backup user account
   */
  async backupAccount(username: string): Promise<any> {
    Logger.info(`Creating backup for account: ${username}`)

    const result = await this.makeRequest('v-backup-user', {
      user: username
    })

    Logger.info(`Backup created for account: ${username}`)
    return result
  }

  /**
   * Restore user account from backup
   */
  async restoreAccount(username: string, backup: string): Promise<any> {
    Logger.info(`Restoring account from backup: ${username}`)

    await this.makeRequest('v-restore-user', {
      user: username,
      backup: backup
    })

    Logger.info(`Account restored from backup: ${username}`)
    return { success: true }
  }

  /**
   * List available packages
   */
  async listPackages(): Promise<any> {
    const result = await this.makeRequest('v-list-user-packages', {
      format: 'json'
    })

    return result
  }

  /**
   * Get system information
   */
  async getSystemInfo(): Promise<any> {
    const result = await this.makeRequest('v-list-sys-info', {
      format: 'json'
    })

    return result
  }
}