export interface FileItem {
    name: string;
    path: string;
    type: 'file' | 'directory';
    size?: number;
    modified?: Date;
    permissions?: string;
    readable: boolean;
    writable: boolean;
    executable: boolean;
}
export interface FileManagerSession {
    id: string;
    server_id: number;
    user_id: number;
    created_at: Date;
    expires_at: Date;
}
export interface ElfinderResponse {
    api?: string;
    cdn?: string;
    netDrivers?: any[];
    uplMaxSize?: string;
    options?: any;
    files?: any[];
    tree?: any[];
    error?: string[];
    warning?: string[];
    [key: string]: any;
}
export declare class FileManagerService {
    private db;
    private logService;
    private serverService;
    constructor();
    /**
     * Obter informações do servidor para validação
     */
    getServerInfo(serverId: number): Promise<any>;
    /**
     * Processar requisição elFinder (implementação simplificada)
     */
    processElfinderRequest(serverId: number, command: string, params: any): Promise<ElfinderResponse>;
    /**
     * Resolver caminho seguro dentro do hotel
     */
    private resolveSafePath;
    /**
     * Verificar se o caminho é permitido (dentro do hotel)
     */
    private isPathAllowed;
    /**
     * Comando open - abrir diretório
     */
    private handleOpen;
    /**
     * Comando tree - estrutura de diretórios
     */
    private handleTree;
    /**
     * Comando ls - listar arquivos
     */
    private handleList;
    /**
     * Comando get - obter conteúdo de arquivo
     */
    private handleGet;
    /**
     * Comando put - salvar conteúdo em arquivo
     */
    private handlePut;
    /**
     * Comando mkdir - criar diretório
     */
    private handleMkdir;
    /**
     * Comando mkfile - criar arquivo
     */
    private handleMkfile;
    /**
     * Comando remove - remover arquivo/diretório
     */
    private handleRemove;
    /**
     * Métodos auxiliares
     */
    private listDirectoryFiles;
    private getFileInfo;
    private buildDirectoryTree;
    private getMimeType;
    private handleParents;
    private handleUpload;
    private handleRename;
    private handleCopy;
    private handleMove;
    /**
     * Criar sessão de gerenciamento de arquivos
     */
    createSession(serverId: number, userId: number): Promise<FileManagerSession>;
    /**
     * Validar sessão
     */
    validateSession(sessionId: string): Promise<FileManagerSession | null>;
    /**
     * Listar arquivos/diretórios
     */
    listFiles(sessionId: string, currentPath?: string): Promise<FileItem[]>;
    /**
     * Criar diretório
     */
    createDirectory(sessionId: string, dirPath: string, name: string): Promise<boolean>;
    /**
     * Upload de arquivo
     */
    uploadFile(sessionId: string, filePath: string, targetPath: string, fileName: string): Promise<boolean>;
    /**
     * Download de arquivo
     */
    downloadFile(sessionId: string, filePath: string): Promise<string | null>;
    /**
     * Deletar arquivo/diretório
     */
    deleteFile(sessionId: string, filePath: string): Promise<boolean>;
    /**
     * Renomear arquivo/diretório
     */
    renameFile(sessionId: string, oldPath: string, newName: string): Promise<boolean>;
    /**
     * Ler conteúdo de arquivo
     */
    readFile(sessionId: string, filePath: string): Promise<string>;
    /**
     * Salvar conteúdo de arquivo
     */
    saveFile(sessionId: string, filePath: string, content: string): Promise<boolean>;
    /**
     * Limpar sessões expiradas
     */
    cleanExpiredSessions(): Promise<number>;
    /**
     * Gerar ID único para sessão
     */
    private generateSessionId;
    /**
     * Obter estatísticas do gerenciador de arquivos
     */
    getStats(): Promise<{
        active_sessions: number;
        total_sessions_today: number;
        recent_activity: any[];
    }>;
}
//# sourceMappingURL=FileManagerService.d.ts.map