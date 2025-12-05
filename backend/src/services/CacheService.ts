import NodeCache from 'node-cache'
import { createClient, RedisClientType } from 'redis'
import { Logger } from '@/utils/logger'

export class CacheService {
  private memoryCache: NodeCache
  private redisClient: RedisClientType | null = null
  private redisEnabled: boolean = false
  private static instance: CacheService

  constructor(ttlSeconds: number = 300) { // 5 minutos padrão
    this.memoryCache = new NodeCache({
      stdTTL: ttlSeconds,
      checkperiod: ttlSeconds * 0.2,
      useClones: false
    })

    this.memoryCache.on('expired', (key, value) => {
      Logger.debug(`Memory cache expirado: ${key}`)
    })

    this.memoryCache.on('del', (key, value) => {
      Logger.debug(`Memory cache removido: ${key}`)
    })

    // Tentar inicializar Redis se configurado
    this.initializeRedis()
  }

  /**
   * Inicializar conexão Redis (opcional)
   */
  private async initializeRedis(): Promise<void> {
    const redisUrl = process.env.REDIS_URL
    const redisHost = process.env.REDIS_HOST
    const redisPort = process.env.REDIS_PORT
    const redisPassword = process.env.REDIS_PASSWORD

    // Verificar se Redis está configurado
    if (!redisUrl && !redisHost) {
      Logger.info('Redis não configurado, usando apenas cache em memória')
      return
    }

    try {
      // Criar cliente Redis
      if (redisUrl) {
        this.redisClient = createClient({ url: redisUrl })
      } else {
        const redisOptions: any = {
          host: redisHost,
          port: parseInt(redisPort || '6379')
        }
        if (redisPassword) {
          redisOptions.password = redisPassword
        }
        this.redisClient = createClient(redisOptions)
      }

      // Configurar eventos
      this.redisClient.on('error', (err) => {
        Logger.error('Erro no cliente Redis:', err)
        this.redisEnabled = false
      })

      this.redisClient.on('ready', () => {
        Logger.info('Redis conectado com sucesso')
        this.redisEnabled = true
      })

      // Conectar
      await this.redisClient.connect()

    } catch (error) {
      Logger.warn('Falha ao conectar com Redis, usando cache em memória:', error)
      this.redisEnabled = false
    }
  }

