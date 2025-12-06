import { ResellerPlan, ResellerAccount, CreateResellerPlanRequest, UpdateResellerPlanRequest, CreateResellerAccountRequest, UpdateResellerAccountRequest } from '../types';
export declare class ResellerService {
    private db;
    private logService;
    /**
     * Listar planos disponíveis (usando tabela plans de administradores)
     */
    getPlans(activeOnly?: boolean): Promise<ResellerPlan[]>;
    /**
     * Buscar plano por ID
     */
    findById(id: number): Promise<ResellerPlan | null>;
    /**
     * Criar novo plano de revendedor
     */
    createPlan(planData: CreateResellerPlanRequest, createdBy: number): Promise<ResellerPlan>;
    /**
     * Atualizar plano de revendedor
     */
    updatePlan(id: number, updates: UpdateResellerPlanRequest): Promise<ResellerPlan | null>;
    /**
     * Deletar plano de revendedor
     */
    deletePlan(id: number): Promise<boolean>;
    /**
     * Criar conta de revendedor
     */
    createAccount(accountData: CreateResellerAccountRequest): Promise<ResellerAccount>;
    /**
     * Buscar conta por ID
     */
    findAccountById(id: number): Promise<ResellerAccount | null>;
    /**
     * Atualizar conta de revendedor
     */
    updateAccount(id: number, updates: UpdateResellerAccountRequest): Promise<ResellerAccount | null>;
    /**
     * Deletar conta de revendedor
     */
    deleteAccount(id: number): Promise<boolean>;
}
//# sourceMappingURL=ResellerService_clean.d.ts.map