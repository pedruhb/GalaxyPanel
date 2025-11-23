import { Request, Response } from 'express';
export declare class LogController {
    private logService;
    constructor();
    /**
     * Listar logs
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Listar logs de admin
     */
    adminLogs(req: Request, res: Response): Promise<void>;
    /**
     * Obter estatísticas de logs
     */
    stats(req: Request, res: Response): Promise<void>;
    /**
     * Exportar logs para CSV
     */
    export(req: Request, res: Response): Promise<void>;
    /**
     * Criar log manualmente
     */
    create(req: Request, res: Response): Promise<void>;
    /**
     * Criar log de admin
     */
    createAdminLog(req: Request, res: Response): Promise<void>;
    /**
     * Limpar logs antigos
     */
    cleanOldLogs(req: Request, res: Response): Promise<void>;
    /**
     * Buscar logs por servidor
     */
    getServerLogs(req: Request, res: Response): Promise<void>;
    /**
     * Buscar logs por usuário
     */
    getUserLogs(req: Request, res: Response): Promise<void>;
    /**
     * Buscar logs de conversa
     */
    getConversationLogs(req: Request, res: Response): Promise<void>;
    /**
     * Buscar logs de console
     */
    getConsoleLogs(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=LogController.d.ts.map