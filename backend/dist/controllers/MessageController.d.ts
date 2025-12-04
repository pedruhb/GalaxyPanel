import { Request, Response } from 'express';
export declare class MessageController {
    private messageService;
    private logService;
    constructor();
    /**
     * Listar mensagens para administradores
     */
    index(req: any, res: Response): Promise<void>;
    /**
     * Criar nova mensagem
     */
    create(req: any, res: Response): Promise<void>;
    /**
     * Atualizar mensagem
     */
    update(req: any, res: Response): Promise<void>;
    /**
     * Excluir mensagem
     */
    delete(req: Request, res: Response): Promise<void>;
    /**
     * Ativar/desativar mensagem
     */
    toggleActive(req: any, res: Response): Promise<void>;
}
//# sourceMappingURL=MessageController.d.ts.map