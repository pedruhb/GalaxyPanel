import { Request, Response } from 'express';
export declare class FilterController {
    private filterService;
    constructor();
    /**
     * Listar filtros de palavras
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Buscar filtro por ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Criar filtro de palavra
     */
    create(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar filtro de palavra
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Deletar filtro de palavra
     */
    destroy(req: Request, res: Response): Promise<void>;
    /**
     * Verificar texto contra filtros
     */
    checkText(req: Request, res: Response): Promise<void>;
    /**
     * Exportar filtros
     */
    export(req: Request, res: Response): Promise<void>;
    /**
     * Importar filtros
     */
    import(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas dos filtros
     */
    stats(req: Request, res: Response): Promise<void>;
    /**
     * Limpar filtros antigos
     */
    cleanOld(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=FilterController.d.ts.map