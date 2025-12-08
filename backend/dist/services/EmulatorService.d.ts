import { EmulatorInstance } from '../types';
export declare class EmulatorService {
    private db;
    private linuxService;
    private fileService;
    private emulatorDir;
    private cache;
    private metrics;
    private circuitBreaker;
    private cacheEnabled;
    private cacheTTL;
    constructor();
    /**
     * Validate emulator input data
     */
    private validateEmulatorInput;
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
     * Cria uma nova instância de emulador com validação e circuit breaker
     */
    createInstance(serverId: number, username: string): Promise<EmulatorInstance>;
    /**
     * Copia arquivos base do emulador
     */
    copyEmulatorFiles(instance: EmulatorInstance, basePath: string): Promise<boolean>;
    /**
     * Gera configuração do emulador
     */
    generateConfig(instance: EmulatorInstance): Promise<boolean>;
    /**
     * Inicia o emulador
     */
    startEmulator(instance: EmulatorInstance | number): Promise<boolean>;
    /**
     * Para o emulador
     */
    stopEmulator(instance: EmulatorInstance | number): Promise<boolean>;
    /**
     * Reinicia o emulador
     */
    restartEmulator(instance: EmulatorInstance): Promise<boolean>;
    /**
     * Obtém status do emulador
     */
    getStatus(instance: EmulatorInstance): Promise<string>;
    /**
     * Obtém logs do emulador
     */
    getLogs(instance: EmulatorInstance, lines?: number): Promise<string>;
    /**
     * Envia comando para o emulador
     */
    sendCommand(instance: EmulatorInstance, command: string): Promise<boolean>;
    /**
     * Lista plugins do emulador
     */
    listPlugins(instance: EmulatorInstance): Promise<string[]>;
    /**
     * Remove instância de emulador
     */
    removeInstance(instance: EmulatorInstance): Promise<boolean>;
    /**
     * Busca instância por servidor ID
     */
    findByServerId(serverId: number): Promise<EmulatorInstance | null>;
    /**
     * Lista todas as instâncias
     */
    findAll(): Promise<EmulatorInstance[]>;
    /**
     * Atualiza status da instância
     */
    private updateStatus;
    /**
     * Atualiza data de início
     */
    private updateStartedAt;
    /**
     * Atualiza data de parada
     */
    private updateStoppedAt;
    /**
     * Atualiza porta Nitro no banco do hotel
     */
    private updateNitroPort;
    /**
     * Obtém informações do plano do servidor (RAM, espaço, etc.)
     */
    private getServerPlanInfo;
    /**
     * Reconfigura o emulador após mudança de senha
     */
    reconfigureAfterPasswordChange(serverId: number, newPassword: string): Promise<boolean>;
    /**
     * Constrói arquivo de configuração
     */
    private buildConfigFile;
    /**
     * Get emulator service metrics and health status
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
     * Get emulator service alerts
     */
    getAlerts(): {
        critical: string[];
        warnings: string[];
        info: string[];
    };
    /**
     * Clear emulator cache
     */
    clearCache(): void;
    /**
     * Test emulator service connectivity and functionality
     */
    testConnection(): Promise<{
        success: boolean;
        message: string;
        details?: any;
    }>;
    /**
     * Envia mensagem via socket para o emulador
     */
    sendMessage(message: string, serverId?: number): Promise<string | false>;
    /**
     * Envia mensagem para um hotel específico
     */
    sendMessageToHotel(message: string, hotelId: number): Promise<string | false>;
    /**
     * Comando para parar o emulador
     */
    stopEmulatorViaSocket(hotelId: number): Promise<boolean>;
    /**
     * Comando para reiniciar o emulador
     */
    restartEmulatorViaSocket(hotelId: number): Promise<boolean>;
    /**
     * Comando para obter status do emulador
     */
    getEmulatorStatusViaSocket(hotelId: number): Promise<string | false>;
    /**
     * Verifica se o emulador está respondendo
     */
    checkEmulatorConnection(hotelId: number): Promise<boolean>;
    /**
     * Envia comando personalizado para o emulador
     */
    sendCustomCommand(hotelId: number, command: string): Promise<string | false>;
    /**
     * Comando para alertar usuários no hotel
     */
    sendHotelAlert(hotelId: number, message: string, username?: string): Promise<boolean>;
    /**
     * Comando para dar créditos a um usuário
     */
    giveCredits(hotelId: number, username: string, amount: number): Promise<boolean>;
    /**
     * Comando para dar duckets a um usuário
     */
    giveDuckets(hotelId: number, username: string, amount: number): Promise<boolean>;
    /**
     * Comando para dar diamonds a um usuário
     */
    giveDiamonds(hotelId: number, username: string, amount: number): Promise<boolean>;
    /**
     * Comando para banir usuário
     */
    banUser(hotelId: number, username: string, reason: string, hours: number): Promise<boolean>;
    /**
     * Comando para desbanir usuário
     */
    unbanUser(hotelId: number, username: string): Promise<boolean>;
    /**
     * Comando para kickar usuário
     */
    kickUser(hotelId: number, username: string, reason?: string): Promise<boolean>;
    /**
     * Comando para atualizar motd (mensagem do dia)
     */
    updateMOTD(hotelId: number, message: string): Promise<boolean>;
    /**
     * Comando para executar manutenção no hotel
     */
    setMaintenance(hotelId: number, enabled: boolean): Promise<boolean>;
    /**
     * Comando para atualizar configurações do emulador
     */
    reloadConfig(hotelId: number): Promise<boolean>;
    /**
     * Comando para obter estatísticas do hotel
     */
    getHotelStats(hotelId: number): Promise<any | false>;
    /**
     * Comando para executar housekeeping (limpeza)
     */
    runHousekeeping(hotelId: number): Promise<boolean>;
    /**
     * Inicia emulador por ID do servidor
     */
    startEmulatorByServerId(serverId: number): Promise<boolean>;
    /**
     * Para emulador por ID do servidor
     */
    stopEmulatorByServerId(serverId: number): Promise<boolean>;
}
//# sourceMappingURL=EmulatorService.d.ts.map