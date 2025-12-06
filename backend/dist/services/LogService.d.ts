import { LogEntry } from '../types';
export interface CreateLogRequest {
    server_id?: number;
    user_id?: number;
    action: string;
    details?: string;
    ip_address?: string;
    user_agent?: string;
}
export interface LogFilters {
    server_id?: number;
    user_id?: number;
    action?: string;
    ip_address?: string;
    date_from?: Date;
    date_to?: Date;
    limit?: number;
    offset?: number;
}
export interface AdminLogFilters extends LogFilters {
    admin_id?: number;
}
export declare class LogService {
    private db;
    /**
     * Criar um novo log
     */
    create(logData: CreateLogRequest): Promise<number>;
    /**
     * Criar um log de administrador
     */
    createAdminLog(logData: CreateLogRequest & {
        admin_id?: number;
    }): Promise<number>;
    /**
     * Buscar logs com filtros
     */
    findLogs(filters?: LogFilters): Promise<LogEntry[]>;
    /**
     * Buscar logs de admin com filtros
     */
    findAdminLogs(filters?: AdminLogFilters): Promise<any[]>;
    /**
     * Contar logs com filtros
     */
    countLogs(filters?: Omit<LogFilters, 'limit' | 'offset'>): Promise<number>;
    /**
     * Contar logs de admin com filtros
     */
    countAdminLogs(filters?: Omit<AdminLogFilters, 'limit' | 'offset'>): Promise<number>;
    /**
     * Limpar logs antigos
     */
    cleanOldLogs(daysToKeep?: number): Promise<number>;
    /**
     * Obter estatísticas de logs
     */
    getLogStats(): Promise<{
        total_logs: number;
        total_admin_logs: number;
        logs_by_action: Record<string, number>;
        logs_by_server: Record<number, number>;
        recent_activity: any[];
    }>;
    /**
     * Exportar logs para CSV
     */
    exportLogsToCSV(filters?: LogFilters): Promise<string>;
    /**
     * Registrar ação do usuário
     */
    logUserAction(userId: number, action: string, details?: string, serverId?: number, ipAddress?: string): Promise<void>;
    /**
     * Registrar ação do admin
     */
    logAdminAction(adminId: number, action: string, details?: string, serverId?: number, ipAddress?: string): Promise<void>;
    /**
     * Registrar ação do revendedor
     */
    logResellerAction(resellerId: number, action: string, details?: string, serverId?: number, ipAddress?: string): Promise<void>;
    /**
     * Registrar ação do sistema
     */
    logSystemAction(action: string, details?: string, serverId?: number): Promise<void>;
}
//# sourceMappingURL=LogService.d.ts.map