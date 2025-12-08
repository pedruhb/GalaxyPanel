import { CMS, CMSCreateInput, CMSUpdateInput } from '../models/CMS';
export declare class CMSService {
    private db;
    private cache;
    private metrics;
    private circuitBreaker;
    private cacheEnabled;
    private cacheTTL;
    constructor();
    /**
     * Validate CMS input data
     */
    private validateAllowedPlans;
    private validateCMSInput;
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
     * Define uma CMS como padrão (remove padrão das outras)
     */
    setAsDefault(id: number): Promise<boolean>;
    /**
     * Busca CMS padrão
     */
    getDefault(): Promise<CMS | null>;
    /**
     * Busca todas as CMS ativas com cache e validação
     */
    findAll(): Promise<CMS[]>;
    /**
     * Busca CMS por ID
     */
    findById(id: number): Promise<CMS | null>;
    /**
     * Cria uma nova CMS com validação e rollback
     */
    create(data: CMSCreateInput): Promise<CMS>;
    /**
     * Atualiza uma CMS existente
     */
    update(id: number, data: CMSUpdateInput): Promise<CMS | null>;
    /**
     * Remove uma CMS (soft delete)
     */
    delete(id: number): Promise<boolean>;
    /**
     * Processa o conteúdo da configuração com variáveis
     */
    processConfigContent(configContent: string, variables: Record<string, string>): string;
    /**
     * Verifica se o arquivo da CMS existe
     */
    checkCMSFile(cms: CMS): Promise<boolean>;
    /**
     * Busca CMS por tipo e plano mínimo com cache
     */
    findByTypeAndPlan(type: string, minPlanId: number): Promise<CMS[]>;
    /**
     * Get CMS service metrics and health status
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
     * Get CMS service alerts
     */
    getAlerts(): {
        critical: string[];
        warnings: string[];
        info: string[];
    };
    /**
     * Clear CMS cache
     */
    clearCache(): void;
    /**
     * Test CMS service connectivity and functionality
     */
    testConnection(): Promise<{
        success: boolean;
        message: string;
        details?: any;
    }>;
}
//# sourceMappingURL=CMSService.d.ts.map