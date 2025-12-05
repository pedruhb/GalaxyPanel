export interface SystemMetrics {
    timestamp: Date;
    cpu: {
        usage: number;
        cores: number;
        model: string;
    };
    memory: {
        total: number;
        used: number;
        free: number;
        usage_percent: number;
    };
    disk: {
        total: number;
        used: number;
        free: number;
        usage_percent: number;
    };
    network: {
        interfaces: string[];
        connections: number;
    };
    process: {
        pid: number;
        uptime: number;
        memory_usage: number;
    };
}
export interface ApplicationMetrics {
    timestamp: Date;
    requests: {
        total: number;
        by_endpoint: Record<string, number>;
        by_method: Record<string, number>;
        errors: number;
        avg_response_time: number;
    };
    database: {
        connections: {
            active: number;
            idle: number;
            total: number;
        };
        queries_per_second: number;
        slow_queries: number;
    };
    cache: {
        hits: number;
        misses: number;
        hit_rate: number;
        keys_count: number;
    };
    users: {
        active_sessions: number;
        total_users: number;
        online_users: number;
    };
}
export declare class MonitoringService {
    private cache;
    private startTime;
    private requestCount;
    private errorCount;
    private responseTimes;
    private endpointStats;
    private methodStats;
    /**
     * Registra uma requisição
     */
    recordRequest(method: string, endpoint: string, responseTime: number, isError?: boolean): void;
    /**
     * Obtém métricas do sistema
     */
    getSystemMetrics(): Promise<SystemMetrics>;
    /**
     * Obtém métricas da aplicação
     */
    getApplicationMetrics(): Promise<ApplicationMetrics>;
    /**
     * Obtém estatísticas do banco de dados
     */
    private getDatabaseStats;
    /**
     * Obtém número de conexões ativas (estimativa baseada em sessões ativas)
     */
    private getActiveConnections;
    /**
     * Obtém estatísticas de usuários
     */
    private getUserStats;
    /**
     * Salva métricas no banco (para histórico)
     */
    saveMetrics(): Promise<void>;
    /**
     * Obtém histórico de métricas
     */
    getMetricsHistory(hours?: number): Promise<{
        system: SystemMetrics[];
        application: ApplicationMetrics[];
    }>;
    /**
     * Verifica health check da aplicação
     */
    healthCheck(): Promise<{
        status: 'healthy' | 'warning' | 'critical';
        checks: Record<string, {
            status: 'ok' | 'error';
            message?: string;
        }>;
    }>;
    /**
     * Reseta estatísticas (para testes)
     */
    resetStats(): void;
}
//# sourceMappingURL=MonitoringService.d.ts.map