import { Request, Response } from 'express';
export declare class CMSController {
    private cmsService;
    constructor();
    private upload;
    /**
     * Lista todas as CMS
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Busca CMS por ID
     */
    show(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    /**
     * Cria uma nova CMS
     */
    store(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    /**
     * Atualiza uma CMS
     */
    update(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    /**
     * Remove uma CMS
     */
    destroy(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    /**
     * Upload de arquivo CMS (middleware)
     */
    uploadFile(): import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
    /**
     * Busca CMS por tipo e plano
     */
    findByTypeAndPlan(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
}
//# sourceMappingURL=CMSController.d.ts.map