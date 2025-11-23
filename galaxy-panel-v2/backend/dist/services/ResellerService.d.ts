import { ResellerPlan, ResellerAccount, CreateResellerPlanRequest, UpdateResellerPlanRequest, CreateResellerAccountRequest, UpdateResellerAccountRequest } from '@/types';
export declare class ResellerService {
    private db;
    private logService;
    /**
     * Listar planos de revendedor
     */
    getPlans(activeOnly?: boolean): Promise<ResellerPlan[]>;
    /**
     * Buscar plano por ID
     */
    getPlanById(id: number): Promise<ResellerPlan | null>;
    /**
     * Criar plano de revendedor
     */
    createPlan(request: CreateResellerPlanRequest): Promise<ResellerPlan>;
    /**
     * Atualizar plano de revendedor
     */
    updatePlan(id: number, updates: UpdateResellerPlanRequest): Promise<ResellerPlan | null>;
    /**
     * Deletar plano de revendedor
     */
    deletePlan(id: number): Promise<boolean>;
    /**
     * Listar contas de revendedor
     */
    getAccounts(page?: number, limit?: number): Promise<{
        accounts: ResellerAccount[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Buscar conta de revendedor por ID
     */
    getAccountById(id: number): Promise<ResellerAccount | null>;
    /**
     * Buscar conta de revendedor por username
     */
    getAccountByUsername(username: string): Promise<ResellerAccount | null>;
    /**
     * Criar conta de revendedor
     */
    createAccount(request: CreateResellerAccountRequest, createdBy: number): Promise<ResellerAccount>;
    /**
     * Atualizar conta de revendedor
     */
    updateAccount(id: number, updates: UpdateResellerAccountRequest): Promise<ResellerAccount | null>;
    /**
     * Deletar conta de revendedor
     */
    deleteAccount(id: number): Promise<boolean>;
    /**
     * Verificar limites do revendedor
     */
    checkLimits(resellerId: number): Promise<{
        can_create_hotel: boolean;
        remaining_hotels: number;
        remaining_disk_space: number;
        plan: ResellerPlan;
    }>;
    /**
     * Atualizar uso do revendedor
     */
    updateUsage(resellerId: number, diskSpaceUsed: number): Promise<void>;
    /**
     * Obter estatísticas dos revendedores
     */
    getResellerStats(): Promise<{
        total_plans: number;
        active_plans: number;
        total_resellers: number;
        active_resellers: number;
        total_hotels_created: number;
        total_disk_used: number;
        plans_usage: Record<string, number>;
    }>;
    /**
     * Autenticar revendedor
     */
    authenticateReseller(username: string, password: string): Promise<ResellerAccount | null>;
}
//# sourceMappingURL=ResellerService.d.ts.map