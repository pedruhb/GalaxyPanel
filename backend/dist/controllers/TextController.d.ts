import { Request, Response } from 'express';
export declare class TextController {
    private textService;
    private writeLimiter;
    private readLimiter;
    constructor();
    /**
     * Listar textos do emulador
     */
    index(req: Request, res: Response): Promise<void>;
    /**
     * Buscar texto por chave
     */
    show(req: Request, res: Response): Promise<void>;
    /**
     * Atualizar texto
     */
    update(req: Request, res: Response): Promise<void>;
    /**
     * Exportar textos
     */
    export(req: Request, res: Response): Promise<void>;
    /**
     * Importar textos
     */
    import(req: Request, res: Response): Promise<void>;
    /**
     * Resetar textos para padrão
     */
    reset(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas dos textos
     */
    stats(req: Request, res: Response): Promise<void>;
    /**
     * Buscar textos por categoria/prefixo
     */
    getByCategory(req: Request, res: Response): Promise<void>;
    /**
     * Validação de texto
     */
    validate(req: Request, res: Response): Promise<void>;
    /**
     * Verificar integridade dos dados
     */
    checkIntegrity(req: Request, res: Response): Promise<void>;
    /**
     * Limpar dados corrompidos
     */
    cleanCorrupted(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=TextController.d.ts.map