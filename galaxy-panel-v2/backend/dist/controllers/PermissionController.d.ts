import { Request, Response } from 'express';
export declare class PermissionController {
    private permissionService;
    constructor();
    /**
     * Lista todas as permissões disponíveis
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Busca permissões de um plano
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Atualiza permissões de um plano
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Cria permissões padrão para um plano
     */
    create(req: Request, res: Response): Promise<void>;
    /**
     * Copia permissões de um plano para outro
     */
    copy(req: Request, res: Response): Promise<void>;
    /**
     * Reseta permissões de um plano
     */
    reset(req: Request, res: Response): Promise<void>;
    /**
     * Exporta permissões de um plano
     */
    export(req: Request, res: Response): Promise<void>;
    /**
     * Importa permissões para um plano
     */
    import(req: Request, res: Response): Promise<void>;
    /**
     * Conta planos com uma permissão específica
     */
    countByPermission(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=PermissionController.d.ts.map