import { Request, Response } from 'express';
import { AuthRequest } from '../types';
export declare class ServerController {
    private serverService;
    private resellerService;
    private userService;
    private auditService;
    private logService;
    private hestiaCPService;
    constructor();
    /**
     * Lista todos os servidores
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Busca servidor por ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Cria um novo servidor
     */
    store(req: Request, res: Response): Promise<void>;
    /**
     * Troca o domínio de um servidor
     */
    changeDomain(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Atualiza servidor
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Remove servidor
     */
    destroy(req: Request, res: Response): Promise<void>;
    /**
     * Suspende servidor
     */
    suspend(req: Request, res: Response): Promise<void>;
    /**
     * Reativa servidor
     */
    unsuspend(req: Request, res: Response): Promise<void>;
    /**
     * Reinicia servidor
     */
    restart(req: Request, res: Response): Promise<void>;
    /**
     * Obtém estatísticas dos servidores
     */
    statistics(req: Request, res: Response): Promise<void>;
    /**
     * Lista servidores por plano
     */
    byPlan(req: Request, res: Response): Promise<void>;
    /**
     * Lista servidores ativos/inativos
     */
    byStatus(req: Request, res: Response): Promise<void>;
    /**
     * Iniciar personificação (login como usuário do servidor)
     */
    impersonateUser(req: AuthRequest, res: Response): Promise<void>;
    private generateRandomPassword;
    /**
     * Criar servidor
     */
    create(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Atualizar status do servidor
     */
    updateStatus(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Verificar limites do revendedor
     */
    checkLimits(req: AuthRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=ServerController.d.ts.map