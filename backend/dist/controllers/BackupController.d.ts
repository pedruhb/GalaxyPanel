import { Request, Response } from 'express';
export declare class BackupController {
    private backupService;
    constructor();
    /**
     * Listar backups
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Buscar backup por ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Criar backup (alias para store)
     */
    store(req: Request, res: Response): Promise<void>;
    /**
     * Criar backup
     */
    create(req: Request, res: Response): Promise<void>;
    /**
     * Restaurar backup
     */
    restore(req: Request, res: Response): Promise<void>;
    /**
     * Deletar backup
     */
    destroy(req: Request, res: Response): Promise<void>;
    /**
     * Download de backup
     * Nota: Os backups estão armazenados no HestiaCP, não localmente.
     * O download deve ser feito via SSH/SCP do diretório /backup/ do HestiaCP.
     */
    download(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas de backups
     */
    stats(req: Request, res: Response): Promise<void>;
    /**
     * Limpar backups antigos
     */
    cleanOld(req: Request, res: Response): Promise<void>;
    /**
     * Listar backups por servidor
     */
    getServerBackups(req: Request, res: Response): Promise<void>;
    /**
     * Verificar status de backup
     */
    checkStatus(req: Request, res: Response): Promise<void>;
    /**
     * Buscar configurações de backup
     */
    getSettings(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar configurações de backup
     */
    updateSettings(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=BackupController.d.ts.map