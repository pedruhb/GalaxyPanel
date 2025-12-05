import NodeCache from 'node-cache';
export declare class CacheService {
    private memoryCache;
    private redisClient;
    private redisEnabled;
    private static instance;
    constructor(ttlSeconds?: number);
    /**
     * Inicializar conexão Redis (opcional)
     */
    private initializeRedis;
    static getInstance(): CacheService;
    /**
     * Obter valor do cache (Redis primeiro, depois memória)
     */
    get<T>(key: string): Promise<T | undefined>;
    /**
     * Definir valor no cache (Redis e memória)
     */
    set<T>(key: string, value: T, ttl?: number): Promise<boolean>;
    /**
     * Verificar se chave existe no cache
     */
    has(key: string): Promise<boolean>;
    /**
     * Verificar se chave existe no cache (síncrono - apenas memória)
     */
    hasSync(key: string): boolean;
    /**
     * Remover chave do cache
     */
    del(key: string | string[]): Promise<number>;
    /**
     * Limpar todo o cache
     */
    flushAll(): Promise<void>;
    /**
     * Obter múltiplas chaves
     */
    mget<T>(keys: string[]): Promise<{
        [key: string]: T;
    }>;
    /**
     * Definir múltiplas chaves
     */
    mset<T>(keyValueSet: {
        [key: string]: T;
    }, ttl?: number): Promise<boolean>;
    /**
     * Definir múltiplas chaves (síncrono - apenas memória)
     */
    msetSync<T>(keyValueSet: {
        [key: string]: T;
    }): boolean;
    /**
     * Obter estatísticas do cache
     */
    getStats(): {
        memory: NodeCache.Stats;
        redis?: {
            enabled: boolean;
            connected: boolean;
        };
    };
    /**
     * Verificar se Redis está habilitado
     */
    isRedisEnabled(): boolean;
    /**
     * Verificar se Redis está conectado
     */
    isRedisConnected(): boolean;
    /**
     * Fechar conexão Redis (para limpeza)
     */
    close(): Promise<void>;
    /**
     * Obter todas as chaves
     */
    keys(): string[];
    /**
     * Cache com função de callback
     */
    getOrSet<T>(key: string, fetchFunction: () => Promise<T>, ttl?: number): Promise<T>;
    /**
     * Cache condicional - só armazena se condição for verdadeira
     */
    setIf<T>(key: string, value: T, condition: (value: T) => boolean, ttl?: number): Promise<boolean>;
    /**
     * Incrementar valor numérico
     */
    incr(key: string, increment?: number): number;
    /**
     * Decrementar valor numérico
     */
    decr(key: string, decrement?: number): number;
    /**
     * Cache com TTL personalizado por tipo de dado
     */
    setWithTTLStrategy<T>(key: string, value: T, strategy?: 'short' | 'medium' | 'long'): Promise<boolean>;
    /**
     * Cache inteligente para estatísticas
     */
    getStatsCached<T>(cacheKey: string, fetchFunction: () => Promise<T>, forceRefresh?: boolean): Promise<T>;
}
//# sourceMappingURL=CacheService.d.ts.map