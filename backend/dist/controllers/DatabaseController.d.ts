import { Request, Response } from 'express';
export declare class DatabaseController {
    private databaseService;
    private upload;
    constructor();
    /**
     * Listar releases de banco de dados
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Buscar release por ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Obter último release ativo
     */
    getLatestActive(req: Request, res: Response): Promise<void>;
    /**
     * Criar release de banco
     */
    create(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar release
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Deletar release
     */
    destroy(req: Request, res: Response): Promise<void>;
    /**
     * Download do arquivo SQL
     */
    download(req: Request, res: Response): Promise<void>;
    /**
     * Executar SQL ativo em servidor (para criação/reinstalação de hotéis)
     */
    executeActiveOnServer(req: Request, res: Response): Promise<void>;
    /**
     * Executar SQL em servidor
     */
    executeOnServer(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas dos releases
     */
    stats(req: Request, res: Response): Promise<void>;
    /**
     * Middleware de upload
     */
    uploadFile(): import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
}
//# sourceMappingURL=DatabaseController.d.ts.map