import Database from '@/config/database'
import { Server, CreateServerRequest, UpdateServerRequest } from '@/types'
import { Logger } from '@/utils/logger'
import { HestiaCPService } from './HestiaCPService'
import { EmulatorService } from './EmulatorService'
import { CMSService } from './CMSService'
import { PortService } from './PortService'
import { ResellerService } from './ResellerService'
import { LogService } from './LogService'

interface ServerCacheEntry {
  data: any
  timestamp: number
  ttl: number
}

interface ServerMetrics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageResponseTime: number
  lastHealthCheck: Date | null
  isHealthy: boolean
}

interface ServerCircuitBreaker {
  state: 'closed' | 'open' | 'half-open'
  failures: number
  lastFailureTime: number
  successCount: number
  failureThreshold: number
  recoveryTimeout: number
  successThreshold: number
}

enum ServerErrorType {
  DATABASE = 'database',
  VALIDATION = 'validation',
  PROCESSING = 'processing',
  DEPENDENCY = 'dependency'
}

class ServerError extends Error {
  constructor(
    message: string,
    public type: ServerErrorType,
    public code?: string,
    public originalError?: any
  ) {
    super(message)
    this.name = 'ServerError'
  }
}

export class ServerService {
  private db = Database.getInstance()
  private hestiaCP = new HestiaCPService()
  private emulator = new EmulatorService()
  private cms = new CMSService()
  private tools = new PortService()
  private resellerService = new ResellerService()
  private logService = new LogService()
  private cache: Map<string, ServerCacheEntry>
  private metrics: ServerMetrics
  private circuitBreaker: ServerCircuitBreaker
  private cacheEnabled: boolean
  private cacheTTL: number

  constructor() {
    this.cache = new Map()
    this.cacheEnabled = process.env.SERVER_CACHE_ENABLED !== 'false'
    this.cacheTTL = parseInt(process.env.SERVER_CACHE_TTL || '300000') // 5 minutes

    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      lastHealthCheck: null,
      isHealthy: false
    }

    this.circuitBreaker = {
      state: 'closed',
      failures: 0,
      lastFailureTime: 0,
      successCount: 0,
      failureThreshold: parseInt(process.env.SERVER_CIRCUIT_FAILURE_THRESHOLD || '5'),
      recoveryTimeout: parseInt(process.env.SERVER_CIRCUIT_RECOVERY_TIMEOUT || '60000'),
      successThreshold: parseInt(process.env.SERVER_CIRCUIT_SUCCESS_THRESHOLD || '3')
    }

    // Limpeza periódica do cache
    setInterval(() => this.cleanExpiredCache(), 60000)

