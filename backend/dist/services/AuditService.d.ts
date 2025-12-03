export interface AuditEntry {
    id: number;
    user_id?: number;
    user_type: 'admin' | 'reseller' | 'user';
    user_name?: string;
    action: string;
    resource_type: string;
    resource_id?: string;
    resource_name?: string;
    description: string;
    old_values?: Record<string, any>;
    new_values?: Record<string, any>;
    ip_address?: string;
    user_agent?: string;
    session_id?: string;
    reseller_id?: number;
    reseller_name?: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    status: 'success' | 'failed' | 'warning';
    metadata?: Record<string, any>;
    created_at: string;
    updated_at: string;
}
export interface AuditQuery {
    user_id?: number;
    user_type?: 'admin' | 'reseller' | 'user';
    reseller_id?: number;
    action?: string;
    resource_type?: string;
    resource_id?: string;
    severity?: 'low' | 'medium' | 'high' | 'critical';
    status?: 'success' | 'failed' | 'warning';
    date_from?: string;
    date_to?: string;
    ip_address?: string;
    search?: string;
    page?: number;
    limit?: number;
    sort_by?: 'created_at' | 'severity' | 'action' | 'user_name';
    sort_order?: 'asc' | 'desc';
}
export interface AuditStats {
    total_entries: number;
    entries_today: number;
    entries_this_week: number;
    entries_this_month: number;
    by_severity: Record<string, number>;
    by_action: Record<string, number>;
    by_user_type: Record<string, number>;
    by_status: Record<string, number>;
    recent_activity: AuditEntry[];
    suspicious_activity: AuditEntry[];
}
export interface ImpersonationSession {
    id: number;
    impersonator_id: number;
    impersonator_type: 'admin' | 'reseller';
    target_user_id: number;
    target_user_type: 'reseller' | 'user';
    session_token: string;
    started_at: string;
    expires_at: string;
    ip_address: string;
    user_agent: string;
    is_active: boolean;
    actions_performed: number;
}
export declare class AuditService {
    private db;
    private logService;
    /**
     * Registrar entrada de auditoria
     */
    logAuditEntry(entry: Omit<AuditEntry, 'id' | 'created_at' | 'updated_at'>): Promise<number>;
    /**
     * Buscar entradas de auditoria com filtros avançados
     */
    getAuditEntries(query?: AuditQuery): Promise<{
        entries: AuditEntry[];
        total: number;
        page: number;
        pages: number;
        stats: Partial<AuditStats>;
    }>;
    /**
     * Obter estatísticas de auditoria
     */
    getAuditStats(filters?: Partial<AuditQuery>): Promise<AuditStats>;
    /**
     * Buscar logs de auditoria recentes (formato simplificado para dashboard)
     */
    getRecentLogs(limit?: number): Promise<any[]>;
    /**
     * Sistema de personificação (login como outro usuário)
     */
    startImpersonation(impersonatorId: number, impersonatorType: 'admin' | 'reseller', targetUserId: number, targetUserType: 'reseller' | 'user', ipAddress: string, userAgent: string): Promise<ImpersonationSession>;
    /**
     * Finalizar personificação
     */
    endImpersonation(sessionToken: string): Promise<boolean>;
    /**
     * Verificar se uma sessão de personificação é válida
     */
    validateImpersonationSession(sessionToken: string): Promise<ImpersonationSession | null>;
    /**
     * Registrar ação durante personificação
     */
    logImpersonationAction(sessionToken: string, action: string, description: string): Promise<void>;
    /**
     * Limpar sessões de personificação expiradas
     */
    cleanupExpiredImpersonationSessions(): Promise<number>;
    /**
     * Métodos auxiliares
     */
    private buildFilterConditions;
    private arrayToObject;
    private generateImpersonationToken;
    private checkUserBelongsToReseller;
    /**
     * Métodos de conveniência para logging comum
     */
    logUserLogin(userId: number, userType: 'admin' | 'reseller' | 'user', ipAddress: string, userAgent: string, success?: boolean): Promise<void>;
    logServerAction(userId: number, userType: 'admin' | 'reseller' | 'user', serverId: number, action: string, description: string, severity?: 'low' | 'medium' | 'high' | 'critical'): Promise<void>;
    logPluginAction(userId: number, userType: 'admin' | 'reseller' | 'user', pluginId: number, pluginName: string, action: string, description: string): Promise<void>;
    logAdminAction(adminId: number, action: string, description: string, resourceId?: string, severity?: 'low' | 'medium' | 'high' | 'critical'): Promise<void>;
}
export declare const auditService: AuditService;
//# sourceMappingURL=AuditService.d.ts.map