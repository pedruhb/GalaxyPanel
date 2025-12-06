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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SystemMonitorService = void 0;
const si = __importStar(require("systeminformation"));
const os = __importStar(require("os"));
const logger_1 = require("../utils/logger");
class SystemMonitorService {
    constructor() {
        this.lastNetworkStats = null;
    }
    /**
     * Obtém todas as métricas do sistema
     */
    async getSystemMetrics() {
        try {
            const [cpuData, memData, osData, diskData, networkData] = await Promise.all([
                si.cpu(),
                si.mem(),
                si.osInfo(),
                si.fsSize(),
                si.networkStats()
            ]);
            // Calcular uso da CPU
            const cpuUsage = await si.currentLoad();
            const currentCpuUsage = Math.round(cpuUsage.currentLoad);
            // Calcular uso da memória
            const totalMemory = Math.round(memData.total / (1024 * 1024 * 1024)); // GB
            const usedMemory = Math.round(memData.used / (1024 * 1024 * 1024)); // GB
            const memoryUsage = Math.round((memData.used / memData.total) * 100);
            // Calcular uptime
            const uptimeSeconds = os.uptime();
            const uptimeFormatted = this.formatUptime(uptimeSeconds);
            // Calcular uso do disco
            const mainDisk = diskData.find(disk => disk.mount === '/' || disk.mount === 'C:');
            const diskTotal = mainDisk ? Math.round(mainDisk.size / (1024 * 1024 * 1024)) : 0;
            const diskUsed = mainDisk ? Math.round(mainDisk.used / (1024 * 1024 * 1024)) : 0;
            const diskUsage = mainDisk ? Math.round(mainDisk.use) : 0;
            // Calcular estatísticas de rede
            const networkStats = this.calculateNetworkStats(networkData);
            return {
                cpu: {
                    usage: currentCpuUsage,
                    cores: cpuData.cores,
                    model: cpuData.brand,
                    speed: Math.round(cpuData.speed)
                },
                memory: {
                    total: totalMemory,
                    used: usedMemory,
                    usage: memoryUsage
                },
                uptime: {
                    seconds: uptimeSeconds,
                    formatted: uptimeFormatted
                },
                disk: {
                    total: diskTotal,
                    used: diskUsed,
                    usage: diskUsage
                },
                network: networkStats
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter métricas do sistema:', error);
            return this.getFallbackMetrics();
        }
    }
    /**
     * Obtém métricas básicas para fallback
     */
    getFallbackMetrics() {
        return {
            cpu: {
                usage: 0,
                cores: 4,
                model: 'Unknown',
                speed: 0
            },
            memory: {
                total: 16,
                used: 8,
                usage: 50
            },
            uptime: {
                seconds: 86400,
                formatted: '1d 0h 0m'
            },
            disk: {
                total: 100,
                used: 50,
                usage: 50
            },
            network: {
                rx_bytes: 0,
                tx_bytes: 0,
                rx_sec: 0,
                tx_sec: 0
            }
        };
    }
    /**
     * Formata o uptime em dias, horas e minutos
     */
    formatUptime(seconds) {
        // Validar entrada
        if (!seconds || isNaN(seconds) || seconds < 0) {
            return 'N/A';
        }
        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        if (days > 0) {
            return `${days}d ${hours}h ${minutes}m`;
        }
        else if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }
        else {
            return `${minutes}m`;
        }
    }
    /**
     * Calcula estatísticas de rede
     */
    calculateNetworkStats(networkData) {
        try {
            // Somar dados de todas as interfaces
            const totalRx = networkData.reduce((sum, iface) => sum + iface.rx_bytes, 0);
            const totalTx = networkData.reduce((sum, iface) => sum + iface.tx_bytes, 0);
            let rxPerSecond = 0;
            let txPerSecond = 0;
            if (this.lastNetworkStats) {
                const timeDiff = (Date.now() - this.lastNetworkStats.timestamp) / 1000;
                if (timeDiff > 0) {
                    rxPerSecond = Math.round((totalRx - this.lastNetworkStats.rx_bytes) / timeDiff);
                    txPerSecond = Math.round((totalTx - this.lastNetworkStats.tx_bytes) / timeDiff);
                }
            }
            // Atualizar estatísticas anteriores
            this.lastNetworkStats = {
                rx_bytes: totalRx,
                tx_bytes: totalTx,
                timestamp: Date.now()
            };
            return {
                rx_bytes: totalRx,
                tx_bytes: totalTx,
                rx_sec: rxPerSecond,
                tx_sec: txPerSecond
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao calcular estatísticas de rede:', error);
            return {
                rx_bytes: 0,
                tx_bytes: 0,
                rx_sec: 0,
                tx_sec: 0
            };
        }
    }
    /**
     * Obtém informações detalhadas do sistema
     */
    async getSystemInfo() {
        try {
            const [cpu, mem, os, disk, network] = await Promise.all([
                si.cpu(),
                si.mem(),
                si.osInfo(),
                si.fsSize(),
                si.networkInterfaces()
            ]);
            return {
                cpu,
                memory: mem,
                os,
                disk,
                network
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter informações do sistema:', error);
            return null;
        }
    }
}
exports.SystemMonitorService = SystemMonitorService;
//# sourceMappingURL=SystemMonitorService.js.map