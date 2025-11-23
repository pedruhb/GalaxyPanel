import { Request, Response } from 'express';
export declare class EmulatorController {
    private emulatorService;
    constructor();
    /**
     * Lista todas as instâncias de emulador
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Busca instância por servidor ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Cria uma nova instância de emulador
     */
    store(req: Request, res: Response): Promise<void>;
    /**
     * Inicia o emulador
     */
    start(req: Request, res: Response): Promise<void>;
    /**
     * Para o emulador
     */
    stop(req: Request, res: Response): Promise<void>;
    /**
     * Reinicia o emulador
     */
    restart(req: Request, res: Response): Promise<void>;
    /**
     * Obtém status do emulador
     */
    status(req: Request, res: Response): Promise<void>;
    /**
     * Obtém logs do emulador
     */
    logs(req: Request, res: Response): Promise<void>;
    /**
     * Envia comando para o emulador
     */
    command(req: Request, res: Response): Promise<void>;
    /**
     * Lista plugins do emulador
     */
    plugins(req: Request, res: Response): Promise<void>;
    /**
     * Remove instância de emulador
     */
    destroy(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=EmulatorController.d.ts.map