    // Health check inicial - DISABLED TEMPORARILY
    // this.performHealthCheck().catch(() => {
    //   Logger.warn('Initial server service health check failed')
    // })
  }

  // Métodos de suporte padronizados
  private validateServerInput(data: Partial<CreateServerRequest>): void {
    if (data.hotel_name && !/^[a-zA-Z0-9\s\-_.]{1,50}$/.test(data.hotel_name)) {
      throw new ServerError('Invalid hotel name format', ServerErrorType.VALIDATION)
    }
    if (data.usuario && !/^[a-zA-Z0-9_-]{1,32}$/.test(data.usuario)) {
      throw new ServerError('Invalid username format', ServerErrorType.VALIDATION)
    }
    if (data.hotel_url && !/^https?:\/\/[^\s/$.?#].[^\s]*$/.test(data.hotel_url)) {
      throw new ServerError('Invalid hotel URL format', ServerErrorType.VALIDATION)
    }
  }

  private checkCircuitBreaker(): boolean {
    const now = Date.now()
    if (this.circuitBreaker.state === 'open' &&
        now - this.circuitBreaker.lastFailureTime > this.circuitBreaker.recoveryTimeout) {
      this.circuitBreaker.state = 'half-open'
      this.circuitBreaker.successCount = 0
      Logger.info('Server circuit breaker transitioned to half-open state')
      return true
    }
    return this.circuitBreaker.state !== 'open'
  }

  private updateCircuitBreaker(success: boolean): void {
    if (success) {
      if (this.circuitBreaker.state === 'half-open' &&
          ++this.circuitBreaker.successCount >= this.circuitBreaker.successThreshold) {
        this.circuitBreaker.state = 'closed'
        this.circuitBreaker.failures = 0
        Logger.info('Server circuit breaker transitioned to closed state')
      }
    } else if (++this.circuitBreaker.failures >= this.circuitBreaker.failureThreshold) {
      this.circuitBreaker.state = 'open'
      this.circuitBreaker.lastFailureTime = Date.now()
      Logger.warn('Server circuit breaker opened')
    }
  }

  private cleanExpiredCache(): void {
    const now = Date.now()
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.timestamp + entry.ttl) this.cache.delete(key)
    }
  }

  private getCache(key: string): any | null {
    if (!this.cacheEnabled) return null
    const entry = this.cache.get(key)
    if (!entry || Date.now() > entry.timestamp + entry.ttl) {
      this.cache.delete(key)
      return null
    }
    return entry.data
  }

  private setCache(key: string, data: any, ttl?: number): void {
    if (!this.cacheEnabled) return
    this.cache.set(key, { data, timestamp: Date.now(), ttl: ttl || this.cacheTTL })
  }

  private updateMetrics(startTime: number, success: boolean): void {
    const responseTime = Date.now() - startTime
    this.metrics.totalRequests++
    if (success) this.metrics.successfulRequests++
    else this.metrics.failedRequests++
    this.metrics.averageResponseTime =
      (this.metrics.averageResponseTime * (this.metrics.totalRequests - 1) + responseTime) / this.metrics.totalRequests
    this.updateCircuitBreaker(success)
  }

  private async performHealthCheck(): Promise<void> {
    try {
      await this.db.query('SELECT 1 FROM servers LIMIT 1')
      await this.hestiaCP.testConnection()
      this.metrics.isHealthy = true
      this.metrics.lastHealthCheck = new Date()
      Logger.debug('Server service health check passed')
    } catch (error) {
      this.metrics.isHealthy = false
      this.metrics.lastHealthCheck = new Date()
      Logger.warn('Server service health check failed:', error)
    }
  }

  /**
   * Busca todos os servidores
   */
  async findAll(): Promise<Server[]> {
    try {
      const sql = `
        SELECT s.*, p.name as plan_name, p.hestia_name, p.disk_space
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        ORDER BY s.created_at DESC
      `

      const rows = await this.db.query(sql)

      return rows.map(row => ({
        id: row.id,
        client_email: row.client_email,
        username: row.username,
        password: row.password,
        is_suspended: Boolean(row.is_suspended),
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_id: row.cms_id,
        tcp_port: row.tcp_port,
        mus_port: row.mus_port,
        nitro_port: row.nitro_port,
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }))
    } catch (error) {
      Logger.error('Erro ao buscar servidores:', error)
      throw error
    }
  }

  /**
   * Busca servidor por ID
   */
  async findById(id: number): Promise<Server | null> {
    try {
      const sql = `
        SELECT s.*, p.name as plano_nome, p.hestia_code as vesta_nome, p.disk_space as espaco
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        WHERE s.id = ?
      `

      const rows = await this.db.query(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        client_email: row.cliente_email,
        username: row.usuario,
        password: row.senha,
        is_suspended: row.is_suspended,
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_id: row.cms_id,
        tcp_port: row.porta_tcp,
        mus_port: row.porta_mus,
        nitro_port: row.porta_nitro,
        data_criacao: row.created_at,
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }
    } catch (error) {
      Logger.error('Erro ao buscar servidor por ID:', error)
      throw error
    }
  }

  /**
   * Busca servidor por email do cliente (para API do usuário)
   */
  async findByClientEmailFromUser(userId: number): Promise<Server | null> {
    try {
      // Primeiro buscar o email do usuário
      const userSql = 'SELECT email FROM users WHERE id = ?'
      const userRows = await this.db.query(userSql, [userId]) as any[]

      if (userRows.length === 0) {
        return null
      }

      const userEmail = userRows[0].email

      // Agora buscar o servidor pelo email do cliente
      const serverSql = `
        SELECT s.*, p.name as plano_nome, p.hestia_code as vesta_nome, p.disk_space as espaco
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        WHERE s.client_email = ?
        AND s.is_suspended = FALSE
        ORDER BY s.created_at DESC
        LIMIT 1
      `
      const rows = await this.db.query(serverSql, [userEmail]) as any[]

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        client_email: row.cliente_email,
        username: row.usuario,
        password: row.senha,
        is_suspended: row.is_suspended,
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_id: row.cms_id,
        tcp_port: row.porta_tcp,
        mus_port: row.porta_mus,
        nitro_port: row.porta_nitro,
        data_criacao: row.created_at,
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }
    } catch (error) {
      Logger.error('Erro ao buscar servidor por email do usuário:', error)
      return null
    }
  }

  /**
   * Busca servidor por usuário
   */
  async findByUsername(username: string): Promise<Server | null> {
    try {
      const sql = `
        SELECT s.*, p.name as plano_nome, p.hestia_code as vesta_nome, p.disk_space as espaco
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        WHERE s.username = ?
      `

      const rows = await this.db.query(sql, [username])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        client_email: row.cliente_email,
        username: row.usuario,
        password: row.senha,
        is_suspended: row.is_suspended,
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_id: row.cms_id,
        tcp_port: row.porta_tcp,
        mus_port: row.porta_mus,
        nitro_port: row.porta_nitro,
        data_criacao: row.created_at,
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }
    } catch (error) {
      Logger.error('Erro ao buscar servidor por usuário:', error)
      throw error
    }
  }

  /**
   * Cria um novo servidor (fluxo completo)
   */
  async create(data: CreateServerRequest, cmsId?: number): Promise<Server> {
    const transaction = await this.db.getPool().getConnection()

    try {
      await transaction.beginTransaction()

      Logger.info(`Iniciando criação de servidor: ${data.usuario}`)

      // 1. Obter portas disponíveis
      const portaTcp = await this.tools.getNextTcpPort()
      const portaMus = await this.tools.getNextMusPort()
      const portaNitro = await this.tools.getNextNitroPort()

      // 2. Buscar plano
      const planoSql = 'SELECT hestia_code FROM plans WHERE id = ?'
      const planoRows = await transaction.execute(planoSql, data.plan_id) as any[]
      if (planoRows.length === 0) {
        throw new Error('Plano não encontrado')
      }
      const planoVestaNome = planoRows[0].hestia_code

      // 3. Criar conta no HestiaCP
      const hestiaSuccess = await this.hestiaCP.createAccount({
        username: data.usuario,
        password: data.senha,
        email: data.cliente_email,
        domain: data.hotel_url,
        package: planoVestaNome
      })

      if (!hestiaSuccess) {
        throw new Error('Falha ao criar conta no HestiaCP')
      }

      // 4. Adicionar domínio
      const dominioSuccess = await this.hestiaCP.addDomain(data.usuario, data.hotel_url)
      if (!dominioSuccess) {
        // Tentar reverter criação da conta
        await this.hestiaCP.deleteAccount(data.usuario)
        throw new Error('Falha ao adicionar domínio')
      }

      // 5. Criar banco de dados
      const dbSuccess = await this.hestiaCP.createDatabase({
        name: `${data.usuario}_h`,
        user: data.usuario,
        password: data.senha
      })
      if (!dbSuccess) {
        throw new Error('Falha ao criar banco de dados')
      }

      // 6. Inserir servidor no banco
      const serverSql = `
        INSERT INTO servers (
          client_email, username, password, plan_id, hotel_url, hotel_name,
          tcp_port, mus_port, nitro_port, created_at, is_suspended, cms_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), FALSE, ?)
      `

      const result = await transaction.execute(serverSql, [
        data.client_email,
        data.username,
        data.password,
        data.plan_id,
        data.hotel_url,
        data.hotel_name,
        portaTcp,
        portaMus,
        portaNitro,
        cmsId ? 'cosmic' : 'cosmic' // Por enquanto, depois implementar seleção de CMS
      ]) as any

      const serverId = result.insertId

      // 7. Instalar CMS se especificada
      if (cmsId) {
        await this.installCMS(serverId, cmsId)
      }

      // 8. Preparar emulador
      await this.prepareEmulator(serverId)

      await transaction.commit()

      // 9. Atualizar RAM usada pelo revendedor (se aplicável)
      if (data.reseller_id) {
        try {
          // Obter RAM do plano do servidor
          const planSql = 'SELECT memoria_ram_emulador FROM plans WHERE id = ?'
          const planResult = await this.db.query(planSql, [data.plano])
          const planMemory = planResult[0]?.memoria_ram_emulador || 256 // Padrão 256MB

          // Incrementar RAM usada pelo revendedor
          await this.db.query(
            'UPDATE reseller_accounts SET used_memory = used_memory + ?, updated_at = NOW() WHERE id = ?',
            [planMemory, data.reseller_id]
          )

          Logger.info(`RAM atualizada para revendedor ${data.reseller_id}: +${planMemory}MB`)
        } catch (memoryError) {
          Logger.error('Erro ao atualizar RAM do revendedor:', memoryError)
          // Não falhar a criação por causa disso
        }
      }

      Logger.info(`Servidor criado com sucesso: ${data.usuario} (ID: ${serverId})`)

      return await this.findById(serverId) as Server

    } catch (error) {
      await transaction.rollback()
      Logger.error('Erro ao criar servidor:', error)

      // Tentar cleanup em caso de erro
      try {
        await this.hestiaCP.deleteAccount(data.usuario)
      } catch (cleanupError) {
        Logger.error('Erro no cleanup:', cleanupError)
      }

      throw error
    } finally {
      transaction.release()
    }
  }

  /**
   * Atualiza servidor
   */
  async update(id: number, data: UpdateServerRequest): Promise<Server | null> {
    try {
      const updateFields: string[] = []
      const updateValues: any[] = []

      if (data.hotel_name !== undefined) {
        updateFields.push('hotel_name = ?')
        updateValues.push(data.hotel_name)
      }
      if (data.cliente_email !== undefined) {
        updateFields.push('cliente_email = ?')
        updateValues.push(data.cliente_email)
      }
      if (data.hotel_url !== undefined) {
        updateFields.push('hotel_url = ?')
        updateValues.push(data.hotel_url)
      }
      if (data.is_suspended !== undefined) {
        updateFields.push('is_suspended = ?')
        updateValues.push(data.is_suspended)
      }
      if (data.plano !== undefined) {
        updateFields.push('plano = ?')
        updateValues.push(data.plano)
      }

      if (updateFields.length === 0) {
        return await this.findById(id)
      }

      updateFields.push('updated_at = NOW()')
      updateValues.push(id)

      const sql = `UPDATE servers SET ${updateFields.join(', ')} WHERE id = ?`

      await this.db.query(sql, updateValues)

      // Clear cache after update
      this.cache.clear()

      return await this.findById(id)
    } catch (error) {
      Logger.error('Erro ao atualizar servidor:', error)
      throw error
    }
  }

  /**
   * Troca o domínio de um servidor
   */
  async changeDomain(id: number, newDomain: string, userId: number): Promise<Server | null> {
    const transaction = await this.db.getPool().getConnection()

    try {
      await transaction.beginTransaction()

      // 1. Buscar servidor existente
      const server = await this.findById(id)
      if (!server) {
        throw new Error('Servidor não encontrado')
      }

      // 2. Limpar domínios (remover protocolo)
      const oldDomain = server.hotel_url.replace(/^https?:\/\//, '')
      const cleanNewDomain = newDomain.replace(/^https?:\/\//, '')

      Logger.info(`Iniciando troca de domínio: ${oldDomain} -> ${cleanNewDomain} para servidor ${id}`)

      // 3. Verificar se o novo domínio já está sendo usado (no banco de dados)
      const existingServer = await transaction.execute(
        'SELECT id, username FROM servers WHERE hotel_url LIKE ? AND id != ?',
        [`%${cleanNewDomain}%`, id]
      )

      if (existingServer.length > 0) {
        throw new Error(`O domínio ${cleanNewDomain} já está sendo usado por outro servidor`)
      }

      // 4. Tentar adicionar o domínio no HestiaCP (ele já verifica se existe internamente)
      Logger.info(`Adicionando domínio ${cleanNewDomain} à conta do usuário ${server.username}`)
      const addDomainSuccess = await this.hestiaCP.addDomain(server.username, cleanNewDomain)
      if (!addDomainSuccess) {
        throw new Error(`Falha ao adicionar o domínio ${cleanNewDomain} à conta do usuário`)
      }
      Logger.info(`Domínio ${cleanNewDomain} adicionado com sucesso à conta ${server.username}`)

      // 5. Após confirmar que o domínio foi adicionado com sucesso, mover arquivos
      // Obter caminhos das pastas public_html
      const oldPublicHtmlPath = `/home/${server.username}/web/${oldDomain}/public_html`
      const newPublicHtmlPath = `/home/${server.username}/web/${cleanNewDomain}/public_html`

      Logger.info(`Movendo arquivos de ${oldPublicHtmlPath} para ${newPublicHtmlPath}`)

      try {
        // Verificar se a pasta antiga existe
        const fs = require('fs').promises
        const { exec } = require('child_process')
        const util = require('util')
        const execAsync = util.promisify(exec)

        try {
          await fs.access(oldPublicHtmlPath)
        } catch (error) {
          Logger.warn(`Pasta public_html antiga não encontrada: ${oldPublicHtmlPath}`)
          throw new Error('Pasta public_html do domínio antigo não encontrada')
        }

        // Criar pasta do novo domínio se não existir
        await execAsync(`mkdir -p "${newPublicHtmlPath}"`)

        // Mover todo o conteúdo da pasta antiga para a nova
        await execAsync(`mv "${oldPublicHtmlPath}"/* "${newPublicHtmlPath}/" 2>/dev/null || true`)
        await execAsync(`mv "${oldPublicHtmlPath}"/.* "${newPublicHtmlPath}/" 2>/dev/null || true`)

        Logger.info(`Arquivos movidos com sucesso de ${oldDomain} para ${cleanNewDomain}`)

      } catch (fileError) {
        Logger.error('Erro ao mover arquivos:', fileError)
        throw new Error('Falha ao mover arquivos da public_html')
      }

      // 6. Após mover os arquivos com sucesso, remover o domínio antigo
      Logger.info(`Removendo domínio antigo ${oldDomain} da conta ${server.username}`)
      const removeDomainSuccess = await this.hestiaCP.removeDomain(server.username, oldDomain)
      if (!removeDomainSuccess) {
        Logger.error(`Falha ao remover domínio antigo ${oldDomain} do HestiaCP`)
        // Isso é crítico - se não conseguimos remover o domínio antigo,
        // pode causar conflitos. Vamos registrar mas não falhar a operação
        // pois os arquivos já foram movidos
        Logger.warn('AVISO: Domínio antigo não foi removido. Pode causar conflitos.')
      } else {
        Logger.info(`Domínio antigo ${oldDomain} removido com sucesso`)
      }

      // 7. Atualizar o banco de dados com o novo domínio
      const newHotelUrl = `http://${cleanNewDomain}`
      await transaction.execute(
        'UPDATE servers SET hotel_url = ?, updated_at = NOW() WHERE id = ?',
        [newHotelUrl, id]
      )

      // 8. Registrar log de auditoria usando o novo sistema
      try {
        await this.logService.logAdminAction(
          userId,
          'SERVER_DOMAIN_CHANGED',
          `Domínio do servidor "${server.hotel_name}" alterado para "${cleanNewDomain}"`,
          id,
          'high'
        )
      } catch (logError) {
        Logger.warn('Erro ao registrar log de auditoria:', logError)
      }

      await transaction.commit()

      Logger.info(`Troca de domínio concluída com sucesso: ${oldDomain} -> ${cleanNewDomain} para servidor ${id}`)

      // Retornar servidor atualizado
      return await this.findById(id)

    } catch (error) {
      await transaction.rollback()
      Logger.error('Erro ao trocar domínio:', error)
      throw error
    } finally {
      transaction.release()
    }
  }

  /**
   * Remove servidor
   */
  async delete(id: number): Promise<boolean> {
    const transaction = await this.db.getPool().getConnection()

    try {
      await transaction.beginTransaction()

      const server = await this.findById(id)
      if (!server) {
        return false
      }

      Logger.info(`Removendo servidor: ${server.username}`)

      // 0. Decrementar RAM usada pelo revendedor (se aplicável)
      if (server.reseller_id) {
        try {
          // Obter RAM do plano do servidor
          const planSql = 'SELECT memoria_ram_emulador FROM plans WHERE id = ?'
          const planResult = await this.db.query(planSql, [server.plan_id])
          const planMemory = (planResult[0] as any)?.memoria_ram_emulador || 256 // Padrão 256MB

          // Decrementar RAM usada pelo revendedor
          await transaction.execute(
            'UPDATE reseller_accounts SET used_memory = GREATEST(0, used_memory - ?), updated_at = NOW() WHERE id = ?',
            [planMemory, server.reseller_id]
          )

          Logger.info(`RAM atualizada para revendedor ${server.reseller_id}: -${planMemory}MB`)
        } catch (memoryError) {
          Logger.error('Erro ao atualizar RAM do revendedor:', memoryError)
          // Não falhar a remoção por causa disso
        }
      }

      // 1. Parar e remover emulador
      const emulator = await this.emulator.findByServerId(id)
      if (emulator) {
        await this.emulator.removeInstance(emulator)
      }

      // 2. Remover conta do HestiaCP
      await this.hestiaCP.deleteAccount(server.username)

      // 3. Remover do banco
      const sql = 'DELETE FROM servers WHERE id = ?'
      await transaction.execute(sql, [id])

      await transaction.commit()

      // Clear cache after delete
      this.cache.clear()

      Logger.info(`Servidor removido: ${server.username}`)
      return true

    } catch (error) {
      await transaction.rollback()
      Logger.error('Erro ao remover servidor:', error)
      throw error
    } finally {
      transaction.release()
    }
  }

  /**
   * Suspende servidor
   */
  async suspend(id: number): Promise<boolean> {
    try {
      const server = await this.findById(id)
      if (!server) {
        return false
      }

      Logger.info(`Suspendendo servidor: ${server.username}`)

      // Suspender no HestiaCP
      const hestiaSuccess = await this.hestiaCP.suspendAccount(server.username)

      if (hestiaSuccess) {
        // Atualizar status no banco
        await this.update(id, { bloqueado: true })

        // Suspender emulador se existir
        const emulator = await this.emulator.findByServerId(id)
        if (emulator && emulator.status === 'running') {
          await this.emulator.stopEmulator(emulator)
        }

        Logger.info(`Servidor suspenso: ${server.username}`)
        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao suspender servidor:', error)
      return false
    }
  }

  /**
   * Reativa servidor
   */
  async unsuspend(id: number): Promise<boolean> {
    try {
      const server = await this.findById(id)
      if (!server) {
        return false
      }

      Logger.info(`Reativando servidor: ${server.username}`)

      // Reativar no HestiaCP
      const hestiaSuccess = await this.hestiaCP.unsuspendAccount(server.username)

      if (hestiaSuccess) {
        // Atualizar status no banco
        await this.update(id, { bloqueado: false })

        Logger.info(`Servidor reativado: ${server.username}`)
        return true
      }

      return false
    } catch (error) {
      Logger.error('Erro ao reativar servidor:', error)
      return false
    }
  }

  /**
   * Instala CMS no servidor
   */
  async installCMS(serverId: number, cmsId: number): Promise<void> {
    try {
      const server = await this.findById(serverId)
      const cmsData = await this.cms.findById(cmsId)

      if (!server || !cmsData) {
        throw new Error('Servidor ou CMS não encontrados')
      }

      Logger.info(`Instalando CMS ${cmsData.name} no servidor ${server.username}`)

      // Atualizar cms_id no servidor
      await this.db.query('UPDATE servers SET cms_id = ? WHERE id = ?', [cmsId, serverId])

      // TODO: Implementar instalação física da CMS via SSH
      // Esta é uma versão simplificada - em produção seria mais complexa
      // - Fazer download da CMS
      // - Extrair arquivos
      // - Configurar banco de dados
      // - Ajustar permissões

      Logger.info(`CMS ${cmsData.name} definida como ativa no servidor ${server.username}`)

    } catch (error) {
      Logger.error('Erro ao instalar CMS:', error)
      throw error
    }
  }

  /**
   * Prepara emulador para o servidor
   */
  private async prepareEmulator(serverId: number): Promise<void> {
    try {
      const server = await this.findById(serverId)
      if (!server) {
        return
      }

      Logger.info(`Preparando emulador para ${server.username}`)

      // Criar instância do emulador
      await this.emulator.createInstance(serverId, server.username)

      // Copiar arquivos base (se existir um diretório base)
      // await this.emulator.copyEmulatorFiles(instance, basePath)

      // Gerar configuração
      // await this.emulator.generateConfig(instance)

    } catch (error) {
      Logger.error('Erro ao preparar emulador:', error)
      // Não lançar erro pois emulador pode ser configurado depois
    }
  }

  /**
   * Reinicia servidor completo (CMS + Emulador)
   */
  async restart(id: number): Promise<boolean> {
    try {
      const server = await this.findById(id)
      if (!server) {
        return false
      }

      Logger.info(`Reiniciando servidor: ${server.username}`)

      // Reiniciar emulador se existir
      const emulator = await this.emulator.findByServerId(id)
      if (emulator) {
        await this.emulator.restartEmulator(emulator)
      }

      // Reiniciar serviços no HestiaCP se necessário
      // await this.hestiaCP.restartService('nginx')
      // await this.hestiaCP.restartService('php-fpm')

      Logger.info(`Servidor reiniciado: ${server.username}`)
      return true

    } catch (error) {
      Logger.error('Erro ao reiniciar servidor:', error)
      return false
    }
  }

  /**
   * Obtém estatísticas dos servidores
   */
  async getStatistics(): Promise<{
    total: number
    active: number
    suspended: number
    byPlan: Record<number, number>
  }> {
    try {
      const servers = await this.findAll()

      const stats = {
        total: servers.length,
        active: servers.filter(s => !s.is_suspended).length,
        suspended: servers.filter(s => s.is_suspended).length,
        byPlan: {} as Record<number, number>
      }

      servers.forEach(server => {
        stats.byPlan[server.plan_id] = (stats.byPlan[server.plan_id] || 0) + 1
      })

      return stats
    } catch (error) {
      Logger.error('Erro ao obter estatísticas:', error)
      return { total: 0, active: 0, suspended: 0, byPlan: {} }
    }
  }

  /**
   * Lista servidores por plano
   */
  async findByPlan(planId: number): Promise<Server[]> {
    try {
      const sql = `
        SELECT s.*, p.name as plano_nome, p.hestia_code as vesta_nome, p.disk_space as espaco
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        WHERE s.plan_id = ?
        ORDER BY s.created_at DESC
      `

      const rows = await this.db.query(sql, [planId])

      return rows.map(row => ({
        id: row.id,
        client_email: row.cliente_email,
        username: row.usuario,
        password: row.senha,
        is_suspended: row.is_suspended,
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_id: row.cms_id,
        tcp_port: row.porta_tcp,
        mus_port: row.porta_mus,
        nitro_port: row.porta_nitro,
        data_criacao: row.created_at,
        created_at: new Date(row.created_at || Date.now()),
        updated_at: new Date(row.updated_at || Date.now())
      }))
    } catch (error) {
      Logger.error('Erro ao buscar servidores por plano:', error)
      return []
    }
  }

  /**
   * Busca servidores por status
   */
  async findByStatus(suspended: boolean): Promise<Server[]> {
    try {
      const servers = await this.findAll()
      return servers.filter(server => server.is_suspended === suspended)
    } catch (error) {
      Logger.error('Erro ao buscar servidores por status:', error)
      return []
    }
  }

  /**
   * Busca servidores ativos (não suspensos)
   */
  async getActiveServers(): Promise<Server[]> {
    return this.findByStatus(false)
  }

  /**
   * Busca servidores suspensos
   */
  async getSuspendedServers(): Promise<Server[]> {
    return this.findByStatus(true)
  }

  /**
   * Busca emblemas de um servidor específico
   */
  async getServerBadges(serverId: number): Promise<any[]> {
    try {
      const rows = await this.db.query(`
        SELECT b.*
        FROM badges b
        INNER JOIN servers s ON b.server_id = s.id
        WHERE s.id = ?
        ORDER BY b.created_at DESC
      `, [serverId])

      return rows as any[]
    } catch (error) {
      Logger.error(`Erro ao buscar emblemas do servidor ${serverId}:`, error)
      return []
    }
  }

  /**
   * Listar todos os servidores com paginação
   */
  async getAllServers(page: number = 1, limit: number = 10, status?: string, owner?: string): Promise<{
    servers: Server[]
    total: number
    page: number
    pages: number
  }> {
    try {
      const offset = (page - 1) * limit

      // Construir query base
      let whereConditions: string[] = []
      let params: any[] = []

      if (status) {
        if (status === 'ativo') {
          whereConditions.push('s.blocked = ?')
          params.push('no')
        } else if (status === 'suspenso') {
          whereConditions.push('s.blocked = ?')
          params.push('yes')
        }
      }

      if (owner) {
        if (owner === 'admin') {
          whereConditions.push('s.dono_tipo = ?')
          params.push('admin')
        } else if (owner === 'reseller') {
          whereConditions.push('s.dono_tipo = ? AND s.reseller_id IS NOT NULL')
          params.push('reseller')
        }
      }

      const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : ''

      // Contar total
      const countSql = `SELECT COUNT(*) as total FROM servers s ${whereClause}`
      const countRows = await this.db.query(countSql, params)
      const total = countRows[0].total

      // Buscar servidores
      const sql = `
        SELECT s.*, p.name as plan_name, p.description as plan_description
        FROM servers s
        LEFT JOIN plans p ON s.plan_id = p.id
        ${whereClause}
        ORDER BY s.created_at DESC
        LIMIT ? OFFSET ?
      `

      const rows = await this.db.query(sql, [...params, limit, offset])

      const servers = rows.map(row => ({
        id: row.id,
        username: row.usuario,
        client_email: row.cliente_email,
        hotel_url: row.hotel_url,
        tcp_port: row.porta_tcp,
        mus_port: row.porta_mus,
        nitro_port: row.porta_nitro,
        bloqueado: row.blocked === 'yes',
        dono_tipo: row.dono_tipo,
        reseller_id: row.reseller_id,
        plan_id: row.plan_id,
        plan: {
          id: row.plan_id,
          name: row.plan_name,
          description: row.plan_description
        },
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))

      return {
        servers,
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    } catch (error) {
      Logger.error('Erro ao listar servidores:', error)
      return { servers: [], total: 0, page: 1, pages: 0 }
    }
  }

  /**
   * Listar servidores de um revendedor
   */
  async getServersByReseller(resellerId: number, page: number = 1, limit: number = 10, status?: string): Promise<{
    servers: Server[]
    total: number
    page: number
    pages: number
  }> {
    try {
      const offset = (page - 1) * limit

      // Construir query base
      let whereConditions: string[] = ['s.reseller_id = ?']
      let params: any[] = [resellerId]

      if (status) {
        if (status === 'ativo') {
          whereConditions.push('s.blocked = ?')
          params.push('no')
        } else if (status === 'suspenso') {
          whereConditions.push('s.blocked = ?')
          params.push('yes')
        }
      }

      const whereClause = 'WHERE ' + whereConditions.join(' AND ')

      // Contar total
      const countSql = `SELECT COUNT(*) as total FROM servers s ${whereClause}`
      const countRows = await this.db.query(countSql, params)
      const total = countRows[0].total

      // Buscar servidores
      const sql = `
        SELECT s.*, p.name as plan_name, p.description as plan_description
        FROM servers s
        LEFT JOIN plans p ON s.plan_id = p.id
        ${whereClause}
        ORDER BY s.created_at DESC
        LIMIT ? OFFSET ?
      `

      const rows = await this.db.query(sql, [...params, limit, offset])

      const servers = rows.map(row => ({
        id: row.id,
        username: row.usuario,
        client_email: row.cliente_email,
        hotel_url: row.hotel_url,
        tcp_port: row.porta_tcp,
        mus_port: row.porta_mus,
        nitro_port: row.porta_nitro,
        bloqueado: row.blocked === 'yes',
        dono_tipo: row.dono_tipo,
        reseller_id: row.reseller_id,
        plan_id: row.plan_id,
        plan: {
          id: row.plan_id,
          name: row.plan_name,
          description: row.plan_description
        },
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))

      return {
        servers,
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    } catch (error) {
      Logger.error('Erro ao listar servidores do revendedor:', error)
      return { servers: [], total: 0, page: 1, pages: 0 }
    }
  }

  /**
   * Listar servidores por proprietário (admin ou revendedor)
   */
  async getServersByOwner(ownerId: number, ownerType: 'admin' | 'reseller', page: number = 1, limit: number = 10): Promise<{
    servers: Server[]
    total: number
    page: number
    pages: number
  }> {
    try {
      const offset = (page - 1) * limit

      let whereCondition = ''
      let params: any[] = []

      if (ownerType === 'reseller') {
        whereCondition = 's.reseller_id = ?'
        params = [ownerId]
      } else {
        // Para admin, retorna todos os servidores não atribuídos a revendedores ou todos
        whereCondition = 's.reseller_id IS NULL OR s.reseller_id = ?'
        params = [ownerId]
      }

      // Contar total
      const countSql = `SELECT COUNT(*) as total FROM servers s WHERE ${whereCondition}`
      const countResult = await this.db.query(countSql, params)
      const total = countResult[0]?.total || 0

      // Buscar servidores
      const sql = `
        SELECT
          s.*,
          p.nome as plan_name,
          p.description as plan_description,
          p.memoria_ram_emulador as plan_memory
        FROM servers s
        LEFT JOIN plans p ON s.plan_id = p.id
        WHERE ${whereCondition}
        ORDER BY s.created_at DESC
        LIMIT ? OFFSET ?
      `

      const rows = await this.db.query(sql, [...params, limit, offset])

      const servers = rows.map(row => ({
        id: row.id,
        client_email: row.cliente_email,
        username: row.usuario,
        password: row.senha,
        is_suspended: row.bloqueado === 'yes',
        plan_id: row.plan_id,
        hotel_name: row.hotel_name,
        hotel_url: row.hotel_url,
        cms_type: row.cms_type,
        tcp_port: row.porta_tcp,
        mus_port: row.porta_mus,
        nitro_port: row.porta_nitro,
        dono_tipo: row.dono_tipo,
        reseller_id: row.reseller_id,
        status: row.status || 'active',
        created_at: new Date(row.created_at),
        updated_at: new Date(row.updated_at)
      }))

      return {
        servers,
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    } catch (error) {
      Logger.error('Erro ao listar servidores por proprietário:', error)
      return { servers: [], total: 0, page: 1, pages: 0 }
    }
  }

  /**
   * Suspender servidor (alias para manter compatibilidade)
   */
  async suspendServer(serverId: number, userId: number): Promise<any> {
    // Obter dados do servidor antes de suspender para liberar RAM
    const server = await this.findById(serverId)
    const success = await this.suspend(serverId)

    if (success && server?.reseller_id) {
      try {
        // Obter RAM do plano do servidor
        const planSql = 'SELECT memoria_ram_emulador FROM plans WHERE id = ?'
        const planResult = await this.db.query(planSql, [server.plan_id])
        const planMemory = planResult[0]?.memoria_ram_emulador || 256 // Padrão 256MB

        // Decrementar RAM usada pelo revendedor
        await this.db.query(
          'UPDATE reseller_accounts SET used_memory = GREATEST(0, used_memory - ?), updated_at = NOW() WHERE id = ?',
          [planMemory, server.reseller_id]
        )

        Logger.info(`RAM liberada para revendedor ${server.reseller_id}: -${planMemory}MB (servidor suspenso)`)
      } catch (memoryError) {
        Logger.error('Erro ao liberar RAM do revendedor:', memoryError)
      }
    }

    if (success) {
      // Registrar log
      await this.logService.logAdminAction(
        userId,
        'SERVER_SUSPENDED',
        `Servidor ${serverId} suspenso`,
        undefined
      )
    }
    return success
  }

  /**
   * Atualizar servidor
   */
  async updateServer(serverId: number, updates: Partial<UpdateServerRequest>): Promise<Server | null> {
    try {
      const server = await this.findById(serverId)
      if (!server) {
        return null
      }

      const updateFields: string[] = []
      const values: any[] = []

      // Construir query dinamicamente
      if (updates.hotel_name !== undefined) {
        updateFields.push('hotel_name = ?')
        values.push(updates.hotel_name)
      }
      if (updates.client_email !== undefined) {
        updateFields.push('cliente_email = ?')
        values.push(updates.client_email)
      }
      if (updates.hotel_url !== undefined) {
        updateFields.push('hotel_url = ?')
        values.push(updates.hotel_url)
      }
      if (updates.is_suspended !== undefined) {
        updateFields.push('blocked = ?')
        values.push(updates.is_suspended ? 'yes' : 'no')
      }

      if (updateFields.length === 0) {
        return server // Nada para atualizar
      }

      updateFields.push('updated_at = NOW()')
      values.push(serverId)

      const sql = `UPDATE servers SET ${updateFields.join(', ')} WHERE id = ?`
      await this.db.query(sql, values)

      // Retornar servidor atualizado
      return await this.findById(serverId)
    } catch (error) {
      Logger.error('Erro ao atualizar servidor:', error)
      throw error
    }
  }

  /**
   * Ativar servidor (alias para manter compatibilidade)
   */
  async activateServer(serverId: number, userId: number): Promise<any> {
    // Obter dados do servidor antes de ativar para alocar RAM
    const server = await this.findById(serverId)
    const success = await this.unsuspend(serverId)

    if (success && server?.reseller_id) {
      try {
        // Obter RAM do plano do servidor
        const planSql = 'SELECT memoria_ram_emulador FROM plans WHERE id = ?'
        const planResult = await this.db.query(planSql, [server.plan_id])
        const planMemory = planResult[0]?.memoria_ram_emulador || 256 // Padrão 256MB

        // Incrementar RAM usada pelo revendedor
        await this.db.query(
          'UPDATE reseller_accounts SET used_memory = used_memory + ?, updated_at = NOW() WHERE id = ?',
          [planMemory, server.reseller_id]
        )

        Logger.info(`RAM alocada para revendedor ${server.reseller_id}: +${planMemory}MB (servidor ativado)`)
      } catch (memoryError) {
        Logger.error('Erro ao alocar RAM do revendedor:', memoryError)
      }
    }

    if (success) {
      // Registrar log
      await this.logService.logAdminAction(
        userId,
        'SERVER_ACTIVATED',
        `Servidor ${serverId} ativado`,
        undefined
      )
    }
    return success
  }

  /**
   * Remover servidor (alias para manter compatibilidade)
   */
  async deleteServer(serverId: number, userId: number): Promise<boolean> {
    const success = await this.delete(serverId)
    if (success) {
      // Registrar log
      await this.logService.logAdminAction(
        userId,
        'SERVER_DELETED',
        `Servidor ${serverId} removido`,
        undefined
      )
    }
    return success
  }

  /**
   * Obter estatísticas dos servidores (alias para getStatistics)
   */
  async getServerStats(): Promise<any> {
    return await this.getStatistics()
  }

  /**
   * Get server service metrics and health status
   */
  getMetrics(): any {
    return {
      totalRequests: this.metrics.totalRequests,
      successfulRequests: this.metrics.successfulRequests,
      failedRequests: this.metrics.failedRequests,
      successRate: this.metrics.totalRequests > 0 ?
        (this.metrics.successfulRequests / this.metrics.totalRequests) * 100 : 0,
      errorRate: this.metrics.totalRequests > 0 ?
        (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0,
      averageResponseTime: this.metrics.averageResponseTime,
      circuitBreaker: {
        state: this.circuitBreaker.state,
        failures: this.circuitBreaker.failures,
        failureThreshold: this.circuitBreaker.failureThreshold,
        recoveryTimeout: this.circuitBreaker.recoveryTimeout,
        timeSinceLastFailure: Date.now() - this.circuitBreaker.lastFailureTime
      },
      cache: {
        size: this.cache.size,
        enabled: this.cacheEnabled
      },
      health: {
        status: this.metrics.isHealthy,
        lastCheck: this.metrics.lastHealthCheck
      }
    }
  }

  /**
   * Get server service alerts
   */
  getAlerts(): any {
    const alerts = {
      critical: [] as string[],
      warnings: [] as string[],
      info: [] as string[]
    }

    if (this.circuitBreaker.state === 'open') {
      alerts.critical.push('Server circuit breaker is OPEN - service unavailable')
    } else if (this.circuitBreaker.state === 'half-open') {
      alerts.warnings.push('Server circuit breaker is HALF-OPEN - testing recovery')
    }

    const errorRate = this.metrics.totalRequests > 0 ?
      (this.metrics.failedRequests / this.metrics.totalRequests) * 100 : 0

    if (errorRate > 50) {
      alerts.critical.push(`High server error rate: ${errorRate.toFixed(1)}%`)
    } else if (errorRate > 20) {
      alerts.warnings.push(`Elevated server error rate: ${errorRate.toFixed(1)}%`)
    }

    if (this.metrics.averageResponseTime > 10000) {
      alerts.critical.push(`Slow server response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    } else if (this.metrics.averageResponseTime > 5000) {
      alerts.warnings.push(`Elevated server response time: ${this.metrics.averageResponseTime.toFixed(0)}ms`)
    }

    if (!this.metrics.isHealthy) {
      alerts.critical.push('Server service health check failed')
    }

    return alerts
  }

  /**
   * Clear server cache
   */
  clearCache(): void {
    this.cache.clear()
    Logger.info('Server cache cleared')
  }

  /**
   * Test server service connectivity
   */
  async testConnection(): Promise<any> {
    try {
      await this.db.query('SELECT 1')
      const hestiaTest = await this.hestiaCP.testConnection()
      const emulatorTest = await this.emulator.testConnection()

      return {
        success: true,
        message: 'Server service is healthy',
        details: {
          database: 'connected',
          hestiaCP: hestiaTest.success,
          emulator: emulatorTest.success,
          circuitBreaker: this.circuitBreaker.state,
          metrics: this.getMetrics()
        }
      }
    } catch (error: any) {
      return {
        success: false,
        message: `Server service test failed: ${error.message}`,
        details: {
          error: error.message,
          circuitBreaker: this.circuitBreaker.state
        }
      }
    }
  }

  /**
   * Reinicializa o banco de dados do usuário
   * Método otimizado que usa comandos MySQL diretos para performance
   */
  async reinstallUserDatabase(username: string, sqlFile?: string): Promise<void> {
    try {
      const databaseName = `${username}_h`
      Logger.info(`Iniciando reinstalação do banco ${databaseName} para usuário ${username}`)

      // 1. Dropar todas as tabelas existentes
      await this.dropAllTablesInDatabase(databaseName)

      // 2. Se fornecido arquivo SQL, importar usando mysql command line
      if (sqlFile) {
        await this.importSqlFile(databaseName, sqlFile)
      } else {
        Logger.info(`Nenhum arquivo SQL fornecido. Banco ${databaseName} limpo mas vazio.`)
      }

      Logger.info(`Banco de dados ${databaseName} reinstalado com sucesso`)
    } catch (error) {
      Logger.error(`Erro ao reinstalar banco de dados para ${username}:`, error)
      throw error
    }
  }

  /**
   * Remove todas as tabelas do banco de dados
   */
  private async dropAllTablesInDatabase(databaseName: string): Promise<void> {
    try {
      Logger.info(`Removendo todas as tabelas do banco ${databaseName}`)

      // Obter lista de todas as tabelas
      const tablesResult = await this.db.query(
        'SELECT table_name FROM information_schema.tables WHERE table_schema = ?',
        [databaseName],
        databaseName
      )

      if (tablesResult.length === 0) {
        Logger.info(`Banco ${databaseName} já está vazio`)
        return
      }

      // Desabilitar foreign keys temporariamente para evitar erros
      await this.db.query('SET FOREIGN_KEY_CHECKS = 0', [], databaseName)

      // Dropar todas as tabelas
      for (const row of tablesResult) {
        const tableName = row.table_name
        try {
          await this.db.query(`DROP TABLE IF EXISTS \`${tableName}\``, [], databaseName)
          Logger.debug(`Tabela ${tableName} removida`)
        } catch (error) {
          Logger.warn(`Erro ao remover tabela ${tableName}:`, error)
        }
      }

      // Reabilitar foreign keys
      await this.db.query('SET FOREIGN_KEY_CHECKS = 1', [], databaseName)

      Logger.info(`${tablesResult.length} tabelas removidas do banco ${databaseName}`)
    } catch (error) {
      Logger.error(`Erro ao remover tabelas do banco ${databaseName}:`, error)
      throw error
    }
  }

  /**
   * Importa arquivo SQL usando comando mysql diretamente
   */
  private async importSqlFile(databaseName: string, sqlFile: string): Promise<void> {
    const fs = require('fs').promises
    const { exec } = require('child_process')
    const util = require('util')
    const execAsync = util.promisify(exec)

    try {
      Logger.info(`Importando arquivo SQL ${sqlFile} para banco ${databaseName}`)

      // Verificar se o arquivo existe
      await fs.access(sqlFile)

      // Configurações de conexão
      const dbConfig = {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || '3306',
        user: process.env.DB_ROOT_USER || 'root',
        password: process.env.DB_ROOT_PASSWORD || ''
      }

      // Comando mysql para importar
      const mysqlCommand = `mysql -h${dbConfig.host} -P${dbConfig.port} -u${dbConfig.user} -p${dbConfig.password} ${databaseName} < "${sqlFile}"`

      Logger.debug(`Executando comando: mysql -h${dbConfig.host} -P${dbConfig.port} -u${dbConfig.user} -p[REDACTED] ${databaseName} < "${sqlFile}"`)

      // Executar importação
      const { stdout, stderr } = await execAsync(mysqlCommand, {
        maxBuffer: 1024 * 1024 * 50 // 50MB buffer para arquivos grandes
      })

      if (stdout) {
        Logger.debug(`Saída do mysql: ${stdout}`)
      }

      if (stderr && !stderr.includes('Warning:')) {
        Logger.warn(`Avisos do mysql: ${stderr}`)
      }

      Logger.info(`Arquivo SQL importado com sucesso para ${databaseName}`)

      // Verificar se a importação foi bem-sucedida contando tabelas
      const tablesResult = await this.db.query(
        'SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = ?',
        [databaseName],
        databaseName
      )

      const tableCount = tablesResult[0]?.count || 0
      Logger.info(`Banco ${databaseName} agora contém ${tableCount} tabelas`)

    } catch (error: any) {
      Logger.error(`Erro ao importar arquivo SQL para ${databaseName}:`, error.message)

      // Tentar método alternativo se mysql command falhar
      Logger.warn(`Tentando método alternativo de importação...`)
      await this.importSqlFileAlternative(databaseName, sqlFile)
    }
  }

  /**
   * Método alternativo de importação SQL (mais lento, mas funciona)
   */
  private async importSqlFileAlternative(databaseName: string, sqlFile: string): Promise<void> {
    const fs = require('fs').promises

    try {
      Logger.info(`Usando método alternativo para importar ${sqlFile} em ${databaseName}`)

      const sqlContent = await fs.readFile(sqlFile, 'utf8')

      // Dividir em statements individuais (mais inteligente)
      const statements = this.splitSqlStatements(sqlContent)

      Logger.info(`Executando ${statements.length} statements SQL...`)

      let executed = 0
      for (const statement of statements) {
        if (statement.trim()) {
          try {
            await this.db.query(statement.trim(), [], databaseName)
            executed++
          } catch (error) {
            Logger.warn(`Erro ao executar statement ${executed + 1}:`, error)
            // Continuar com próximos statements
          }
        }

        // Log de progresso a cada 100 statements
        if (executed % 100 === 0) {
          Logger.info(`Progresso: ${executed}/${statements.length} statements executados`)
        }
      }

      Logger.info(`Importação alternativa concluída: ${executed} statements executados`)

    } catch (error) {
      Logger.error(`Falha no método alternativo de importação:`, error)
      throw error
    }
  }

  /**
   * Divide conteúdo SQL em statements individuais de forma inteligente
   */
  private splitSqlStatements(sqlContent: string): string[] {
    const statements: string[] = []
    let currentStatement = ''
    let inString = false
    let stringChar = ''
    let inComment = false
    let commentType = ''

    for (let i = 0; i < sqlContent.length; i++) {
      const char = sqlContent[i]
      const nextChar = sqlContent[i + 1] || ''

      // Handle comments
      if (!inString && !inComment) {
        if (char === '-' && nextChar === '-') {
          inComment = true
          commentType = '--'
          continue
        }
        if (char === '/' && nextChar === '*') {
          inComment = true
          commentType = '/*'
          continue
        }
      }

      // End of comment
      if (inComment) {
        if (commentType === '--' && char === '\n') {
          inComment = false
          commentType = ''
        } else if (commentType === '/*' && char === '*' && nextChar === '/') {
          inComment = false
          commentType = ''
          i++ // Skip next char
        }
        continue
      }

      // Handle strings
      if (!inComment) {
        if (!inString && (char === '"' || char === "'")) {
          inString = true
          stringChar = char
        } else if (inString && char === stringChar) {
          // Check for escaped quotes
          let escapeCount = 0
          let j = i - 1
          while (j >= 0 && sqlContent[j] === '\\') {
            escapeCount++
            j--
          }
          if (escapeCount % 2 === 0) {
            inString = false
            stringChar = ''
          }
        }
      }

      // Add character to current statement
      if (!inComment) {
        currentStatement += char
      }

      // Check for statement end
      if (!inString && !inComment && char === ';') {
        const trimmed = currentStatement.trim()
        if (trimmed && !trimmed.startsWith('--') && !trimmed.startsWith('/*')) {
          statements.push(currentStatement.trim())
        }
        currentStatement = ''
      }
    }

    // Add remaining statement if any
    if (currentStatement.trim()) {
      statements.push(currentStatement.trim())
    }

    return statements
  }

  /**
   * Buscar servidores recentes (método público para HotelDashboardService)
   */
  async getRecentServers(limit: number = 5): Promise<any[]> {
    try {
      const servers = await this.db.query(`
        SELECT
          s.id,
          s.username,
          s.hotel_name,
          s.hotel_url,
          s.created_at,
          s.is_suspended
        FROM servers s
        ORDER BY s.created_at DESC
        LIMIT ?
      `, [limit])

      return servers.map((server: any) => ({
        id: server.id,
        usuario: server.username,
        hotel_name: server.hotel_name || server.hotel_nome,
        hotel_url: server.hotel_url,
        created_at: server.created_at,
        is_suspended: Boolean(server.is_suspended)
      }))
    } catch (error) {
      Logger.error('Erro ao buscar servidores recentes:', error)
      return []
    }
  }
}
