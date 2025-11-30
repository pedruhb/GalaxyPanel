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
export declare class FileManagerService {
    private db;
    private logService;
    private serverService;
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