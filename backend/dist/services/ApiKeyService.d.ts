export interface ApiKey {
    id: number;
    user_id: number;
    name: string;
    api_key: string;
    permissions: string[];
    is_active: boolean;
    last_used_at?: string;
    expires_at?: string;
    created_at: string;
    updated_at: string;
}
export interface CreateApiKeyRequest {
    name: string;
    permissions?: string[];
    expires_at?: string;
}
export interface UpdateApiKeyRequest {
    name?: string;
    permissions?: string[];
    is_active?: boolean;
    expires_at?: string;
}
export interface ApiLogEntry {
    api_key_id?: number;
    user_id: number;
    endpoint: string;
    method: string;
    ip_address?: string;
    user_agent?: string;
    request_data?: any;
    response_status: number;
    response_data?: any;
    execution_time_ms: number;
}
export declare class ApiKeyService {
    private db;
    /**
     * Gerar uma nova API key
     */
    private generateApiKey;
    /**
     * Criar uma nova API key para usuário
     */
    createApiKey(userId: number, request: CreateApiKeyRequest): Promise<ApiKey>;
    /**
     * Buscar API key por ID
     */
    findById(id: number): Promise<ApiKey | null>;
    /**
     * Buscar API key por chave
     */
    findByKey(apiKey: string): Promise<ApiKey | null>;
    /**
     * Listar API keys do usuário
     */
    findByUserId(userId: number): Promise<ApiKey[]>;
    /**
     * Atualizar API key
     */
    updateApiKey(id: number, userId: number, request: UpdateApiKeyRequest): Promise<ApiKey | null>;
    /**
     * Deletar API key
     */
    deleteApiKey(id: number, userId: number): Promise<boolean>;
    /**
     * Atualizar último uso da API key
     */
    updateLastUsed(apiKeyId: number): Promise<void>;
    /**
     * Verificar se API key tem permissão
     */
    hasPermission(apiKey: ApiKey, permission: string): boolean;
    /**
     * Registrar log da API
     */
    logApiRequest(logEntry: ApiLogEntry): Promise<void>;
    /**
     * Obter estatísticas de uso da API
     */
    getApiStats(userId: number): Promise<{
        total_keys: number;
        active_keys: number;
        total_requests: number;
        requests_today: number;
        recent_logs: any[];
    }>;
}
export declare const apiKeyService: ApiKeyService;
//# sourceMappingURL=ApiKeyService.d.ts.map