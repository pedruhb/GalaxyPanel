import { ResellerPlan, ResellerAccount, CreateResellerPlanRequest, UpdateResellerPlanRequest, CreateResellerAccountRequest, UpdateResellerAccountRequest } from '@/types';
export declare class ResellerService {
    private db;
    private logService;
    /**
     * Listar planos disponíveis (usando tabela plans de administradores)
     */
    getPlans(activeOnly?: boolean): Promise<ResellerPlan[]>;
    /**
     * Buscar plano por ID (da tabela plans)
     */
    getPlanById(id: number): Promise<ResellerPlan | null>;
    /**
     * Buscar plano por nome
     */
    getPlanByName(name: string): Promise<ResellerPlan | null>;
    /**
     * Criar plano de revendedor - DESABILITADO
     * Revendedores não podem criar planos customizados, usam os planos de admin
     */
    createPlan(request: CreateResellerPlanRequest): Promise<ResellerPlan>;
    /**
     * Atualizar plano de revendedor - DESABILITADO
     * Revendedores não podem modificar planos, apenas admins
     */
    updatePlan(id: number, updates: UpdateResellerPlanRequest): Promise<ResellerPlan | null>;
    /**
     * Deletar plano de revendedor - DESABILITADO
     * Revendedores não podem deletar planos, apenas admins
     */
    deletePlan(id: number): Promise<boolean>;
    /**
     * Listar todos os planos de revendedor (admin)
     */
    getAllPlans(): Promise<ResellerPlan[]>;
    /**
     * Criar plano de revendedor (admin)
     */
    createPlanAdmin(request: CreateResellerPlanRequest): Promise<ResellerPlan>;
    /**
     * Atualizar plano de revendedor (admin)
     */
    updatePlanAdmin(id: number, updates: UpdateResellerPlanRequest): Promise<ResellerPlan | null>;
    /**
     * Deletar plano de revendedor (admin)
     */
    deletePlanAdmin(id: number): Promise<boolean>;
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
     * Buscar revendas ativas
     */
    getActiveResellers(): Promise<ResellerAccount[]>;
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
     * Verificar limites do revendedor (usando planos de admin)
     */
    checkLimits(resellerId: number): Promise<{
        can_create_hotel: boolean;
        remaining_hotels: number;
        remaining_disk_space: number;
        remaining_memory: number;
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
     * Suspender conta de revendedor
     */
    suspendAccount(resellerId: number): Promise<boolean>;
    /**
     * Reativar conta de revendedor
     */
    unsuspendAccount(resellerId: number): Promise<boolean>;
    /**
     * Encerrar conta de revendedor
     */
    terminateAccount(resellerId: number): Promise<boolean>;
    /**
     * Alterar plano de revendedor
     */
    changePlan(resellerId: number, newPlanId: number): Promise<boolean>;
    /**
     * Autenticar revendedor
     */
    authenticateReseller(username: string, password: string): Promise<ResellerAccount | null>;
}
//# sourceMappingURL=ResellerService.d.ts.map