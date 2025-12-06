import { User } from '../types';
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
    private cache;
    private metrics;
    private circuitBreaker;
    private cacheEnabled;
    private cacheTTL;
    constructor();
    /**
     * Validate user input data
     */
    private validateUserInput;
    /**
     * Check circuit breaker state
     */
    private checkCircuitBreaker;
    /**
     * Update circuit breaker state
     */
    private updateCircuitBreaker;
    /**
     * Clean expired cache entries
     */
    private cleanExpiredCache;
    /**
     * Get cached data if valid
     */
    private getCache;
    /**
     * Set cache data
     */
    private setCache;
    /**
     * Update metrics
     */
    private updateMetrics;
    /**
     * Perform comprehensive health check
     */
    private performHealthCheck;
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
    findByEmail(email: string): Promise<User | null>;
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
     * Valida senha do usuário
     */
    validatePassword(userId: number, password: string): Promise<boolean>;
    /**
     * Autentica usuário
     */
    authenticate(credentials: LoginRequest): Promise<User | null>;
    /**
     * Gera tokens JWT
     */
    generateTokens(user: User, sessionType?: 'client' | 'admin' | 'reseller'): AuthTokens;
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
    /**
     * Get user service metrics and health status
     */
    getMetrics(): {
        totalRequests: number;
        successfulRequests: number;
        failedRequests: number;
        successRate: number;
        errorRate: number;
        averageResponseTime: number;
        circuitBreaker: {
            state: string;
            failures: number;
            failureThreshold: number;
            recoveryTimeout: number;
            timeSinceLastFailure: number;
        };
        cache: {
            size: number;
            enabled: boolean;
        };
        health: {
            status: boolean;
            lastCheck: Date | null;
        };
    };
    /**
     * Get user service alerts
     */
    getAlerts(): {
        critical: string[];
        warnings: string[];
        info: string[];
    };
    /**
     * Clear user cache
     */
    clearCache(): void;
    /**
     * Test user service connectivity and functionality
     */
    testConnection(): Promise<{
        success: boolean;
        message: string;
        details?: any;
    }>;
}
//# sourceMappingURL=UserService.d.ts.map