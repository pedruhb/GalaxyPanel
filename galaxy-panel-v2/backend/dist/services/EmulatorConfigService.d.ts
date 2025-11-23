export interface EmulatorSetting {
    id: number;
    key: string;
    value: string | null;
    created_at: Date;
    updated_at: Date;
}
export interface UpdateSettingRequest {
    value: string | null;
}
export interface BulkUpdateSettingsRequest {
    [key: string]: string | null;
}
export declare class EmulatorConfigService {
    private db;
    private logService;
    /**
     * Listar todas as configurações do emulador
     */
    findAll(): Promise<EmulatorSetting[]>;
    /**
     * Buscar configuração por chave
     */
    findByKey(key: string): Promise<EmulatorSetting | null>;
    /**
     * Atualizar configuração
     */
    updateSetting(key: string, request: UpdateSettingRequest): Promise<EmulatorSetting | null>;
    /**
     * Atualizar múltiplas configurações
     */
    updateMultipleSettings(request: BulkUpdateSettingsRequest): Promise<number>;
    /**
     * Buscar configurações por padrão
     */
    searchSettings(search: string, limit?: number): Promise<EmulatorSetting[]>;
    /**
     * Criar nova configuração
     */
    createSetting(key: string, value?: string | null): Promise<EmulatorSetting>;
    /**
     * Buscar configuração por ID
     */
    findById(id: number): Promise<EmulatorSetting | null>;
    /**
     * Deletar configuração
     */
    deleteSetting(key: string): Promise<boolean>;
    /**
     * Exportar configurações
     */
    exportSettings(): Promise<Record<string, string | null>>;
    /**
     * Importar configurações
     */
    importSettings(settingsData: Record<string, string | null>): Promise<number>;
    /**
     * Resetar configurações para padrão
     */
    resetToDefaults(): Promise<number>;
    /**
     * Obter estatísticas das configurações
     */
    getSettingsStats(): Promise<{
        total_settings: number;
        configured_settings: number;
        empty_settings: number;
        most_common_prefixes: Record<string, number>;
    }>;
    /**
     * Agrupar configurações por categoria
     */
    getSettingsByCategory(): Promise<Record<string, EmulatorSetting[]>>;
    /**
     * Validar valor da configuração
     */
    validateSettingValue(key: string, value: string | null): {
        valid: boolean;
        errors: string[];
    };
}
//# sourceMappingURL=EmulatorConfigService.d.ts.map