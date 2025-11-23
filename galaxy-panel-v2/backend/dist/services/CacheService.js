"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheService = void 0;
const node_cache_1 = __importDefault(require("node-cache"));
const logger_1 = require("@/utils/logger");
class CacheService {
    constructor(ttlSeconds = 300) {
        this.cache = new node_cache_1.default({
            stdTTL: ttlSeconds,
            checkperiod: ttlSeconds * 0.2,
            useClones: false
        });
        this.cache.on('expired', (key, value) => {
            logger_1.Logger.debug(`Cache expirado: ${key}`);
        });
        this.cache.on('del', (key, value) => {
            logger_1.Logger.debug(`Cache removido: ${key}`);
        });
    }
    static getInstance() {
        if (!CacheService.instance) {
            CacheService.instance = new CacheService();
        }
        return CacheService.instance;
    }
    /**
     * Obter valor do cache
     */
    get(key) {
        try {
            return this.cache.get(key);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter valor do cache:', error);
            return undefined;
        }
    }
    /**
     * Definir valor no cache
     */
    set(key, value, ttl) {
        try {
            return this.cache.set(key, value, ttl);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao definir valor no cache:', error);
            return false;
        }
    }
    /**
     * Verificar se chave existe no cache
     */
    has(key) {
        return this.cache.has(key);
    }
    /**
     * Remover chave do cache
     */
    del(key) {
        try {
            return this.cache.del(key);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover chave do cache:', error);
            return 0;
        }
    }
    /**
     * Limpar todo o cache
     */
    flushAll() {
        try {
            this.cache.flushAll();
            logger_1.Logger.info('Cache limpo completamente');
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar cache:', error);
        }
    }
    /**
     * Obter múltiplas chaves
     */
    mget(keys) {
        try {
            return this.cache.mget(keys);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter múltiplas chaves do cache:', error);
            return {};
        }
    }
    /**
     * Definir múltiplas chaves
     */
    mset(keyValueSet) {
        try {
            return this.cache.mset(keyValueSet);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao definir múltiplas chaves no cache:', error);
            return false;
        }
    }
    /**
     * Obter estatísticas do cache
     */
    getStats() {
        return this.cache.getStats();
    }
    /**
     * Obter todas as chaves
     */
    keys() {
        try {
            return this.cache.keys();
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter chaves do cache:', error);
            return [];
        }
    }
    /**
     * Cache com função de callback
     */
    async getOrSet(key, fetchFunction, ttl) {
        // Tentar obter do cache primeiro
        const cached = this.get(key);
        if (cached !== undefined) {
            return cached;
        }
        // Se não estiver em cache, executar função e armazenar
        try {
            const result = await fetchFunction();
            this.set(key, result, ttl);
            return result;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao executar função de cache para chave ${key}:`, error);
            throw error;
        }
    }
    /**
     * Cache condicional - só armazena se condição for verdadeira
     */
    setIf(key, value, condition, ttl) {
        if (condition(value)) {
            return this.set(key, value, ttl);
        }
        return false;
    }
    /**
     * Incrementar valor numérico
     */
    incr(key, increment = 1) {
        try {
            return this.cache.incr(key, increment);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao incrementar valor no cache:', error);
            return 0;
        }
    }
    /**
     * Decrementar valor numérico
     */
    decr(key, decrement = 1) {
        try {
            return this.cache.decr(key, decrement);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao decrementar valor no cache:', error);
            return 0;
        }
    }
    /**
     * Cache com TTL personalizado por tipo de dado
     */
    setWithTTLStrategy(key, value, strategy = 'medium') {
        const ttlMap = {
            short: 60, // 1 minuto
            medium: 300, // 5 minutos
            long: 3600 // 1 hora
        };
        return this.set(key, value, ttlMap[strategy]);
    }
    /**
     * Cache inteligente para estatísticas
     */
    async getStatsCached(cacheKey, fetchFunction, forceRefresh = false) {
        if (forceRefresh) {
            this.del(cacheKey);
        }
        return this.getOrSet(cacheKey, fetchFunction, 300); // 5 minutos para estatísticas
    }
}
exports.CacheService = CacheService;
//# sourceMappingURL=CacheService.js.map