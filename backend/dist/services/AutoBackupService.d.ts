export interface BackupConfig {
    enabled: boolean;
    schedule: {
        daily: boolean;
        weekly: boolean;
        monthly: boolean;
        custom_cron?: string;
    };
    retention: {
        daily: number;
        weekly: number;
        monthly: number;
    };
    destinations: {
        local: boolean;
        remote?: {
            host: string;
            port: number;
            username: string;
            password: string;
            path: string;
        };
    };
    compression: boolean;
    encryption?: {
        enabled: boolean;
        key?: string;
    };
}
export interface BackupResult {
    id: string;
    type: 'manual' | 'scheduled' | 'emergency';
    status: 'success' | 'failed' | 'in_progress';
    start_time: Date;
    end_time?: Date;
    duration_ms?: number;
    size_bytes?: number;
    file_path?: string;
    error_message?: string;
    tables_backed_up: string[];
    records_count: number;
}
export declare class AutoBackupService {
    private db;
    private logService;
    private backupConfig;
    private activeBackups;
    private backupQueue;
    constructor();
    /**
     * Carrega configuração de backup
     */
    private loadBackupConfig;
    /**
     * Inicializa o sistema de backup
     */
    private initializeBackupSystem;
    /**
     * Garante que o diretório de backups existe
     */
    private ensureBackupDirectory;
    /**
     * Agenda backups automáticos
     */
    private scheduleBackups;
    /**
     * Executa backup completo do banco
     */
    createFullBackup(type?: 'manual' | 'scheduled' | 'emergency'): Promise<BackupResult>;
    /**
     * Faz backup de uma tabela específica
     */
    private backupTable;
    /**
     * Cria arquivo de backup consolidado
     */
    private createBackupFile;
    /**
     * Comprime arquivo de backup
     */
    private compressBackup;
    /**
     * Encripta arquivo de backup
     */
    private encryptBackup;
    /**
     * Upload para destino remoto
     */
    private uploadToRemote;
    /**
     * Obtém lista de todas as tabelas
     */
    private getAllTables;
    /**
     * Salva resultado do backup no banco
     */
    private saveBackupResult;
    /**
     * Limpa backups antigos baseado na retenção
     */
    cleanupOldBackups(): Promise<void>;
    /**
     * Deleta backups antigos de um tipo específico
     */
    private deleteOldBackups;
    /**
     * Lista histórico de backups
     */
    getBackupHistory(limit?: number): Promise<BackupResult[]>;
    /**
     * Restaura backup
     */
    restoreBackup(backupId: string): Promise<boolean>;
    /**
     * Restaura dados de uma tabela
     */
    private restoreTable;
    /**
     * Verifica se arquivo existe
     */
    private fileExists;
    /**
     * Gera ID único para backup
     */
    private generateBackupId;
    /**
     * Formata bytes para leitura humana
     */
    private formatBytes;
    /**
     * Obtém estatísticas de backup
     */
    getBackupStats(): Promise<{
        total_backups: number;
        successful_backups: number;
        failed_backups: number;
        total_size: number;
        last_backup?: Date;
        backups_by_type: Record<string, number>;
    }>;
}
//# sourceMappingURL=AutoBackupService.d.ts.map