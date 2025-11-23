import { User } from '@/types';
export interface CreateUserRequest {
    username: string;
    password: string;
    email?: string;
    role?: 'admin' | 'moderator';
}
export interface UpdateUserRequest {
    username?: string;
    email?: string;
    role?: 'admin' | 'moderator';
    is_active?: boolean;
}
export interface LoginRequest {
    username: string;
    password: string;
}
export interface AuthTokens {
    access_token: string;
    refresh_token: string;
    expires_in: number;
}
export declare class UserService {
    private db;
    /**
     * Busca todos os usuários
     */
    findAll(): Promise<User[]>;
    /**
     * Busca usuário por ID
     */
    findById(id: number): Promise<User | null>;
    /**
     * Busca usuário por username
     */
    findByUsername(username: string): Promise<User | null>;
    /**
     * Cria um novo usuário
     */
    create(data: CreateUserRequest): Promise<User>;
    /**
     * Atualiza usuário
     */
    update(id: number, data: UpdateUserRequest): Promise<User | null>;
    /**
     * Remove usuário
     */
    delete(id: number): Promise<boolean>;
    /**
     * Altera senha do usuário
     */
    changePassword(id: number, newPassword: string): Promise<boolean>;
    /**
     * Autentica usuário
     */
    authenticate(credentials: LoginRequest): Promise<User | null>;
    /**
     * Gera tokens JWT
     */
    generateTokens(user: User): AuthTokens;
    /**
     * Verifica token JWT
     */
    verifyToken(token: string): Promise<User | null>;
    /**
     * Atualiza último login
     */
    private updateLastLogin;
    /**
     * Obtém tempo de expiração do token
     */
    private getTokenExpirationTime;
    /**
     * Obtém permissões do usuário
     */
    getUserPermissions(userId: number): Promise<Record<string, boolean>>;
    /**
     * Verifica se usuário tem permissão
     */
    hasPermission(userId: number, permission: string): Promise<boolean>;
    /**
     * Obtém todas as permissões disponíveis
     */
    private getAllPermissions;
    /**
     * Obtém permissões básicas
     */
    private getBasicPermissions;
    /**
     * Conta usuários por role
     */
    countByRole(): Promise<Record<string, number>>;
    /**
     * Lista usuários recentes (últimos logins)
     */
    getRecentLogins(limit?: number): Promise<User[]>;
}
//# sourceMappingURL=UserService.d.ts.map