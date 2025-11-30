export interface HotelUser {
    id: number;
    username: string;
    figure?: string;
    gender: 'M' | 'F';
    motto: string;
    credits: number;
    diamonds: number;
    duckets: number;
    last_online?: Date;
    online: boolean;
    ip_current?: string;
    ip_registered: string;
    home_room?: number;
    rank: number;
    created_at: Date;
    updated_at: Date;
}
export interface UserInventory {
    id: number;
    user_id: number;
    item_id: number;
    item_name: string;
    type: 'furni' | 'badge' | 'pet' | 'bot';
    amount: number;
    rare: boolean;
    created_at: Date;
}
export interface StaffMember {
    id: number;
    user_id: number;
    username: string;
    rank: number;
    rank_name: string;
    permissions: string[];
    motto?: string;
    last_login?: Date;
    online: boolean;
    created_at: Date;
}
export interface Room {
    id: number;
    owner_id: number;
    owner_name: string;
    name: string;
    description: string;
    model: string;
    users_now: number;
    users_max: number;
    score: number;
    category: number;
    password?: string;
    thumbnail?: string;
    allow_pets: boolean;
    allow_pets_eat: boolean;
    allow_walkthrough: boolean;
    allow_hide_walls: boolean;
    wall_thickness: number;
    floor_thickness: number;
    chat_mode: number;
    chat_weight: number;
    chat_speed: number;
    chat_hearing_distance: number;
    chat_protection: number;
    created_at: Date;
}
export interface UpdateUserRequest {
    motto?: string;
    credits?: number;
    diamonds?: number;
    duckets?: number;
    rank?: number;
    home_room?: number;
}
export interface UpdateRoomRequest {
    name?: string;
    description?: string;
    users_max?: number;
    password?: string;
    allow_pets?: boolean;
    allow_pets_eat?: boolean;
    allow_walkthrough?: boolean;
    allow_hide_walls?: boolean;
    chat_mode?: number;
    chat_speed?: number;
}
export declare class UserManagementService {
    private db;
    private logService;
    /**
     * Buscar usuário por ID ou username
     */
    findUser(identifier: string | number): Promise<HotelUser | null>;
    /**
     * Listar usuários com filtros
     */
    listUsers(filters?: {
        online?: boolean;
        rank_min?: number;
        rank_max?: number;
        credits_min?: number;
        credits_max?: number;
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        users: HotelUser[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Atualizar usuário
     */
    updateUser(userId: number, updates: UpdateUserRequest): Promise<HotelUser | null>;
    /**
     * Obter inventário do usuário
     */
    getUserInventory(userId: number, type?: 'furni' | 'badge' | 'pet' | 'bot', page?: number, limit?: number): Promise<{
        items: UserInventory[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Dar item ao usuário
     */
    giveItemToUser(userId: number, itemId: number, itemName: string, type: 'furni' | 'badge' | 'pet' | 'bot', amount?: number): Promise<boolean>;
    /**
     * Remover item do usuário
     */
    removeItemFromUser(userId: number, itemId: number, type: 'furni' | 'badge' | 'pet' | 'bot', amount?: number): Promise<boolean>;
    /**
     * Listar staff
     */
    getStaff(onlineOnly?: boolean): Promise<StaffMember[]>;
    /**
     * Listar quartos
     */
    getRooms(filters?: {
        owner_id?: number;
        category?: number;
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        rooms: Room[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Atualizar quarto
     */
    updateRoom(roomId: number, updates: UpdateRoomRequest): Promise<Room | null>;
    /**
     * Buscar quarto por ID
     */
    private getRoomById;
    /**
     * Obter estatísticas dos usuários
     */
    getUserStats(): Promise<{
        total_users: number;
        online_users: number;
        total_credits: number;
        total_diamonds: number;
        total_duckets: number;
        users_by_rank: Record<string, number>;
        top_credits: HotelUser[];
        top_diamonds: HotelUser[];
        top_duckets: HotelUser[];
    }>;
    /**
     * Kick usuário do quarto
     */
    kickUserFromRoom(userId: number, roomId: number, reason?: string): Promise<boolean>;
    /**
     * Banir usuário do quarto
     */
    banUserFromRoom(userId: number, roomId: number, reason?: string): Promise<boolean>;
}
//# sourceMappingURL=UserManagementService.d.ts.map