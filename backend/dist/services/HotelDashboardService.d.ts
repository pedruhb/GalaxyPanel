export interface HotelStats {
    total_users: number;
    online_users: number;
    rooms_loaded: number;
    total_credits: number;
    total_pixels: number;
    total_diamonds: number;
    active_rooms: number;
    total_furniture: number;
}
export interface UserActivityData {
    date: string;
    logins: number;
    registrations: number;
    purchases: number;
}
export interface RevenueData {
    date: string;
    credits: number;
    pixels: number;
    diamonds: number;
    total: number;
}
export interface TopUser {
    id: number;
    username: string;
    look: string;
    credits: number;
    pixels: number;
    diamonds: number;
    last_online: Date;
}
export interface RecentMessage {
    id: number;
    user_id: number;
    username: string;
    message: string;
    timestamp: Date;
    room_id?: number;
    room_name?: string;
}
export interface HotelUser {
    id: number;
    username: string;
    real_name: string;
    mail: string | null;
    mail_verified: boolean;
    motto: string;
    look: string;
    gender: 'M' | 'F';
    rank: number;
    credits: number;
    pixels: number;
    points: number;
    online: boolean;
    last_online: Date;
    account_created: Date;
    ip_current: string;
    role?: string;
}
export interface Permission {
    id: number;
    rank_name: string;
}
export interface UpdateHotelUserRequest {
    mail?: string;
    motto?: string;
    rank?: number;
}
export declare class HotelDashboardService {
    private serverService;
    constructor();
    /**
     * Conecta à base de dados do servidor do usuário
     */
    private connectToHotelDB;
    /**
     * Obtém estatísticas gerais do hotel
     */
    getHotelStats(serverId: number): Promise<HotelStats>;
    /**
     * Obtém dados de atividade de usuários (últimos 30 dias)
     */
    getUserActivityData(serverId: number, days?: number): Promise<UserActivityData[]>;
    /**
     * Obtém dados de receita (últimos 30 dias)
     */
    getRevenueData(serverId: number, days?: number): Promise<RevenueData[]>;
    /**
     * Obtém top usuários por créditos
     */
    getTopUsers(serverId: number, limit?: number): Promise<TopUser[]>;
    /**
     * Obtém mensagens recentes do chat
     */
    getRecentMessages(serverId: number, limit?: number): Promise<RecentMessage[]>;
    /**
     * Obtém dados completos do dashboard
     */
    getDashboardData(serverId: number): Promise<{
        stats: HotelStats;
        user_activity: UserActivityData[];
        revenue: RevenueData[];
        top_users: TopUser[];
        recent_messages: RecentMessage[];
        last_updated: Date;
    }>;
    /**
     * Busca usuários do hotel
     */
    getHotelUsers(serverId: number, filters?: {
        online?: boolean;
        username?: string;
        rank?: number;
        limit?: number;
        offset?: number;
    }): Promise<HotelUser[]>;
    /**
     * Busca permissões disponíveis
     */
    getPermissions(serverId: number): Promise<Permission[]>;
    /**
     * Busca um usuário específico
     */
    getHotelUser(serverId: number, userId: number): Promise<HotelUser | null>;
    /**
     * Atualiza um usuário do hotel
     */
    updateHotelUser(serverId: number, userId: number, updates: UpdateHotelUserRequest): Promise<boolean>;
    /**
     * Buscar hotéis criados recentemente (últimos N hotéis)
     */
    getRecentHotels(limit?: number): Promise<any[]>;
    /**
     * Obtém informações do servidor do usuário
     */
    getServerInfo(serverId: number): Promise<{
        disk_usage?: {
            used: number;
            total: number;
            percentage: number;
        };
        last_backup?: Date;
        server_stats?: {
            uptime: number;
            cpu_usage: number;
            memory_usage: number;
        };
    }>;
}
//# sourceMappingURL=HotelDashboardService.d.ts.map