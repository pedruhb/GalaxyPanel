import { Request, Response } from 'express';
export declare class FileManagerController {
    private fileManagerService;
    private upload;
    constructor();
    /**
     * Processar comandos elFinder (compatível com elFinder client)
     */
    processElfinder(req: Request, res: Response): Promise<void>;
    /**
     * Criar sessão de gerenciador de arquivos (legado)
     */
    createSession(req: Request, res: Response): Promise<void>;
    /**
     * Listar arquivos/diretórios
     */
    listFiles(req: Request, res: Response): Promise<void>;
    /**
     * Criar diretório
     */
    createDirectory(req: Request, res: Response): Promise<void>;
    /**
     * Upload de arquivo
     */
    uploadFile(req: Request, res: Response): Promise<void>;
    /**
     * Download de arquivo
     */
    downloadFile(req: Request, res: Response): Promise<void>;
    /**
     * Deletar arquivo/diretório
     */
    deleteFile(req: Request, res: Response): Promise<void>;
    /**
     * Renomear arquivo/diretório
     */
    renameFile(req: Request, res: Response): Promise<void>;
    /**
     * Ler conteúdo de arquivo
     */
    readFile(req: Request, res: Response): Promise<void>;
    /**
     * Salvar conteúdo de arquivo
     */
    saveFile(req: Request, res: Response): Promise<void>;
    /**
     * Limpar sessões expiradas
     */
    cleanExpiredSessions(req: Request, res: Response): Promise<void>;
    /**
     * Estatísticas do gerenciador de arquivos
     */
    stats(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=FileManagerController.d.ts.map