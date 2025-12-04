import { Request, Response } from 'express';
export declare class PlanController {
    private db;
    private logService;
    /**
     * Listar todos os planos de servidor
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Criar novo plano
     */
    create(req: Request, res: Response): Promise<void>;
    /**
     * Buscar plano por ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar plano
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Excluir plano
     */
    delete(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=PlanController.d.ts.map