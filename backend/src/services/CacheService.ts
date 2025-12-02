import NodeCache from 'node-cache'
import { Logger } from '../utils/logger'

export class CacheService {
  private cache: NodeCache
  private static instance: CacheService

  constructor(ttlSeconds: number = 300) { // 5 minutos padrão
    this.cache = new NodeCache({
      stdTTL: ttlSeconds,
      checkperiod: ttlSeconds * 0.2,
      useClones: false
    })

    this.cache.on('expired', (key, value) => {
      Logger.debug(`Cache expirado: ${key}`)
    })

    this.cache.on('del', (key, value) => {
      Logger.debug(`Cache removido: ${key}`)
    })
  }

  public static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService()
    }
    return CacheService.instance
  }

  /**
   * Obter valor do cache
   */
  get<T>(key: string): T | undefined {
    try {
      return this.cache.get<T>(key)
    } catch (error) {
      Logger.error('Erro ao obter valor do cache:', error)
      return undefined
    }
  }

  /**
   * Definir valor no cache
   */
  set<T>(key: string, value: T, ttl?: number): boolean {
    try {
      return this.cache.set(key, value, ttl)
    } catch (error) {
      Logger.error('Erro ao definir valor no cache:', error)
      return false
    }
  }

  /**
   * Verificar se chave existe no cache
   */
  has(key: string): boolean {
    return this.cache.has(key)
  }

  /**
   * Remover chave do cache
   */
  del(key: string | string[]): number {
    try {
      return this.cache.del(key)
    } catch (error) {
      Logger.error('Erro ao remover chave do cache:', error)
      return 0
    }
  }

  /**
   * Limpar todo o cache
   */
  flushAll(): void {
    try {
      this.cache.flushAll()
      Logger.info('Cache limpo completamente')
    } catch (error) {
      Logger.error('Erro ao limpar cache:', error)
    }
  }

  /**
   * Obter múltiplas chaves
   */
  mget<T>(keys: string[]): { [key: string]: T } {
    try {
      return this.cache.mget<T>(keys)
    } catch (error) {
      Logger.error('Erro ao obter múltiplas chaves do cache:', error)
      return {}
    }
  }

  /**
   * Definir múltiplas chaves
   */
  mset<T>(keyValueSet: { [key: string]: T }): boolean {
    try {
      return (this.cache as any).mset(keyValueSet)
    } catch (error) {
      Logger.error('Erro ao definir múltiplas chaves no cache:', error)
      return false
    }
  }

  /**
   * Obter estatísticas do cache
   */
  getStats(): NodeCache.Stats {
    return this.cache.getStats()
  }

  /**
   * Obter todas as chaves
   */
  keys(): string[] {
    try {
      return this.cache.keys()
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
    const cached = this.get<T>(key)
    if (cached !== undefined) {
      return cached
    }

    // Se não estiver em cache, executar função e armazenar
    try {
      const result = await fetchFunction()
      this.set(key, result, ttl)
      return result
    } catch (error) {
      Logger.error(`Erro ao executar função de cache para chave ${key}:`, error)
      throw error
    }
  }

  /**
   * Cache condicional - só armazena se condição for verdadeira
   */
  setIf<T>(key: string, value: T, condition: (value: T) => boolean, ttl?: number): boolean {
    if (condition(value)) {
      return this.set(key, value, ttl)
    }
    return false
  }

  /**
   * Incrementar valor numérico
   */
  incr(key: string, increment: number = 1): number {
    try {
      return (this.cache as any).incr(key, increment)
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
      return (this.cache as any).decr(key, decrement)
    } catch (error) {
      Logger.error('Erro ao decrementar valor no cache:', error)
      return 0
    }
  }

  /**
   * Cache com TTL personalizado por tipo de dado
   */
  setWithTTLStrategy<T>(key: string, value: T, strategy: 'short' | 'medium' | 'long' = 'medium'): boolean {
    const ttlMap = {
      short: 60,    // 1 minuto
      medium: 300,  // 5 minutos
      long: 3600    // 1 hora
    }

    return this.set(key, value, ttlMap[strategy])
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
