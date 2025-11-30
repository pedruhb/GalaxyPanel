export interface BackupRequest {
    server_id: number;
    type: 'database' | 'files' | 'full';
    description?: string;
    admin_id?: number;
}
export interface BackupInfo {
    id: number;
    server_id: number;
    type: string;
    filename: string;
    size: number;
    status: 'pending' | 'running' | 'completed' | 'failed';
    description?: string;
    created_by: number;
    created_at: Date;
    completed_at?: Date;
    error_message?: string;
}
export interface RestoreRequest {
    backup_id: number;
    admin_id: number;
    description?: string;
}
export declare class BackupService {
    private db;
    private fileService;
    private hestiaService;
    private serverService;
    private logService;
    private cache;
    private metrics;
    private circuitBreaker;
    private cacheEnabled;
    private cacheTTL;
    private backupDir;
    constructor();
    /**
     * Inicializar diretório de backups
     */
    initialize(): Promise<void>;
    /**
     * Criar backup
     */
    createBackup(request: BackupRequest): Promise<BackupInfo>;
    /**
     * Restaurar backup usando API do HestiaCP
     */
    restoreBackup(request: RestoreRequest): Promise<void>;
    /**
     * Listar backups - obtém da API do HestiaCP e sincroniza com banco local
     */
    findAll(serverId?: number, limit?: number, offset?: number): Promise<BackupInfo[]>;
    /**
     * Buscar backup por ID
     */
    findById(id: number): Promise<BackupInfo | null>;
    /**
     * Atualizar status do backup
     */
    private updateBackupStatus;
    /**
     * Deletar backup
     */
    deleteBackup(id: number): Promise<boolean>;
    /**
     * Limpar backups antigos
     */
    cleanOldBackups(daysToKeep?: number): Promise<number>;
    /**
     * Obter estatísticas de backups
     */
    getBackupStats(): Promise<{
        total_backups: number;
        total_size: number;
        backups_by_status: Record<string, number>;
        backups_by_type: Record<string, number>;
        recent_backups: BackupInfo[];
    }>;
    /**
     * Download de backup - os backups estão no HestiaCP, não localmente
     * Retorna null pois o download deve ser feito diretamente do HestiaCP
     */
    getBackupDownloadPath(id: number): Promise<string | null>;
}
//# sourceMappingURL=BackupService.d.ts.map