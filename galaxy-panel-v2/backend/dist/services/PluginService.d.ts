import { PluginValidationResult } from './PluginSecurityService';
export interface PluginInfo {
    id: number;
    name: string;
    description?: string;
    version?: string;
    author?: string;
    enabled: boolean;
    server_id: number;
    file_path: string;
    config_path?: string;
    created_at: Date;
    updated_at: Date;
}
export interface CreatePluginRequest {
    name: string;
    description?: string;
    version?: string;
    author?: string;
    server_id: number;
    file_path: string;
    config_path?: string;
}
export interface UpdatePluginRequest {
    name?: string;
    description?: string;
    version?: string;
    author?: string;
    enabled?: boolean;
    config_path?: string;
}
export interface PluginConfig {
    [key: string]: any;
}
export declare class PluginService {
    private db;
    private fileService;
    private emulatorService;
    private logService;
    private securityService;
    private pluginsDir;
    /**
     * Inicializar diretório de plugins
     */
    initialize(): Promise<void>;
    /**
     * Listar plugins
     */
    findAll(serverId?: number): Promise<PluginInfo[]>;
    /**
     * Buscar plugin por ID
     */
    findById(id: number): Promise<PluginInfo | null>;
    /**
     * Criar plugin
     */
    create(request: CreatePluginRequest): Promise<PluginInfo>;
    /**
     * Atualizar plugin
     */
    update(id: number, request: UpdatePluginRequest): Promise<PluginInfo | null>;
    /**
     * Deletar plugin
     */
    delete(id: number): Promise<boolean>;
    /**
     * Habilitar plugin
     */
    enablePlugin(id: number): Promise<boolean>;
    /**
     * Desabilitar plugin
     */
    disablePlugin(id: number): Promise<boolean>;
    /**
     * Buscar plugin por nome e servidor
     */
    private findByNameAndServer;
    /**
     * Atualizar status do plugin
     */
    private updatePluginStatus;
    /**
     * Deploy plugin para servidor
     */
    private deployPluginToServer;
    /**
     * Undeploy plugin do servidor
     */
    private undeployPluginFromServer;
    /**
     * Reiniciar emulador se estiver rodando
     */
    private restartEmulatorIfRunning;
    /**
     * Obter configuração do plugin
     */
    getPluginConfig(id: number): Promise<PluginConfig | null>;
    /**
     * Atualizar configuração do plugin
     */
    updatePluginConfig(id: number, config: PluginConfig): Promise<boolean>;
    /**
     * Listar plugins disponíveis no diretório (apenas JAR)
     */
    listAvailablePlugins(): Promise<string[]>;
    /**
     * Validar arquivo de plugin antes do upload
     */
    validatePluginForUpload(filePath: string): Promise<PluginValidationResult>;
    /**
     * Instalar plugin do arquivo
     */
    installPluginFromFile(filePath: string, serverId: number): Promise<PluginInfo>;
    /**
     * Obter estatísticas dos plugins
     */
    getPluginStats(): Promise<{
        total_plugins: number;
        enabled_plugins: number;
        disabled_plugins: number;
        plugins_by_server: Record<number, number>;
    }>;
    /**
     * Sincronizar plugins com servidor
     */
    syncPluginsWithServer(serverId: number): Promise<void>;
}
//# sourceMappingURL=PluginService.d.ts.map