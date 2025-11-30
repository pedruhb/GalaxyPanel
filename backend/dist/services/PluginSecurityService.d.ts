export interface PluginValidationResult {
    isValid: boolean;
    isJarFile: boolean;
    isSafe: boolean;
    hasVirus: boolean;
    fileSize: number;
    errors: string[];
    warnings: string[];
    metadata?: {
        manifest?: Record<string, string>;
        mainClass?: string;
        version?: string;
    };
}
export interface PluginSecurityConfig {
    maxFileSize: number;
    allowedExtensions: string[];
    enableVirusScan: boolean;
    clamavSocket?: string;
    clamavHost?: string;
    clamavPort?: number;
    enableContentValidation: boolean;
    enableMetadataExtraction: boolean;
}
export declare class PluginSecurityService {
    private securityConfig;
    constructor();
    /**
     * Valida completamente um arquivo de plugin
     */
    validatePluginFile(filePath: string): Promise<PluginValidationResult>;
    /**
     * Valida conteúdo específico de arquivo JAR
     */
    private validateJarContent;
    /**
     * Extrai metadados do arquivo JAR
     */
    private extractJarMetadata;
    /**
     * Escaneia arquivo em busca de vírus usando ClamAV
     */
    private scanForViruses;
    /**
     * Escaneia usando socket ClamAV
     */
    private scanWithClamAVSocket;
    /**
     * Escaneia usando TCP ClamAV
     */
    private scanWithClamAVTcp;
    /**
     * Escaneia usando clamscan (linha de comando)
     */
    private scanWithClamScan;
    /**
     * Validações adicionais de segurança
     */
    validatePluginSecurity(filePath: string): Promise<{
        isSecure: boolean;
        securityIssues: string[];
    }>;
    /**
     * Utilitários
     */
    private formatBytes;
    /**
     * Atualiza configuração de segurança
     */
    updateConfig(newConfig: Partial<PluginSecurityConfig>): void;
    /**
     * Obtém configuração atual
     */
    getConfig(): PluginSecurityConfig;
}
export declare const pluginSecurityService: PluginSecurityService;
//# sourceMappingURL=PluginSecurityService.d.ts.map