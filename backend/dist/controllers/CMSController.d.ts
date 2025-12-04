import { Request, Response } from 'express';
export declare class CMSController {
    private cmsService;
    private logService;
    constructor();
    private upload;
    /**
     * Lista todas as CMS
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Busca CMS por ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Cria uma nova CMS
     */
    store(req: Request, res: Response): Promise<void>;
    /**
     * Atualiza uma CMS
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Remove uma CMS
     */
    destroy(req: Request, res: Response): Promise<void>;
    /**
     * Define uma CMS como padrão
     */
    setDefault(req: Request, res: Response): Promise<void>;
    /**
     * Download de arquivo CMS
     */
    download(req: Request, res: Response): Promise<void>;
    /**
     * Upload de arquivo CMS (middleware)
     */
    uploadFile(): import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
    /**
     * Busca CMS por tipo e plano
     */
    findByTypeAndPlan(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=CMSController.d.ts.map