import { Request, Response } from 'express';
export declare class CatalogController {
    private catalogService;
    private upload;
    constructor();
    /**
     * Listar páginas do catálogo
     */
    indexPages(req: Request, res: Response): Promise<void>;
    /**
     * Buscar página do catálogo por ID
     */
    showPage(req: Request, res: Response): Promise<void>;
    /**
     * Criar página do catálogo
     */
    createPage(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar página do catálogo
     */
    updatePage(req: Request, res: Response): Promise<void>;
    /**
     * Deletar página do catálogo
     */
    deletePage(req: Request, res: Response): Promise<void>;
    /**
     * Listar itens do catálogo
     */
    indexItems(req: Request, res: Response): Promise<void>;
    /**
     * Buscar item do catálogo por ID
     */
    showItem(req: Request, res: Response): Promise<void>;
    /**
     * Criar item do catálogo
     */
    createItem(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar item do catálogo
     */
    updateItem(req: Request, res: Response): Promise<void>;
    /**
     * Deletar item do catálogo
     */
    deleteItem(req: Request, res: Response): Promise<void>;
    /**
     * Upload de ícone para página
     */
    uploadIcon(req: Request, res: Response): Promise<void>;
    /**
     * Buscar itens por página
     */
    getItemsByPage(req: Request, res: Response): Promise<void>;
    /**
     * Reordenar páginas
     */
    reorderPages(req: Request, res: Response): Promise<void>;
    /**
     * Reordenar itens
     */
    reorderItems(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas do catálogo
     */
    stats(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=CatalogController.d.ts.map