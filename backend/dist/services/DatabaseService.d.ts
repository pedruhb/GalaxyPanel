export interface DatabaseRelease {
    id: number;
    name: string;
    version: string;
    description: string;
    size: number;
    upload_date: Date;
    status: 'active' | 'inactive';
    file_path: string;
    created_by: number;
    created_at: Date;
    updated_at: Date;
}
export interface CreateDatabaseReleaseRequest {
    name: string;
    version: string;
    description: string;
    file: Express.Multer.File;
}
export interface UpdateDatabaseReleaseRequest {
    name?: string;
    version?: string;
    description?: string;
    status?: 'active' | 'inactive';
}
export declare class DatabaseService {
    private db;
    private logService;
    private fileService;
    private cache;
    private metrics;
    private circuitBreaker;
    private cacheEnabled;
    private cacheTTL;
    private databaseReleasesDir;
    constructor();
    /**
     * Validate database input data
     */
    private validateDatabaseInput;
    /**
     * Check circuit breaker state
     */
    private checkCircuitBreaker;
    /**
     * Update circuit breaker state
     */
    private updateCircuitBreaker;
    /**
     * Clean expired cache entries
     */
    private cleanExpiredCache;
    /**
     * Get cached data if valid
     */
    private getCache;
    /**
     * Set cache data
     */
    private setCache;
    /**
     * Update metrics
     */
    private updateMetrics;
    /**
     * Perform comprehensive health check
     */
    private performHealthCheck;
    /**
     * Inicializar diretório de releases de banco de dados
     */
    initialize(): Promise<void>;
    /**
     * Listar releases de banco de dados com cache e validação
     */
    findAll(): Promise<DatabaseRelease[]>;
    /**
     * Buscar release por ID
     */
    findById(id: number): Promise<DatabaseRelease | null>;
    /**
     * Obter o release ativo atual (sempre o mais recente ativo)
     */
    getActiveRelease(): Promise<DatabaseRelease | null>;
    /**
     * Obter o último release ativo (alias para manter compatibilidade)
     */
    getLatestActive(): Promise<DatabaseRelease | null>;
    /**
     * Criar release de banco de dados
     */
    create(request: CreateDatabaseReleaseRequest, createdBy: number): Promise<DatabaseRelease>;
    /**
     * Atualizar release de banco
     */
    update(id: number, request: UpdateDatabaseReleaseRequest): Promise<DatabaseRelease | null>;
    /**
     * Deletar release de banco
     */
    delete(id: number): Promise<boolean>;
    /**
     * Obter conteúdo do arquivo SQL para execução
     */
    getSqlContent(releaseId: number): Promise<string | null>;
    /**
     * Executar SQL ativo em um servidor específico (para criação/reinstalação de hotéis)
     */
    executeActiveSqlOnServer(serverId: number): Promise<boolean>;
    /**
     * Executar SQL em um servidor específico
     */
    executeSqlOnServer(releaseId: number, serverId: number): Promise<boolean>;
    /**
     * Obter estatísticas dos releases
     */
    getStats(): Promise<{
        total_releases: number;
        active_releases: number;
        latest_release?: DatabaseRelease;
    }>;
    /**
     * Get database service metrics and health status
     */
    getMetrics(): {
        totalRequests: number;
        successfulRequests: number;
        failedRequests: number;
        successRate: number;
        errorRate: number;
        averageResponseTime: number;
        circuitBreaker: {
            state: string;
            failures: number;
            failureThreshold: number;
            recoveryTimeout: number;
            timeSinceLastFailure: number;
        };
        cache: {
            size: number;
            enabled: boolean;
        };
        health: {
            status: boolean;
            lastCheck: Date | null;
        };
    };
    /**
     * Get database service alerts
     */
    getAlerts(): {
        critical: string[];
        warnings: string[];
        info: string[];
    };
    /**
     * Clear database cache
     */
    clearCache(): void;
    /**
     * Test database service connectivity and functionality
     */
    testConnection(): Promise<{
        success: boolean;
        message: string;
        details?: any;
    }>;
}
//# sourceMappingURL=DatabaseService.d.ts.map