  public static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService()
    }
    return CacheService.instance
  }

  /**
   * Obter valor do cache (Redis primeiro, depois memória)
   */
  async get<T>(key: string): Promise<T | undefined> {
    try {
      // Tentar Redis primeiro
      if (this.redisEnabled && this.redisClient) {
        const value = await this.redisClient.get(key)
        if (value !== null) {
          try {
            return JSON.parse(value) as T
          } catch {
            return value as T
          }
        }
      }

      // Fallback para cache em memória
      return this.memoryCache.get<T>(key)
    } catch (error) {
      Logger.error('Erro ao obter valor do cache:', error)
      return undefined
    }
  }

  /**
   * Definir valor no cache (Redis e memória)
   */
  async set<T>(key: string, value: T, ttl?: number): Promise<boolean> {
    try {
      const serializedValue = typeof value === 'string' ? value : JSON.stringify(value)

      // Tentar Redis primeiro
      if (this.redisEnabled && this.redisClient) {
        try {
          await this.redisClient.setEx(key, ttl || 300, serializedValue)
        } catch (redisError) {
          Logger.warn('Erro ao salvar no Redis, usando apenas memória:', redisError)
        }
      }

      // Sempre salvar no cache em memória como backup
      return this.memoryCache.set(key, value, ttl)
    } catch (error) {
      Logger.error('Erro ao definir valor no cache:', error)
      return false
    }
  }

  /**
   * Verificar se chave existe no cache
   */
  async has(key: string): Promise<boolean> {
    try {
      // Tentar Redis primeiro
      if (this.redisEnabled && this.redisClient) {
        const exists = await this.redisClient.exists(key)
        if (exists) return true
      }

      // Fallback para cache em memória
      return this.memoryCache.has(key)
    } catch (error) {
      Logger.error('Erro ao verificar chave no cache:', error)
      return false
    }
  }

  /**
   * Verificar se chave existe no cache (síncrono - apenas memória)
   */
  hasSync(key: string): boolean {
    return this.memoryCache.has(key)
  }

  /**
   * Remover chave do cache
   */
  async del(key: string | string[]): Promise<number> {
    try {
      const keys = Array.isArray(key) ? key : [key]
      let deletedCount = 0

      // Tentar Redis primeiro
      if (this.redisEnabled && this.redisClient) {
        try {
          deletedCount += await this.redisClient.del(keys)
        } catch (redisError) {
          Logger.warn('Erro ao remover do Redis:', redisError)
        }
      }

      // Sempre remover do cache em memória
      deletedCount += this.memoryCache.del(keys)

      return deletedCount
    } catch (error) {
      Logger.error('Erro ao remover chave do cache:', error)
      return 0
    }
  }

  /**
   * Limpar todo o cache
   */
  async flushAll(): Promise<void> {
    try {
      // Limpar Redis se disponível
      if (this.redisEnabled && this.redisClient) {
        try {
          await this.redisClient.flushAll()
          Logger.info('Redis cache limpo completamente')
        } catch (redisError) {
          Logger.warn('Erro ao limpar Redis cache:', redisError)
        }
      }

      // Sempre limpar cache em memória
      this.memoryCache.flushAll()
      Logger.info('Memory cache limpo completamente')
    } catch (error) {
      Logger.error('Erro ao limpar cache:', error)
    }
  }

  /**
   * Obter múltiplas chaves
   */
  async mget<T>(keys: string[]): Promise<{ [key: string]: T }> {
    try {
      // Tentar Redis primeiro
      if (this.redisEnabled && this.redisClient) {
        const values = await this.redisClient.mGet(keys)
        const result: { [key: string]: T } = {}

        keys.forEach((key, index) => {
          const value = values[index]
          if (value !== null) {
            try {
              result[key] = JSON.parse(value) as T
            } catch {
              result[key] = value as T
            }
          }
        })

        return result
      }

      // Fallback para cache em memória
      return this.memoryCache.mget<T>(keys)
    } catch (error) {
      Logger.error('Erro ao obter múltiplas chaves do cache:', error)
      return {}
    }
  }

  /**
   * Definir múltiplas chaves
   */
  async mset<T>(keyValueSet: { [key: string]: T }, ttl?: number): Promise<boolean> {
    try {
      // Tentar Redis primeiro
      if (this.redisEnabled && this.redisClient) {
        const pipeline = this.redisClient.multi()

        Object.entries(keyValueSet).forEach(([key, value]) => {
          const serializedValue = typeof value === 'string' ? value : JSON.stringify(value)
          pipeline.setEx(key, ttl || 300, serializedValue)
        })

        try {
          await pipeline.exec()
        } catch (redisError) {
          Logger.warn('Erro ao salvar múltiplas chaves no Redis:', redisError)
        }
      }

      // Sempre salvar no cache em memória
      return (this.memoryCache as any).mset(keyValueSet)
    } catch (error) {
      Logger.error('Erro ao definir múltiplas chaves no cache:', error)
      return false
    }
  }

  /**
   * Definir múltiplas chaves (síncrono - apenas memória)
   */
  msetSync<T>(keyValueSet: { [key: string]: T }): boolean {
    try {
      return (this.memoryCache as any).mset(keyValueSet)
    } catch (error) {
      Logger.error('Erro ao definir múltiplas chaves no cache:', error)
      return false
    }
  }

  /**
   * Obter estatísticas do cache
   */
  getStats(): { memory: NodeCache.Stats; redis?: { enabled: boolean; connected: boolean } } {
    const memoryStats = this.memoryCache.getStats()

    return {
      memory: memoryStats,
      redis: {
        enabled: this.redisEnabled,
        connected: this.redisClient?.isOpen || false
      }
    }
  }

  /**
   * Verificar se Redis está habilitado
   */
  isRedisEnabled(): boolean {
    return this.redisEnabled
  }

  /**
   * Verificar se Redis está conectado
   */
  isRedisConnected(): boolean {
    return this.redisClient?.isOpen || false
  }

  /**
   * Fechar conexão Redis (para limpeza)
   */
  async close(): Promise<void> {
    if (this.redisClient) {
      try {
        await this.redisClient.quit()
        Logger.info('Conexão Redis fechada')
      } catch (error) {
        Logger.error('Erro ao fechar conexão Redis:', error)
      }
    }
  }

  /**
   * Obter todas as chaves
   */
  keys(): string[] {
    try {
      return this.memoryCache.keys()
    } catch (error) {
      Logger.error('Erro ao obter chaves do cache:', error)
      return []
    }
  }

  /**
   * Cache com função de callback
   */
  async getOrSet<T>(
    key: string,
    fetchFunction: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    // Tentar obter do cache primeiro
    const cached = await this.get<T>(key)
    if (cached !== undefined) {
      return cached
    }

    // Se não estiver em cache, executar função e armazenar
    try {
      const result = await fetchFunction()
      await this.set(key, result, ttl)
      return result
    } catch (error) {
      Logger.error(`Erro ao executar função de cache para chave ${key}:`, error)
      throw error
    }
  }

  /**
   * Cache condicional - só armazena se condição for verdadeira
   */
  async setIf<T>(key: string, value: T, condition: (value: T) => boolean, ttl?: number): Promise<boolean> {
    if (condition(value)) {
      await this.set(key, value, ttl) // Fire and forget
      return true
    }
    return false
  }

  /**
   * Incrementar valor numérico
   */
  incr(key: string, increment: number = 1): number {
    try {
      return (this.memoryCache as any).incr(key, increment)
    } catch (error) {
      Logger.error('Erro ao incrementar valor no cache:', error)
      return 0
    }
  }

  /**
   * Decrementar valor numérico
   */
  decr(key: string, decrement: number = 1): number {
    try {
      return (this.memoryCache as any).decr(key, decrement)
    } catch (error) {
      Logger.error('Erro ao decrementar valor no cache:', error)
      return 0
    }
  }

  /**
   * Cache com TTL personalizado por tipo de dado
   */
  async setWithTTLStrategy<T>(key: string, value: T, strategy: 'short' | 'medium' | 'long' = 'medium'): Promise<boolean> {
    const ttlMap = {
      short: 60,    // 1 minuto
      medium: 300,  // 5 minutos
      long: 3600    // 1 hora
    }

    return await this.set(key, value, ttlMap[strategy])
  }

  /**
   * Cache inteligente para estatísticas
   */
  async getStatsCached<T>(
    cacheKey: string,
    fetchFunction: () => Promise<T>,
    forceRefresh: boolean = false
  ): Promise<T> {
    if (forceRefresh) {
      this.del(cacheKey)
    }

    return this.getOrSet(cacheKey, fetchFunction, 300) // 5 minutos para estatísticas
  }
}
