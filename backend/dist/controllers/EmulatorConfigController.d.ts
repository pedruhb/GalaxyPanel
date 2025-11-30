import { Request, Response } from 'express';
export declare class EmulatorConfigController {
    private configService;
    constructor();
    /**
     * Listar configurações do emulador
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Buscar configuração por chave
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar configuração
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar múltiplas configurações
     */
    bulkUpdate(req: Request, res: Response): Promise<void>;
    /**
     * Criar nova configuração
     */
    create(req: Request, res: Response): Promise<void>;
    /**
     * Deletar configuração
     */
    destroy(req: Request, res: Response): Promise<void>;
    /**
     * Exportar configurações
     */
    export(req: Request, res: Response): Promise<void>;
    /**
     * Importar configurações
     */
    import(req: Request, res: Response): Promise<void>;
    /**
     * Resetar configurações para padrão
     */
    reset(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas das configurações
     */
    stats(req: Request, res: Response): Promise<void>;
    /**
     * Configurações agrupadas por categoria
     */
    getByCategory(req: Request, res: Response): Promise<void>;
    /**
     * Buscar configurações por categoria
     */
    getCategory(req: Request, res: Response): Promise<void>;
    /**
     * Validação de configuração
     */
    validate(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=EmulatorConfigController.d.ts.map