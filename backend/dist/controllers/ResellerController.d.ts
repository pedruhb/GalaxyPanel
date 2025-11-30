import { Request, Response } from 'express';
export declare class ResellerController {
    private resellerService;
    constructor();
    /**
     * Listar planos de revendedor
     */
    getPlans(req: Request, res: Response): Promise<void>;
    /**
     * Buscar plano por ID
     */
    getPlan(req: Request, res: Response): Promise<void>;
    /**
     * Criar plano de revendedor - DESABILITADO
     * Revendedores não podem criar planos customizados
     */
    createPlan(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar plano de revendedor - DESABILITADO
     * Revendedores não podem modificar planos
     */
    updatePlan(req: Request, res: Response): Promise<void>;
    /**
     * Deletar plano de revendedor - DESABILITADO
     * Revendedores não podem deletar planos
     */
    deletePlan(req: Request, res: Response): Promise<void>;
    /**
     * Listar contas de revendedor
     */
    getAccounts(req: Request, res: Response): Promise<void>;
    /**
     * Buscar conta por ID
     */
    getAccount(req: Request, res: Response): Promise<void>;
    /**
     * Criar conta de revendedor
     */
    createAccount(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar conta de revendedor
     */
    updateAccount(req: Request, res: Response): Promise<void>;
    /**
     * Deletar conta de revendedor
     */
    deleteAccount(req: Request, res: Response): Promise<void>;
    /**
     * Dashboard do revendedor
     */
    getDashboard(req: Request, res: Response): Promise<void>;
    /**
     * Verificar limites para criação de hotel
     */
    checkLimits(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas dos revendedores
     */
    getStats(req: Request, res: Response): Promise<void>;
    /**
     * Login de revendedor
     */
    login(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=ResellerController.d.ts.map