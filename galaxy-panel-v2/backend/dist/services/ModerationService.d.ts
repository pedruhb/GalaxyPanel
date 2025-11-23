export interface Ban {
    id: number;
    user_id?: number;
    username: string;
    ip_address?: string;
    machine_id?: string;
    reason: string;
    moderator_id: number;
    moderator_name: string;
    ban_type: 'user' | 'ip' | 'machine';
    duration?: number;
    is_active: boolean;
    expires_at?: Date;
    created_at: Date;
    updated_at: Date;
}
export interface Mute {
    id: number;
    user_id: number;
    username: string;
    reason: string;
    moderator_id: number;
    moderator_name: string;
    duration?: number;
    is_active: boolean;
    expires_at?: Date;
    created_at: Date;
    updated_at: Date;
}
export interface Kick {
    id: number;
    user_id: number;
    username: string;
    reason: string;
    moderator_id: number;
    moderator_name: string;
    created_at: Date;
}
export interface CreateBanRequest {
    user_id?: number;
    username: string;
    ip_address?: string;
    machine_id?: string;
    reason: string;
    ban_type: 'user' | 'ip' | 'machine';
    duration?: number;
}
export interface CreateMuteRequest {
    user_id: number;
    username: string;
    reason: string;
    duration?: number;
}
export interface CreateKickRequest {
    user_id: number;
    username: string;
    reason: string;
}
export interface ModerationStats {
    total_bans: number;
    active_bans: number;
    permanent_bans: number;
    total_mutes: number;
    active_mutes: number;
    permanent_mutes: number;
    total_kicks: number;
    bans_by_type: Record<string, number>;
    bans_by_moderator: Record<string, number>;
}
export declare class ModerationService {
    private db;
    private logService;
    /**
     * Listar bans
     */
    getBans(activeOnly?: boolean, page?: number, limit?: number): Promise<{
        bans: Ban[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Criar ban
     */
    createBan(request: CreateBanRequest, moderatorId: number, moderatorName: string): Promise<Ban>;
    /**
     * Revogar ban
     */
    revokeBan(banId: number, revokedBy: number): Promise<boolean>;
    /**
     * Verificar se usuário/IP/machine está banido
     */
    checkBan(username?: string, ipAddress?: string, machineId?: string): Promise<Ban | null>;
    /**
     * Buscar ban por ID
     */
    private getBanById;
    /**
     * Listar mutes
     */
    getMutes(activeOnly?: boolean, page?: number, limit?: number): Promise<{
        mutes: Mute[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Criar mute
     */
    createMute(request: CreateMuteRequest, moderatorId: number, moderatorName: string): Promise<Mute>;
    /**
     * Revogar mute
     */
    revokeMute(muteId: number, revokedBy: number): Promise<boolean>;
    /**
     * Verificar se usuário está mutado
     */
    checkMute(userId: number): Promise<Mute | null>;
    /**
     * Buscar mute por ID
     */
    private getMuteById;
    /**
     * Criar kick
     */
    createKick(request: CreateKickRequest, moderatorId: number, moderatorName: string): Promise<Kick>;
    /**
     * Listar kicks
     */
    getKicks(page?: number, limit?: number): Promise<{
        kicks: Kick[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Buscar kick por ID
     */
    private getKickById;
    /**
     * Obter estatísticas de moderação
     */
    getModerationStats(): Promise<ModerationStats>;
    /**
     * Limpar ações expiradas
     */
    cleanExpiredActions(): Promise<{
        expired_bans: number;
        expired_mutes: number;
    }>;
}
//# sourceMappingURL=ModerationService.d.ts.map