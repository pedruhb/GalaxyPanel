"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MonitoringService = void 0;
const os = __importStar(require("os"));
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const CacheService_1 = require("./CacheService");
class MonitoringService {
    constructor() {
        this.cache = CacheService_1.CacheService.getInstance();
        this.startTime = Date.now();
        this.requestCount = 0;
        this.errorCount = 0;
        this.responseTimes = [];
        this.endpointStats = {};
        this.methodStats = {};
    }
    /**
     * Registra uma requisição
     */
    recordRequest(method, endpoint, responseTime, isError = false) {
        this.requestCount++;
        if (isError)
            this.errorCount++;
        // Registrar tempo de resposta (manter apenas os últimos 1000)
        this.responseTimes.push(responseTime);
        if (this.responseTimes.length > 1000) {
            this.responseTimes.shift();
        }
        // Estatísticas por endpoint
        const key = `${method} ${endpoint}`;
        this.endpointStats[key] = (this.endpointStats[key] || 0) + 1;
        // Estatísticas por método
        this.methodStats[method] = (this.methodStats[method] || 0) + 1;
    }
    /**
     * Obtém métricas do sistema
     */
    async getSystemMetrics() {
        try {
            const cpus = os.cpus();
            const totalMemory = os.totalmem();
            const freeMemory = os.freemem();
            const usedMemory = totalMemory - freeMemory;
            // CPU Usage calculation
            let cpuUsage = 0;
            if (cpus.length > 0) {
                const totalIdle = cpus.reduce((acc, cpu) => acc + cpu.times.idle, 0);
                const totalTick = cpus.reduce((acc, cpu) => acc + Object.values(cpu.times).reduce((a, b) => a + b), 0);
                cpuUsage = 100 - ~~(100 * totalIdle / totalTick);
            }
            // Disk usage using fs.statSync
            const fs = require('fs');
            const path = require('path');
            let diskStats = { total: 0, used: 0, free: 0 };
            try {
                // Get disk stats for current directory (usually / or C:)
                const stats = fs.statSync('.');
                const diskInfo = fs.constants ? fs.constants : require('constants');
                // For Unix-like systems
                if (process.platform !== 'win32') {
                    try {
                        const { execSync } = require('child_process');
                        const dfOutput = execSync('df -k . | tail -1', { encoding: 'utf8' });
                        const parts = dfOutput.trim().split(/\s+/);
                        if (parts.length >= 4) {
                            diskStats.total = parseInt(parts[1]) * 1024; // Convert KB to bytes
                            diskStats.used = parseInt(parts[2]) * 1024;
                            diskStats.free = parseInt(parts[3]) * 1024;
                        }
                    }
                    catch (error) {
                        // Fallback to basic calculation
                        diskStats = {
                            total: totalMemory * 10, // Rough estimate
                            used: usedMemory * 5,
                            free: totalMemory * 5
                        };
                    }
                }
                else {
                    // For Windows systems
                    try {
                        const { execSync } = require('child_process');
                        const wmicOutput = execSync('wmic logicaldisk where "DeviceID=\'C:\'" get Size,FreeSpace /value', { encoding: 'utf8' });
                        const sizeMatch = wmicOutput.match(/Size=(\d+)/);
                        const freeMatch = wmicOutput.match(/FreeSpace=(\d+)/);
                        if (sizeMatch && freeMatch) {
                            diskStats.total = parseInt(sizeMatch[1]);
                            diskStats.free = parseInt(freeMatch[1]);
                            diskStats.used = diskStats.total - diskStats.free;
                        }
                    }
                    catch (error) {
                        // Fallback
                        diskStats = {
                            total: totalMemory * 10,
                            used: usedMemory * 5,
                            free: totalMemory * 5
                        };
                    }
                }
            }
            catch (error) {
                // Fallback values
                diskStats = {
                    total: totalMemory * 10,
                    used: usedMemory * 5,
                    free: totalMemory * 5
                };
            }
            // Network interfaces
            const networkInterfaces = os.networkInterfaces();
            const interfaces = Object.keys(networkInterfaces);
            return {
                timestamp: new Date(),
                cpu: {
                    usage: Math.round(cpuUsage * 100) / 100,
                    cores: cpus.length,
                    model: cpus[0]?.model || 'Unknown'
                },
                memory: {
                    total: totalMemory,
                    used: usedMemory,
                    free: freeMemory,
                    usage_percent: Math.round((usedMemory / totalMemory) * 10000) / 100
                },
                disk: {
                    total: diskStats.total,
                    used: diskStats.used,
                    free: diskStats.free,
                    usage_percent: Math.round((diskStats.used / diskStats.total) * 10000) / 100
                },
                network: {
                    interfaces,
                    connections: await this.getActiveConnections()
                },
                process: {
                    pid: process.pid,
                    uptime: Math.floor((Date.now() - this.startTime) / 1000),
                    memory_usage: Math.round(process.memoryUsage().heapUsed / 1024 / 1024 * 100) / 100
                }
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter métricas do sistema:', error);
            throw error;
        }
    }
    /**
     * Obtém métricas da aplicação
     */
    async getApplicationMetrics() {
        try {
            // Calcular tempo médio de resposta
            const avgResponseTime = this.responseTimes.length > 0
                ? Math.round(this.responseTimes.reduce((a, b) => a + b, 0) / this.responseTimes.length)
                : 0;
            // Estatísticas do banco
            const dbStats = await this.getDatabaseStats();
            // Estatísticas do cache
            const cacheStats = this.cache.getStats();
            // Calcular hit rate do cache
            const totalCacheOps = cacheStats.memory.hits + cacheStats.memory.misses;
            const cacheHitRate = totalCacheOps > 0 ? Math.round((cacheStats.memory.hits / totalCacheOps) * 10000) / 100 : 0;
            // Estatísticas de usuários (simplified)
            const userStats = await this.getUserStats();
            return {
                timestamp: new Date(),
                requests: {
                    total: this.requestCount,
                    by_endpoint: { ...this.endpointStats },
                    by_method: { ...this.methodStats },
                    errors: this.errorCount,
                    avg_response_time: avgResponseTime
                },
                database: dbStats,
                cache: {
                    hits: cacheStats.memory.hits,
                    misses: cacheStats.memory.misses,
                    hit_rate: cacheHitRate,
                    keys_count: cacheStats.memory.keys
                },
                users: userStats
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter métricas da aplicação:', error);
            throw error;
        }
    }
    /**
     * Obtém estatísticas do banco de dados
     */
    async getDatabaseStats() {
        try {
            // Em produção, use uma biblioteca como 'mysql2' para obter estatísticas reais
            // Por enquanto, estatísticas simuladas
            return {
                connections: {
                    active: Math.floor(Math.random() * 10) + 1,
                    idle: Math.floor(Math.random() * 5) + 1,
                    total: Math.floor(Math.random() * 15) + 5
                },
                queries_per_second: Math.floor(Math.random() * 100) + 10,
                slow_queries: Math.floor(Math.random() * 5)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas do banco:', error);
            return {
                connections: { active: 0, idle: 0, total: 0 },
                queries_per_second: 0,
                slow_queries: 0
            };
        }
    }
    /**
     * Obtém número de conexões ativas (estimativa baseada em sessões ativas)
     */
    async getActiveConnections() {
        try {
            const db = database_1.default.getInstance();
            // Contar sessões ativas nos últimos 5 minutos como conexões ativas
            const result = await db.query(`
        SELECT COUNT(*) as count
        FROM user_sessions
        WHERE last_activity > DATE_SUB(NOW(), INTERVAL 5 MINUTE)
      `);
            return result[0].count || 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter conexões ativas:', error);
            return 0;
        }
    }
    /**
     * Obtém estatísticas de usuários
     */
    async getUserStats() {
        try {
            const db = database_1.default.getInstance();
            const [activeResult, totalResult, onlineResult] = await Promise.all([
                db.query('SELECT COUNT(*) as count FROM user_sessions WHERE last_activity > DATE_SUB(NOW(), INTERVAL 30 MINUTE)'),
                db.query('SELECT COUNT(*) as count FROM users'),
                db.query('SELECT COUNT(*) as count FROM users WHERE online = 1')
            ]);
            return {
                active_sessions: activeResult[0].count,
                total_users: totalResult[0].count,
                online_users: onlineResult[0].count
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas de usuários:', error);
            return {
                active_sessions: 0,
                total_users: 0,
                online_users: 0
            };
        }
    }
    /**
     * Salva métricas no banco (para histórico)
     */
    async saveMetrics() {
        try {
            const db = database_1.default.getInstance();
            const [systemMetrics, appMetrics] = await Promise.all([
                this.getSystemMetrics(),
                this.getApplicationMetrics()
            ]);
            // Salvar métricas do sistema
            await db.query(`
        INSERT INTO system_metrics
        (timestamp, cpu_usage, cpu_cores, memory_total, memory_used, memory_free,
         disk_total, disk_used, disk_free, network_connections, process_uptime, process_memory)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
                systemMetrics.timestamp,
                systemMetrics.cpu.usage,
                systemMetrics.cpu.cores,
                systemMetrics.memory.total,
                systemMetrics.memory.used,
                systemMetrics.memory.free,
                systemMetrics.disk.total,
                systemMetrics.disk.used,
                systemMetrics.disk.free,
                systemMetrics.network.connections,
                systemMetrics.process.uptime,
                systemMetrics.process.memory_usage
            ]);
            // Salvar métricas da aplicação
            await db.query(`
        INSERT INTO application_metrics
        (timestamp, requests_total, requests_errors, response_time_avg, db_connections_active,
         db_connections_idle, db_connections_total, db_queries_per_second, cache_hits, cache_misses,
         cache_hit_rate, active_sessions, total_users, online_users)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
                appMetrics.timestamp,
                appMetrics.requests.total,
                appMetrics.requests.errors,
                appMetrics.requests.avg_response_time,
                appMetrics.database.connections.active,
                appMetrics.database.connections.idle,
                appMetrics.database.connections.total,
                appMetrics.database.queries_per_second,
                appMetrics.cache.hits,
                appMetrics.cache.misses,
                appMetrics.cache.hit_rate,
                appMetrics.users.active_sessions,
                appMetrics.users.total_users,
                appMetrics.users.online_users
            ]);
            logger_1.Logger.debug('Métricas salvas com sucesso');
        }
        catch (error) {
            logger_1.Logger.error('Erro ao salvar métricas:', error);
        }
    }
    /**
     * Obtém histórico de métricas
     */
    async getMetricsHistory(hours = 24) {
        try {
            const db = database_1.default.getInstance();
            const cutoffDate = new Date();
            cutoffDate.setHours(cutoffDate.getHours() - hours);
            const [systemMetrics, appMetrics] = await Promise.all([
                db.query('SELECT * FROM system_metrics WHERE timestamp > ? ORDER BY timestamp DESC', [cutoffDate]),
                db.query('SELECT * FROM application_metrics WHERE timestamp > ? ORDER BY timestamp DESC', [cutoffDate])
            ]);
            return {
                system: systemMetrics.map(row => ({
                    timestamp: new Date(row.timestamp),
                    cpu: {
                        usage: row.cpu_usage,
                        cores: row.cpu_cores,
                        model: 'Unknown' // Não armazenamos na tabela
                    },
                    memory: {
                        total: row.memory_total,
                        used: row.memory_used,
                        free: row.memory_free,
                        usage_percent: (row.memory_used / row.memory_total) * 100
                    },
                    disk: {
                        total: row.disk_total,
                        used: row.disk_used,
                        free: row.disk_free,
                        usage_percent: (row.disk_used / row.disk_total) * 100
                    },
                    network: {
                        interfaces: [], // Não armazenamos
                        connections: row.network_connections
                    },
                    process: {
                        pid: 0, // Não armazenamos
                        uptime: row.process_uptime,
                        memory_usage: row.process_memory
                    }
                })),
                application: appMetrics.map(row => ({
                    timestamp: new Date(row.timestamp),
                    requests: {
                        total: row.requests_total,
                        by_endpoint: {}, // Não armazenamos detalhes
                        by_method: {},
                        errors: row.requests_errors,
                        avg_response_time: row.response_time_avg
                    },
                    database: {
                        connections: {
                            active: row.db_connections_active,
                            idle: row.db_connections_idle,
                            total: row.db_connections_total
                        },
                        queries_per_second: row.db_queries_per_second,
                        slow_queries: 0 // Não armazenamos
                    },
                    cache: {
                        hits: row.cache_hits,
                        misses: row.cache_misses,
                        hit_rate: row.cache_hit_rate,
                        keys_count: 0 // Não armazenamos
                    },
                    users: {
                        active_sessions: row.active_sessions,
                        total_users: row.total_users,
                        online_users: row.online_users
                    }
                }))
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter histórico de métricas:', error);
            return { system: [], application: [] };
        }
    }
    /**
     * Verifica health check da aplicação
     */
    async healthCheck() {
        const checks = {};
        try {
            // Verificar banco de dados
            const db = database_1.default.getInstance();
            await db.query('SELECT 1');
            checks.database = { status: 'ok' };
        }
        catch (error) {
            checks.database = { status: 'error', message: 'Database connection failed' };
        }
        // Verificar cache
        try {
            await this.cache.set('health_check', 'ok', 10);
            const cached = await this.cache.get('health_check');
            if (cached === 'ok') {
                checks.cache = { status: 'ok' };
            }
            else {
                checks.cache = { status: 'error', message: 'Cache not working' };
            }
        }
        catch (error) {
            checks.cache = { status: 'error', message: 'Cache error' };
        }
        // Verificar sistema de arquivos
        try {
            const fs = require('fs').promises;
            await fs.access(process.cwd());
            checks.filesystem = { status: 'ok' };
        }
        catch (error) {
            checks.filesystem = { status: 'error', message: 'Filesystem access error' };
        }
        // Verificar memória
        const memUsage = process.memoryUsage();
        const memUsageMB = memUsage.heapUsed / 1024 / 1024;
        if (memUsageMB > 500) { // Mais de 500MB
            checks.memory = { status: 'error', message: `High memory usage: ${Math.round(memUsageMB)}MB` };
        }
        else {
            checks.memory = { status: 'ok' };
        }
        // Determinar status geral
        const hasErrors = Object.values(checks).some(check => check.status === 'error');
        const status = hasErrors ? 'critical' : 'healthy';
        return { status, checks };
    }
    /**
     * Reseta estatísticas (para testes)
     */
    resetStats() {
        this.requestCount = 0;
        this.errorCount = 0;
        this.responseTimes = [];
        this.endpointStats = {};
        this.methodStats = {};
    }
}
exports.MonitoringService = MonitoringService;
//# sourceMappingURL=MonitoringService.js.map