"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheService = void 0;
const node_cache_1 = __importDefault(require("node-cache"));
const redis_1 = require("redis");
const logger_1 = require("../utils/logger");
class CacheService {
    constructor(ttlSeconds = 300) {
        this.redisClient = null;
        this.redisEnabled = false;
        this.memoryCache = new node_cache_1.default({
            stdTTL: ttlSeconds,
            checkperiod: ttlSeconds * 0.2,
            useClones: false
        });
        this.memoryCache.on('expired', (key, value) => {
            logger_1.Logger.debug(`Memory cache expirado: ${key}`);
        });
        this.memoryCache.on('del', (key, value) => {
            logger_1.Logger.debug(`Memory cache removido: ${key}`);
        });
        // Tentar inicializar Redis se configurado
        this.initializeRedis();
    }
    /**
     * Inicializar conexão Redis (opcional)
     */
    async initializeRedis() {
        const redisUrl = process.env.REDIS_URL;
        const redisHost = process.env.REDIS_HOST;
        const redisPort = process.env.REDIS_PORT;
        const redisPassword = process.env.REDIS_PASSWORD;
        // Verificar se Redis está configurado
        if (!redisUrl && !redisHost) {
            logger_1.Logger.info('Redis não configurado, usando apenas cache em memória');
            return;
        }
        try {
            // Criar cliente Redis
            if (redisUrl) {
                this.redisClient = (0, redis_1.createClient)({ url: redisUrl });
            }
            else {
                const redisOptions = {
                    host: redisHost,
                    port: parseInt(redisPort || '6379')
                };
                if (redisPassword) {
                    redisOptions.password = redisPassword;
                }
                this.redisClient = (0, redis_1.createClient)(redisOptions);
            }
            // Configurar eventos
            this.redisClient.on('error', (err) => {
                logger_1.Logger.error('Erro no cliente Redis:', err);
                this.redisEnabled = false;
            });
            this.redisClient.on('ready', () => {
                logger_1.Logger.info('Redis conectado com sucesso');
                this.redisEnabled = true;
            });
            // Conectar
            await this.redisClient.connect();
        }
        catch (error) {
            logger_1.Logger.warn('Falha ao conectar com Redis, usando cache em memória:', error);
            this.redisEnabled = false;
        }
    }
    static getInstance() {
        if (!CacheService.instance) {
            CacheService.instance = new CacheService();
        }
        return CacheService.instance;
    }
    /**
     * Obter valor do cache (Redis primeiro, depois memória)
     */
    async get(key) {
        try {
            // Tentar Redis primeiro
            if (this.redisEnabled && this.redisClient) {
                const value = await this.redisClient.get(key);
                if (value !== null) {
                    try {
                        return JSON.parse(value);
                    }
                    catch {
                        return value;
                    }
                }
            }
            // Fallback para cache em memória
            return this.memoryCache.get(key);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter valor do cache:', error);
            return undefined;
        }
    }
    /**
     * Definir valor no cache (Redis e memória)
     */
    async set(key, value, ttl) {
        try {
            const serializedValue = typeof value === 'string' ? value : JSON.stringify(value);
            // Tentar Redis primeiro
            if (this.redisEnabled && this.redisClient) {
                try {
                    await this.redisClient.setEx(key, ttl || 300, serializedValue);
                }
                catch (redisError) {
                    logger_1.Logger.warn('Erro ao salvar no Redis, usando apenas memória:', redisError);
                }
            }
            // Sempre salvar no cache em memória como backup
            return this.memoryCache.set(key, value, ttl);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao definir valor no cache:', error);
            return false;
        }
    }
    /**
     * Verificar se chave existe no cache
     */
    async has(key) {
        try {
            // Tentar Redis primeiro
            if (this.redisEnabled && this.redisClient) {
                const exists = await this.redisClient.exists(key);
                if (exists)
                    return true;
            }
            // Fallback para cache em memória
            return this.memoryCache.has(key);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar chave no cache:', error);
            return false;
        }
    }
    /**
     * Verificar se chave existe no cache (síncrono - apenas memória)
     */
    hasSync(key) {
        return this.memoryCache.has(key);
    }
    /**
     * Remover chave do cache
     */
    async del(key) {
        try {
            const keys = Array.isArray(key) ? key : [key];
            let deletedCount = 0;
            // Tentar Redis primeiro
            if (this.redisEnabled && this.redisClient) {
                try {
                    deletedCount += await this.redisClient.del(keys);
                }
                catch (redisError) {
                    logger_1.Logger.warn('Erro ao remover do Redis:', redisError);
                }
            }
            // Sempre remover do cache em memória
            deletedCount += this.memoryCache.del(keys);
            return deletedCount;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover chave do cache:', error);
            return 0;
        }
    }
    /**
     * Limpar todo o cache
     */
    async flushAll() {
        try {
            // Limpar Redis se disponível
            if (this.redisEnabled && this.redisClient) {
                try {
                    await this.redisClient.flushAll();
                    logger_1.Logger.info('Redis cache limpo completamente');
                }
                catch (redisError) {
                    logger_1.Logger.warn('Erro ao limpar Redis cache:', redisError);
                }
            }
            // Sempre limpar cache em memória
            this.memoryCache.flushAll();
            logger_1.Logger.info('Memory cache limpo completamente');
        }
        catch (error) {
            logger_1.Logger.error('Erro ao limpar cache:', error);
        }
    }
    /**
     * Obter múltiplas chaves
     */
    async mget(keys) {
        try {
            // Tentar Redis primeiro
            if (this.redisEnabled && this.redisClient) {
                const values = await this.redisClient.mGet(keys);
                const result = {};
                keys.forEach((key, index) => {
                    const value = values[index];
                    if (value !== null) {
                        try {
                            result[key] = JSON.parse(value);
                        }
                        catch {
                            result[key] = value;
                        }
                    }
                });
                return result;
            }
            // Fallback para cache em memória
            return this.memoryCache.mget(keys);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter múltiplas chaves do cache:', error);
            return {};
        }
    }
    /**
     * Definir múltiplas chaves
     */
    async mset(keyValueSet, ttl) {
        try {
            // Tentar Redis primeiro
            if (this.redisEnabled && this.redisClient) {
                const pipeline = this.redisClient.multi();
                Object.entries(keyValueSet).forEach(([key, value]) => {
                    const serializedValue = typeof value === 'string' ? value : JSON.stringify(value);
                    pipeline.setEx(key, ttl || 300, serializedValue);
                });
                try {
                    await pipeline.exec();
                }
                catch (redisError) {
                    logger_1.Logger.warn('Erro ao salvar múltiplas chaves no Redis:', redisError);
                }
            }
            // Sempre salvar no cache em memória
            return this.memoryCache.mset(keyValueSet);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao definir múltiplas chaves no cache:', error);
            return false;
        }
    }
    /**
     * Definir múltiplas chaves (síncrono - apenas memória)
     */
    msetSync(keyValueSet) {
        try {
            return this.memoryCache.mset(keyValueSet);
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
        const memoryStats = this.memoryCache.getStats();
        return {
            memory: memoryStats,
            redis: {
                enabled: this.redisEnabled,
                connected: this.redisClient?.isOpen || false
            }
        };
    }
    /**
     * Verificar se Redis está habilitado
     */
    isRedisEnabled() {
        return this.redisEnabled;
    }
    /**
     * Verificar se Redis está conectado
     */
    isRedisConnected() {
        return this.redisClient?.isOpen || false;
    }
    /**
     * Fechar conexão Redis (para limpeza)
     */
    async close() {
        if (this.redisClient) {
            try {
                await this.redisClient.quit();
                logger_1.Logger.info('Conexão Redis fechada');
            }
            catch (error) {
                logger_1.Logger.error('Erro ao fechar conexão Redis:', error);
            }
        }
    }
    /**
     * Obter todas as chaves
     */
    keys() {
        try {
            return this.memoryCache.keys();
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
        const cached = await this.get(key);
        if (cached !== undefined) {
            return cached;
        }
        // Se não estiver em cache, executar função e armazenar
        try {
            const result = await fetchFunction();
            await this.set(key, result, ttl);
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
    async setIf(key, value, condition, ttl) {
        if (condition(value)) {
            await this.set(key, value, ttl); // Fire and forget
            return true;
        }
        return false;
    }
    /**
     * Incrementar valor numérico
     */
    incr(key, increment = 1) {
        try {
            return this.memoryCache.incr(key, increment);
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
            return this.memoryCache.decr(key, decrement);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao decrementar valor no cache:', error);
            return 0;
        }
    }
    /**
     * Cache com TTL personalizado por tipo de dado
     */
    async setWithTTLStrategy(key, value, strategy = 'medium') {
        const ttlMap = {
            short: 60, // 1 minuto
            medium: 300, // 5 minutos
            long: 3600 // 1 hora
        };
        return await this.set(key, value, ttlMap[strategy]);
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