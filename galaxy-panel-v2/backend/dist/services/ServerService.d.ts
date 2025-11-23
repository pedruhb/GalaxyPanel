import { Server, CreateServerRequest, UpdateServerRequest } from '@/types';
export declare class ServerService {
    private db;
    private hestiaCP;
    private emulator;
    private cms;
    private tools;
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
    private installCMS;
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
}
//# sourceMappingURL=ServerService.d.ts.map