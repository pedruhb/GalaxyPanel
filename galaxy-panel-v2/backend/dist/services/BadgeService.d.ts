export interface Badge {
    id: number;
    code: string;
    name: string;
    description?: string;
    image?: string;
    is_active: boolean;
    created_by: number;
    created_at: Date;
    updated_at: Date;
}
export interface UserBadge {
    id: number;
    user_id: number;
    badge_code: string;
    badge_name: string;
    badge_description?: string;
    badge_image?: string;
    assigned_by: number;
    assigned_at: Date;
    expires_at?: Date;
    is_permanent: boolean;
}
export interface CreateBadgeRequest {
    code: string;
    name: string;
    description?: string;
}
export interface UpdateBadgeRequest {
    code?: string;
    name?: string;
    description?: string;
    is_active?: boolean;
}
export interface AssignBadgeRequest {
    user_id: number;
    badge_code: string;
    expires_at?: Date;
    is_permanent?: boolean;
}
export declare class BadgeService {
    private db;
    private logService;
    private fileService;
    private badgesImagesDir;
    /**
     * Inicializar diretório de imagens de emblemas
     */
    initialize(): Promise<void>;
    /**
     * Listar emblemas
     */
    findAll(activeOnly?: boolean): Promise<Badge[]>;
    /**
     * Buscar emblema por ID
     */
    findById(id: number): Promise<Badge | null>;
    /**
     * Buscar emblema por código
     */
    findByCode(code: string): Promise<Badge | null>;
    /**
     * Criar emblema
     */
    create(request: CreateBadgeRequest, createdBy: number): Promise<Badge>;
    /**
     * Atualizar emblema
     */
    update(id: number, request: UpdateBadgeRequest): Promise<Badge | null>;
    /**
     * Deletar emblema
     */
    delete(id: number): Promise<boolean>;
    /**
     * Contar usuários com um emblema específico
     */
    private countUsersWithBadge;
    /**
     * Upload de imagem para emblema
     */
    uploadBadgeImage(id: number, filePath: string, filename: string): Promise<string>;
    /**
     * Atribuir emblema a usuário
     */
    assignBadgeToUser(request: AssignBadgeRequest, assignedBy: number): Promise<UserBadge>;
    /**
     * Remover emblema de usuário
     */
    removeBadgeFromUser(userId: number, badgeCode: string, removedBy: number): Promise<boolean>;
    /**
     * Listar emblemas de um usuário
     */
    findUserBadges(userId: number, includeExpired?: boolean): Promise<UserBadge[]>;
    /**
     * Buscar emblema específico de usuário
     */
    findUserBadge(userId: number, badgeCode: string): Promise<UserBadge | null>;
    /**
     * Buscar emblema de usuário por ID
     */
    findUserBadgeById(id: number): Promise<UserBadge | null>;
    /**
     * Limpar emblemas expirados
     */
    cleanExpiredBadges(): Promise<number>;
    /**
     * Obter estatísticas dos emblemas
     */
    getBadgeStats(): Promise<{
        total_badges: number;
        active_badges: number;
        total_assignments: number;
        expired_assignments: number;
        most_popular_badge?: string;
    }>;
    /**
     * Importar emblemas do emulador
     */
    importBadgesFromEmulator(serverId: number): Promise<number>;
}
//# sourceMappingURL=BadgeService.d.ts.map