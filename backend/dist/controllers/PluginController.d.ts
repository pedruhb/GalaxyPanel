import { Request, Response } from 'express';
export declare class PluginController {
    private pluginService;
    private securityService;
    private uploadMiddleware;
    constructor();
    /**
     * Listar plugins
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Buscar plugin por ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Criar plugin
     */
    create(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar plugin
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Deletar plugin
     */
    destroy(req: Request, res: Response): Promise<void>;
    /**
     * Habilitar plugin
     */
    enable(req: Request, res: Response): Promise<void>;
    /**
     * Desabilitar plugin
     */
    disable(req: Request, res: Response): Promise<void>;
    /**
     * Upload seguro de plugin com validações completas
     */
    upload(req: Request, res: Response): Promise<void>;
    /**
     * Utilitário para formatar bytes
     */
    private formatBytes;
    /**
     * Obter configuração do plugin
     */
    getConfig(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar configuração do plugin
     */
    updateConfig(req: Request, res: Response): Promise<void>;
    /**
     * Listar plugins disponíveis
     */
    listAvailable(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas dos plugins
     */
    stats(req: Request, res: Response): Promise<void>;
    /**
     * Sincronizar plugins com servidor
     */
    sync(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=PluginController.d.ts.map