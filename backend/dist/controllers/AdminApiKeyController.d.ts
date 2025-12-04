import { Request, Response } from 'express';
export declare class AdminApiKeyController {
    private logService;
    /**
     * Lista todas as chaves API do admin
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Cria uma nova chave API para admin
     */
    store(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Regenera a chave API principal do admin
     */
    regenerate(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Gera uma chave API única
     */
    private generateApiKey;
}
//# sourceMappingURL=AdminApiKeyController.d.ts.map