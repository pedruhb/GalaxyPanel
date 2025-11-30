import { Request, Response } from 'express';
export declare class UserController {
    private userService;
    constructor();
    /**
     * Lista todos os usuários
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Busca usuário por ID
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Cria um novo usuário
     */
    store(req: Request, res: Response): Promise<void>;
    /**
     * Atualiza usuário
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Remove usuário
     */
    destroy(req: Request, res: Response): Promise<void>;
    /**
     * Altera senha do usuário
     */
    changePassword(req: Request, res: Response): Promise<void>;
    /**
     * Obtém perfil do usuário atual
     */
    profile(req: Request, res: Response): Promise<void>;
    /**
     * Obtém estatísticas dos usuários
     */
    statistics(req: Request, res: Response): Promise<void>;
    /**
     * Obtém permissões do usuário atual
     */
    permissions(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=UserController.d.ts.map