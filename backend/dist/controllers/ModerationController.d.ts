import { Request, Response } from 'express';
export declare class ModerationController {
    private moderationService;
    constructor();
    /**
     * Listar bans
     */
    getBans(req: Request, res: Response): Promise<void>;
    /**
     * Criar ban
     */
    createBan(req: Request, res: Response): Promise<void>;
    /**
     * Revogar ban
     */
    revokeBan(req: Request, res: Response): Promise<void>;
    /**
     * Verificar ban
     */
    checkBan(req: Request, res: Response): Promise<void>;
    /**
     * Listar mutes
     */
    getMutes(req: Request, res: Response): Promise<void>;
    /**
     * Criar mute
     */
    createMute(req: Request, res: Response): Promise<void>;
    /**
     * Revogar mute
     */
    revokeMute(req: Request, res: Response): Promise<void>;
    /**
     * Verificar mute
     */
    checkMute(req: Request, res: Response): Promise<void>;
    /**
     * Criar kick
     */
    createKick(req: Request, res: Response): Promise<void>;
    /**
     * Listar kicks
     */
    getKicks(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas de moderação
     */
    getStats(req: Request, res: Response): Promise<void>;
    /**
     * Limpar ações expiradas
     */
    cleanExpired(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=ModerationController.d.ts.map