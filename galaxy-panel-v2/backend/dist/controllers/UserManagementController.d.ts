import { Request, Response } from 'express';
export declare class UserManagementController {
    private userService;
    constructor();
    /**
     * Buscar usuário
     */
    findUser(req: Request, res: Response): Promise<void>;
    /**
     * Listar usuários
     */
    listUsers(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar usuário
     */
    updateUser(req: Request, res: Response): Promise<void>;
    /**
     * Obter inventário do usuário
     */
    getUserInventory(req: Request, res: Response): Promise<void>;
    /**
     * Dar item ao usuário
     */
    giveItem(req: Request, res: Response): Promise<void>;
    /**
     * Remover item do usuário
     */
    removeItem(req: Request, res: Response): Promise<void>;
    /**
     * Listar staff
     */
    getStaff(req: Request, res: Response): Promise<void>;
    /**
     * Listar quartos
     */
    getRooms(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar quarto
     */
    updateRoom(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas dos usuários
     */
    getUserStats(req: Request, res: Response): Promise<void>;
    /**
     * Kick usuário do quarto
     */
    kickUserFromRoom(req: Request, res: Response): Promise<void>;
    /**
     * Banir usuário do quarto
     */
    banUserFromRoom(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=UserManagementController.d.ts.map