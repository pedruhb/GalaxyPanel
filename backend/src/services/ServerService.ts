import Database from '@/config/database'
import { Server, CreateServerRequest, UpdateServerRequest } from '@/types'
import { Logger } from '@/utils/logger'
import { HestiaCPService } from './HestiaCPService'
import { EmulatorService } from './EmulatorService'
import { CMSService } from './CMSService'
import { PHBToolsService } from './PHBToolsService'
import { ResellerService } from './ResellerService'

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
  private tools = new PHBToolsService()
  private resellerService = new ResellerService()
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
    if (data.hotel_nome && !/^[a-zA-Z0-9\s\-_.]{1,50}$/.test(data.hotel_nome)) {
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
      await this.db.query('SELECT 1 FROM servidores LIMIT 1')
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
        cms_type: row.cms_type || 'cosmic',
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
        SELECT s.*, p.nome as plano_nome, p.vesta_nome, p.espaco
        FROM servidores s
        LEFT JOIN planos p ON p.id = s.plano
        WHERE s.id = ?
      `

      const rows = await this.db.query(sql, [id])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        cliente_email: row.cliente_email,
        usuario: row.usuario,
        senha: row.senha,
        bloqueado: row.bloqueado === 'sim',
        plano: row.plano,
        hotel_nome: row.hotel_nome,
        hotel_url: row.hotel_url,
        cms: row.cms || 'cosmic',
        porta_tcp: row.porta_tcp,
        porta_mus: row.porta_mus,
        porta_nitro: row.porta_nitro,
        data_criacao: new Date(row.data_criacao * 1000),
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
        SELECT s.*, p.nome as plano_nome, p.vesta_nome, p.espaco
        FROM servidores s
        LEFT JOIN planos p ON p.id = s.plano
        WHERE s.cliente_email = ?
        AND s.bloqueado = 'nao'
        ORDER BY s.data_criacao DESC
        LIMIT 1
      `
      const rows = await this.db.query(serverSql, [userEmail]) as any[]

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        cliente_email: row.cliente_email,
        usuario: row.usuario,
        senha: row.senha,
        bloqueado: row.bloqueado === 'sim',
        plano: row.plano,
        hotel_nome: row.hotel_nome,
        hotel_url: row.hotel_url,
        cms: row.cms || 'cosmic',
        porta_tcp: row.porta_tcp,
        porta_mus: row.porta_mus,
        porta_nitro: row.porta_nitro,
        data_criacao: new Date(row.data_criacao * 1000),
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
        SELECT s.*, p.nome as plano_nome, p.vesta_nome, p.espaco
        FROM servidores s
        LEFT JOIN planos p ON p.id = s.plano
        WHERE s.usuario = ?
      `

      const rows = await this.db.query(sql, [username])

      if (rows.length === 0) {
        return null
      }

      const row = rows[0]
      return {
        id: row.id,
        cliente_email: row.cliente_email,
        usuario: row.usuario,
        senha: row.senha,
        bloqueado: row.bloqueado === 'sim',
        plano: row.plano,
        hotel_nome: row.hotel_nome,
        hotel_url: row.hotel_url,
        cms: row.cms || 'cosmic',
        porta_tcp: row.porta_tcp,
        porta_mus: row.porta_mus,
        porta_nitro: row.porta_nitro,
        data_criacao: new Date(row.data_criacao * 1000),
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
      const planoSql = 'SELECT vesta_nome FROM planos WHERE id = ?'
      const planoRows = await transaction.execute(planoSql, [data.plano]) as any[]
      if (planoRows.length === 0) {
        throw new Error('Plano não encontrado')
      }
      const planoVestaNome = planoRows[0].vesta_nome

      // 3. Criar conta no HestiaCP
      const hestiaSuccess = await this.hestiaCP.createAccount(
        data.usuario,
        data.senha,
        data.cliente_email,
        planoVestaNome
      )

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
      const dbSuccess = await this.hestiaCP.createDatabase(data.usuario, 'h')
      if (!dbSuccess) {
        throw new Error('Falha ao criar banco de dados')
      }

      // 6. Inserir servidor no banco
      const serverSql = `
        INSERT INTO servidores (
          cliente_email, usuario, senha, plano, hotel_url, hotel_nome,
          porta_tcp, porta_mus, porta_nitro, data_criacao, bloqueado, cms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'nao', ?)
      `

      const result = await transaction.execute(serverSql, [
        data.cliente_email,
        data.usuario,
        data.senha,
        data.plano,
        data.hotel_url,
        data.hotel_nome,
        portaTcp,
        portaMus,
        portaNitro,
        Math.floor(Date.now() / 1000),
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

      if (data.hotel_nome !== undefined) {
        updateFields.push('hotel_nome = ?')
        updateValues.push(data.hotel_nome)
      }
      if (data.cliente_email !== undefined) {
        updateFields.push('cliente_email = ?')
        updateValues.push(data.cliente_email)
      }
      if (data.hotel_url !== undefined) {
        updateFields.push('hotel_url = ?')
        updateValues.push(data.hotel_url)
      }
      if (data.bloqueado !== undefined) {
        updateFields.push('bloqueado = ?')
        updateValues.push(data.bloqueado ? 'sim' : 'nao')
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

      const sql = `UPDATE servidores SET ${updateFields.join(', ')} WHERE id = ?`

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

      // 3. Verificar se o novo domínio não está sendo usado por outro servidor
      const existingServer = await transaction.execute(
        'SELECT id, usuario FROM servidores WHERE hotel_url LIKE ? AND id != ?',
        [`%${cleanNewDomain}%`, id]
      )

      if (existingServer.length > 0) {
        throw new Error(`O domínio ${cleanNewDomain} já está sendo usado por outro servidor`)
      }

      // 4. Adicionar o novo domínio no HestiaCP
      const addDomainSuccess = await this.hestiaCP.addDomain(server.usuario, cleanNewDomain)
      if (!addDomainSuccess) {
        throw new Error('Falha ao adicionar o novo domínio no HestiaCP')
      }

      // 5. Mover arquivos para a nova pasta do domínio
      try {
        // O HestiaCP normalmente cria a estrutura de pastas automaticamente quando adiciona um domínio
        // Mas podemos precisar mover arquivos específicos se necessário
        Logger.info(`Estrutura de arquivos para domínio ${cleanNewDomain} criada no HestiaCP`)
      } catch (fileError) {
        Logger.warn('Aviso ao mover arquivos:', fileError)
        // Não falhar a operação por causa de arquivos
      }

      // 6. Remover o domínio antigo do HestiaCP
      const removeDomainSuccess = await this.hestiaCP.removeDomain(server.usuario, oldDomain)
      if (!removeDomainSuccess) {
        Logger.warn(`Aviso: Não foi possível remover o domínio antigo ${oldDomain} do HestiaCP`)
        // Não falhar a operação, mas registrar o aviso
      }

      // 7. Atualizar o banco de dados com o novo domínio
      const newHotelUrl = `http://${cleanNewDomain}`
      await transaction.execute(
        'UPDATE servidores SET hotel_url = ?, updated_at = NOW() WHERE id = ?',
        [newHotelUrl, id]
      )

      // 8. Registrar log de auditoria
      await transaction.execute(
        'INSERT INTO audit_logs (user_id, action, details, created_at) VALUES (?, ?, ?, NOW())',
        [userId, 'DOMAIN_CHANGE', `Domínio alterado: ${oldDomain} -> ${cleanNewDomain} (Servidor ID: ${id})`]
      )

      await transaction.commit()

      Logger.info(`Troca de domínio concluída: ${oldDomain} -> ${cleanNewDomain} para servidor ${id}`)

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

      Logger.info(`Removendo servidor: ${server.usuario}`)

      // 0. Decrementar RAM usada pelo revendedor (se aplicável)
      if (server.reseller_id) {
        try {
          // Obter RAM do plano do servidor
          const planSql = 'SELECT memoria_ram_emulador FROM plans WHERE id = ?'
          const planResult = await transaction.execute(planSql, [server.plan_id])
          const planMemory = planResult[0]?.memoria_ram_emulador || 256 // Padrão 256MB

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
      await this.hestiaCP.deleteAccount(server.usuario)

      // 3. Remover do banco
      const sql = 'DELETE FROM servidores WHERE id = ?'
      await transaction.execute(sql, [id])

      await transaction.commit()

      // Clear cache after delete
      this.cache.clear()

      Logger.info(`Servidor removido: ${server.usuario}`)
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

      Logger.info(`Suspendendo servidor: ${server.usuario}`)

      // Suspender no HestiaCP
      const hestiaSuccess = await this.hestiaCP.suspendAccount(server.usuario)

      if (hestiaSuccess) {
        // Atualizar status no banco
        await this.update(id, { bloqueado: true })

        // Suspender emulador se existir
        const emulator = await this.emulator.findByServerId(id)
        if (emulator && emulator.status === 'running') {
          await this.emulator.stopEmulator(emulator)
        }

        Logger.info(`Servidor suspenso: ${server.usuario}`)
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

      Logger.info(`Reativando servidor: ${server.usuario}`)

      // Reativar no HestiaCP
      const hestiaSuccess = await this.hestiaCP.unsuspendAccount(server.usuario)

      if (hestiaSuccess) {
        // Atualizar status no banco
        await this.update(id, { bloqueado: false })

        Logger.info(`Servidor reativado: ${server.usuario}`)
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
  private async installCMS(serverId: number, cmsId: number): Promise<void> {
    try {
      const server = await this.findById(serverId)
      const cmsData = await this.cms.findById(cmsId)

      if (!server || !cmsData) {
        throw new Error('Servidor ou CMS não encontrados')
      }

      Logger.info(`Instalando CMS ${cmsData.nome} no servidor ${server.usuario}`)

      // Implementar instalação da CMS via SSH
      // Esta é uma versão simplificada - em produção seria mais complexa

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

      Logger.info(`Preparando emulador para ${server.usuario}`)

      // Criar instância do emulador
      await this.emulator.createInstance(serverId, server.usuario)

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

      Logger.info(`Reiniciando servidor: ${server.usuario}`)

      // Reiniciar emulador se existir
      const emulator = await this.emulator.findByServerId(id)
      if (emulator) {
        await this.emulator.restartEmulator(emulator)
      }

      // Reiniciar serviços no HestiaCP se necessário
      // await this.hestiaCP.restartService('nginx')
      // await this.hestiaCP.restartService('php-fpm')

      Logger.info(`Servidor reiniciado: ${server.usuario}`)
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
        active: servers.filter(s => !s.bloqueado).length,
        suspended: servers.filter(s => s.bloqueado).length,
        byPlan: {} as Record<number, number>
      }

      servers.forEach(server => {
        stats.byPlan[server.plano] = (stats.byPlan[server.plano] || 0) + 1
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
        SELECT s.*, p.nome as plano_nome, p.vesta_nome, p.espaco
        FROM servidores s
        LEFT JOIN planos p ON p.id = s.plano
        WHERE s.plano = ?
        ORDER BY s.data_criacao DESC
      `

      const rows = await this.db.query(sql, [planId])

      return rows.map(row => ({
        id: row.id,
        cliente_email: row.cliente_email,
        usuario: row.usuario,
        senha: row.senha,
        bloqueado: row.bloqueado === 'sim',
        plano: row.plano,
        hotel_nome: row.hotel_nome,
        hotel_url: row.hotel_url,
        cms: row.cms || 'cosmic',
        porta_tcp: row.porta_tcp,
        porta_mus: row.porta_mus,
        porta_nitro: row.porta_nitro,
        data_criacao: new Date(row.data_criacao * 1000),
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
      const [rows] = await Database.execute(`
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
        usuario: row.usuario,
        cliente_email: row.cliente_email,
        hotel_url: row.hotel_url,
        porta_tcp: row.porta_tcp,
        porta_mus: row.porta_mus,
        porta_nitro: row.porta_nitro,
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
        usuario: row.usuario,
        cliente_email: row.cliente_email,
        hotel_url: row.hotel_url,
        porta_tcp: row.porta_tcp,
        porta_mus: row.porta_mus,
        porta_nitro: row.porta_nitro,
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
        hotel_name: row.hotel_nome,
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
        updateFields.push('hotel_nome = ?')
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
}
