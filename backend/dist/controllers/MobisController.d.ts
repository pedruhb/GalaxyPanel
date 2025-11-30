import { Request, Response } from 'express';
export declare class MobisController {
    private mobisService;
    constructor();
    /**
     * Listar mobis
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Buscar mobi por ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Criar mobi
     */
    create(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar mobi
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Deletar mobi
     */
    destroy(req: Request, res: Response): Promise<void>;
    /**
     * Buscar mobis similares
     */
    findSimilar(req: Request, res: Response): Promise<void>;
    /**
     * Exportar mobis
     */
    export(req: Request, res: Response): Promise<void>;
    /**
     * Importar mobis
     */
    import(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas dos mobis
     */
    stats(req: Request, res: Response): Promise<void>;
    /**
     * Limpar mobis não utilizados
     */
    cleanUnused(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=MobisController.d.ts.map