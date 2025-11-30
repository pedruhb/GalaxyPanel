export interface HotelLogEntry {
    id: number;
    user_id?: number;
    username?: string;
    type: string;
    message: string;
    category?: string;
    timestamp: Date;
    ip?: string;
    data?: any;
}
export interface HotelLogFilters {
    type?: string;
    user_id?: number;
    username?: string;
    category?: string;
    date_from?: Date;
    date_to?: Date;
    limit?: number;
    offset?: number;
}
export declare class HotelLogsService {
    private serverService;
    constructor();
    /**
     * Conecta à base de dados do servidor do usuário
     */
    private connectToHotelDB;
    /**
     * Busca logs do chat/conversas
     */
    getChatLogs(serverId: number, filters?: HotelLogFilters): Promise<HotelLogEntry[]>;
    /**
     * Busca logs de comandos do console
     */
    getConsoleLogs(serverId: number, filters?: HotelLogFilters): Promise<HotelLogEntry[]>;
    /**
     * Busca logs de login/logout
     */
    getLoginLogs(serverId: number, filters?: HotelLogFilters): Promise<HotelLogEntry[]>;
    /**
     * Busca logs de compras/pagamentos
     */
    getPurchaseLogs(serverId: number, filters?: HotelLogFilters): Promise<HotelLogEntry[]>;
    /**
     * Busca logs de staff/admin
     */
    getStaffLogs(serverId: number, filters?: HotelLogFilters): Promise<HotelLogEntry[]>;
    /**
     * Busca todos os logs (combinado)
     */
    getAllLogs(serverId: number, filters?: HotelLogFilters): Promise<HotelLogEntry[]>;
    /**
     * Busca estatísticas dos logs
     */
    getLogStats(serverId: number): Promise<{
        total_logs: number;
        logs_by_type: Record<string, number>;
        logs_by_category: Record<string, number>;
        recent_activity: HotelLogEntry[];
    }>;
}
//# sourceMappingURL=HotelLogsService.d.ts.map