import NodeCache from 'node-cache';
export declare class CacheService {
    private cache;
    private static instance;
    constructor(ttlSeconds?: number);
    static getInstance(): CacheService;
    /**
     * Obter valor do cache
     */
    get<T>(key: string): T | undefined;
    /**
     * Definir valor no cache
     */
    set<T>(key: string, value: T, ttl?: number): boolean;
    /**
     * Verificar se chave existe no cache
     */
    has(key: string): boolean;
    /**
     * Remover chave do cache
     */
    del(key: string | string[]): number;
    /**
     * Limpar todo o cache
     */
    flushAll(): void;
    /**
     * Obter múltiplas chaves
     */
    mget<T>(keys: string[]): {
        [key: string]: T;
    };
    /**
     * Definir múltiplas chaves
     */
    mset<T>(keyValueSet: {
        [key: string]: T;
    }): boolean;
    /**
     * Obter estatísticas do cache
     */
    getStats(): NodeCache.Stats;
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
    setIf<T>(key: string, value: T, condition: (value: T) => boolean, ttl?: number): boolean;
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
    setWithTTLStrategy<T>(key: string, value: T, strategy?: 'short' | 'medium' | 'long'): boolean;
    /**
     * Cache inteligente para estatísticas
     */
    getStatsCached<T>(cacheKey: string, fetchFunction: () => Promise<T>, forceRefresh?: boolean): Promise<T>;
}
//# sourceMappingURL=CacheService.d.ts.map