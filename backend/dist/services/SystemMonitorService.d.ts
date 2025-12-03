export interface SystemMetrics {
    cpu: {
        usage: number;
        cores: number;
        model: string;
        speed: number;
    };
    memory: {
        total: number;
        used: number;
        usage: number;
    };
    uptime: {
        seconds: number;
        formatted: string;
    };
    disk: {
        total: number;
        used: number;
        usage: number;
    };
    network: {
        rx_bytes: number;
        tx_bytes: number;
        rx_sec: number;
        tx_sec: number;
    };
}
export declare class SystemMonitorService {
    private lastNetworkStats;
    /**
     * Obtém todas as métricas do sistema
     */
    getSystemMetrics(): Promise<SystemMetrics>;
    /**
     * Obtém métricas básicas para fallback
     */
    private getFallbackMetrics;
    /**
     * Formata o uptime em dias, horas e minutos
     */
    private formatUptime;
    /**
     * Calcula estatísticas de rede
     */
    private calculateNetworkStats;
    /**
     * Obtém informações detalhadas do sistema
     */
    getSystemInfo(): Promise<any>;
}
//# sourceMappingURL=SystemMonitorService.d.ts.map