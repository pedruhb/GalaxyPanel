import { Request, Response } from 'express';
export declare class BadgeController {
    private badgeService;
    private upload;
    constructor();
    /**
     * Listar emblemas
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Buscar emblema por ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Criar emblema
     */
    create(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar emblema
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Deletar emblema
     */
    destroy(req: Request, res: Response): Promise<void>;
    /**
     * Upload de imagem para emblema
     */
    uploadImage(req: Request, res: Response): Promise<void>;
    /**
     * Atribuir emblema a usuário
     */
    assignToUser(req: Request, res: Response): Promise<void>;
    /**
     * Remover emblema de usuário
     */
    removeFromUser(req: Request, res: Response): Promise<void>;
    /**
     * Listar emblemas de um usuário
     */
    getUserBadges(req: Request, res: Response): Promise<void>;
    /**
     * Limpar emblemas expirados
     */
    cleanExpired(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas dos emblemas
     */
    stats(req: Request, res: Response): Promise<void>;
    /**
     * Importar emblemas do emulador
     */
    importFromEmulator(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=BadgeController.d.ts.map