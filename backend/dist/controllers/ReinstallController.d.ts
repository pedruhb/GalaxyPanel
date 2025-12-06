import { Response } from 'express';
import { AuthRequest } from '../types';
export declare class ReinstallController {
    private serverService;
    private emulatorService;
    private fileService;
    constructor();
    /**
     * Reinicializar CMS do servidor
     */
    reinstallCMS(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Reinicializar banco de dados do servidor
     */
    reinstallDatabase(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Reinicializar emulador do servidor
     */
    reinstallEmulator(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Listar versões disponíveis de CMS
     */
    listAvailableCMS(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Listar versões disponíveis de emulador
     */
    listAvailableEmulators(req: AuthRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=ReinstallController.d.ts.map