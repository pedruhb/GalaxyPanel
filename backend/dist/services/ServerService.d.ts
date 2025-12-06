import { Server, CreateServerRequest, UpdateServerRequest } from '../types';
export declare class ServerService {
    private db;
    private hestiaCP;
    private emulator;
    private cms;
    private tools;
    private resellerService;
    private logService;
    private cache;
    private metrics;
    private circuitBreaker;
    private cacheEnabled;
    private cacheTTL;
    constructor();
    private validateServerInput;
    private checkCircuitBreaker;
    private updateCircuitBreaker;
    private cleanExpiredCache;
    private getCache;
    private setCache;
    private updateMetrics;
    private performHealthCheck;
    /**
     * Busca todos os servidores
     */
    findAll(): Promise<Server[]>;
    /**
     * Busca servidor por ID
     */
    findById(id: number): Promise<Server | null>;
    /**
     * Busca servidor por email do cliente (para API do usuário)
     */
    findByClientEmailFromUser(userId: number): Promise<Server | null>;
    /**
     * Busca servidor por usuário
     */
    findByUsername(username: string): Promise<Server | null>;
    /**
     * Cria um novo servidor (fluxo completo)
     */
    create(data: CreateServerRequest, cmsId?: number): Promise<Server>;
    /**
     * Atualiza servidor
     */
    update(id: number, data: UpdateServerRequest): Promise<Server | null>;
    /**
     * Troca o domínio de um servidor
     */
    changeDomain(id: number, newDomain: string, userId: number): Promise<Server | null>;
    /**
     * Remove servidor
     */
    delete(id: number): Promise<boolean>;
    /**
     * Suspende servidor
     */
    suspend(id: number): Promise<boolean>;
    /**
     * Reativa servidor
     */
    unsuspend(id: number): Promise<boolean>;
    /**
     * Instala CMS no servidor
     */
    installCMS(serverId: number, cmsId: number): Promise<void>;
    /**
     * Prepara emulador para o servidor
     */
    private prepareEmulator;
    /**
     * Reinicia servidor completo (CMS + Emulador)
     */
    restart(id: number): Promise<boolean>;
    /**
     * Obtém estatísticas dos servidores
     */
    getStatistics(): Promise<{
        total: number;
        active: number;
        suspended: number;
        byPlan: Record<number, number>;
    }>;
    /**
     * Lista servidores por plano
     */
    findByPlan(planId: number): Promise<Server[]>;
    /**
     * Busca servidores por status
     */
    findByStatus(suspended: boolean): Promise<Server[]>;
    /**
     * Busca servidores ativos (não suspensos)
     */
    getActiveServers(): Promise<Server[]>;
    /**
     * Busca servidores suspensos
     */
    getSuspendedServers(): Promise<Server[]>;
    /**
     * Busca emblemas de um servidor específico
     */
    getServerBadges(serverId: number): Promise<any[]>;
    /**
     * Listar todos os servidores com paginação
     */
    getAllServers(page?: number, limit?: number, status?: string, owner?: string): Promise<{
        servers: Server[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Listar servidores de um revendedor
     */
    getServersByReseller(resellerId: number, page?: number, limit?: number, status?: string): Promise<{
        servers: Server[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Listar servidores por proprietário (admin ou revendedor)
     */
    getServersByOwner(ownerId: number, ownerType: 'admin' | 'reseller', page?: number, limit?: number): Promise<{
        servers: Server[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Suspender servidor (alias para manter compatibilidade)
     */
    suspendServer(serverId: number, userId: number): Promise<any>;
    /**
     * Atualizar servidor
     */
    updateServer(serverId: number, updates: Partial<UpdateServerRequest>): Promise<Server | null>;
    /**
     * Ativar servidor (alias para manter compatibilidade)
     */
    activateServer(serverId: number, userId: number): Promise<any>;
    /**
     * Remover servidor (alias para manter compatibilidade)
     */
    deleteServer(serverId: number, userId: number): Promise<boolean>;
    /**
     * Obter estatísticas dos servidores (alias para getStatistics)
     */
    getServerStats(): Promise<any>;
    /**
     * Get server service metrics and health status
     */
    getMetrics(): any;
    /**
     * Get server service alerts
     */
    getAlerts(): any;
    /**
     * Clear server cache
     */
    clearCache(): void;
    /**
     * Test server service connectivity
     */
    testConnection(): Promise<any>;
    /**
     * Reinicializa o banco de dados do usuário
     * Método otimizado que usa comandos MySQL diretos para performance
     */
    reinstallUserDatabase(username: string, sqlFile?: string): Promise<void>;
    /**
     * Remove todas as tabelas do banco de dados
     */
    private dropAllTablesInDatabase;
    /**
     * Importa arquivo SQL usando comando mysql diretamente
     */
    private importSqlFile;
    /**
     * Método alternativo de importação SQL (mais lento, mas funciona)
     */
    private importSqlFileAlternative;
    /**
     * Divide conteúdo SQL em statements individuais de forma inteligente
     */
    private splitSqlStatements;
    /**
     * Buscar servidores recentes (método público para HotelDashboardService)
     */
    getRecentServers(limit?: number): Promise<any[]>;
}
//# sourceMappingURL=ServerService.d.ts.map