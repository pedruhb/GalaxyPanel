import { Response } from 'express';
import { AuthRequest } from '../types';
export declare class AuditController {
    private auditService;
    private userService;
    constructor();
    /**
     * Listar entradas de auditoria
     */
    index(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Obter estatísticas de auditoria
     */
    stats(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Iniciar personificação (login como outro usuário)
     */
    startImpersonation(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Finalizar personificação
     */
    endImpersonation(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Listar sessões ativas de personificação
     */
    getImpersonationSessions(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Obter relatório de auditoria detalhado
     */
    report(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Limpar entradas antigas de auditoria (admin only)
     */
    cleanup(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Exportar dados de auditoria
     */
    export(req: AuthRequest, res: Response): Promise<void>;
}
export declare const auditController: AuditController;
//# sourceMappingURL=AuditController.d.ts.map