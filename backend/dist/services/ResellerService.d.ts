import { ResellerPlan, ResellerAccount, CreateResellerPlanRequest, UpdateResellerPlanRequest, CreateResellerAccountRequest, UpdateResellerAccountRequest } from '../types';
export declare class ResellerService {
    private db;
    private logService;
    private emulatorService;
    private hestiaService;
    /**
     * Listar planos disponíveis (usando tabela plans de administradores)
     */
    getPlans(activeOnly?: boolean): Promise<ResellerPlan[]>;
    /**
     * Buscar plano por ID
     */
    findById(id: number): Promise<ResellerPlan | null>;
    /**
     * Criar novo plano de revendedor (admin)
     */
    createPlanAdmin(planData: CreateResellerPlanRequest): Promise<ResellerPlan>;
    /**
     * Atualizar plano de revendedor (admin)
     */
    updatePlanAdmin(id: number, updates: UpdateResellerPlanRequest): Promise<ResellerPlan | null>;
    /**
     * Deletar plano de revendedor (admin)
     */
    deletePlanAdmin(id: number): Promise<boolean>;
    createPlan(planData: CreateResellerPlanRequest, createdBy?: number): Promise<ResellerPlan>;
    updatePlan(id: number, updates: UpdateResellerPlanRequest): Promise<ResellerPlan | null>;
    deletePlan(id: number): Promise<boolean>;
    getPlanById(id: number): Promise<ResellerPlan | null>;
    getAllPlans(): Promise<ResellerPlan[]>;
    getPlanByName(name: string): Promise<ResellerPlan | null>;
    /**
     * Listar contas de revendedor com paginação
     */
    getAccounts(page?: number, limit?: number): Promise<{
        accounts: ResellerAccount[];
        page: number;
        total: number;
        pages: number;
    }>;
    /**
     * Buscar conta por ID
     */
    getAccountById(id: number): Promise<ResellerAccount | null>;
    /**
     * Buscar conta por username
     */
    getAccountByUsername(username: string): Promise<ResellerAccount | null>;
    /**
     * Criar nova conta de revendedor
     */
    createAccount(accountData: CreateResellerAccountRequest): Promise<ResellerAccount>;
    /**
     * Atualizar conta de revendedor
     */
    updateAccount(id: number, updates: UpdateResellerAccountRequest): Promise<ResellerAccount | null>;
    /**
     * Deletar conta de revendedor
     */
    deleteAccount(id: number): Promise<boolean>;
    /**
     * Verificar limites de uso do revendedor
     */
    checkLimits(accountId: number, resource: string, amount?: number): Promise<{
        can_create_hotel: boolean;
        remaining_hotels: number;
        remaining_disk_space: number;
        remaining_memory: number;
    }>;
    /**
     * Atualizar uso de recursos
     */
    updateUsage(accountId: number, resource: string, amount: number, operation?: string): Promise<void>;
    /**
     * Obter estatísticas do revendedor
     */
    getResellerStats(accountId: number): Promise<any>;
    /**
     * Autenticar revendedor
     */
    authenticateReseller(username: string, password: string): Promise<ResellerAccount | null>;
    /**
     * Listar revendedores ativos
     */
    getActiveResellers(): Promise<ResellerAccount[]>;
    /**
     * Suspender conta de revendedor
     */
    suspendAccount(accountId: number): Promise<boolean>;
    /**
     * Reativar conta de revendedor
     */
    unsuspendAccount(accountId: number): Promise<boolean>;
    /**
     * Terminar conta de revendedor (deletar permanentemente)
     */
    terminateAccount(accountId: number): Promise<boolean>;
    /**
     * Alterar plano do revendedor
     */
    changePlan(accountId: number, planId: number): Promise<boolean>;
}
//# sourceMappingURL=ResellerService.d.ts.map