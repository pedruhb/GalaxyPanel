import { Request, Response } from 'express';
import { AuthRequest } from '../types';
import multer from 'multer';
export declare class UserApiController {
    private apiKeyService;
    private emulatorService;
    private badgeService;
    private serverService;
    constructor();
    /**
     * Listar API keys do usuário
     */
    listApiKeys(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Criar nova API key
     */
    createApiKey(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Atualizar API key
     */
    updateApiKey(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Deletar API key
     */
    deleteApiKey(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Obter estatísticas da API
     */
    getApiStats(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Obter status do emulador
     */
    getEmulatorStatus(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Iniciar emulador
     */
    startEmulator(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Parar emulador
     */
    stopEmulator(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Reiniciar emulador
     */
    restartEmulator(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Listar badges do usuário
     */
    listBadges(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Upload de badge
     */
    uploadBadge(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Deletar badge
     */
    deleteBadge(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Middleware para autenticação via API key
     */
    static authenticateApiKey(req: Request, res: Response, next: Function): Promise<void>;
    /**
     * Middleware para logging da API
     */
    static logApiRequest(req: Request, res: Response, next: Function): Promise<void>;
}
export declare const badgeUpload: multer.Multer;
//# sourceMappingURL=UserApiController.d.ts.map