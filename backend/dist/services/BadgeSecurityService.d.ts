export interface BadgeValidationResult {
    isValid: boolean;
    isImageFile: boolean;
    isSafe: boolean;
    hasVirus: boolean;
    fileSize: number;
    imageDimensions?: {
        width: number;
        height: number;
    };
    errors: string[];
    warnings: string[];
}
export interface BadgeSecurityConfig {
    maxFileSize: number;
    allowedExtensions: string[];
    enableVirusScan: boolean;
    enableImageValidation: boolean;
    enableDimensionCheck: boolean;
    maxWidth: number;
    maxHeight: number;
}
export declare class BadgeSecurityService {
    private securityConfig;
    constructor();
    /**
     * Valida arquivo de emblema
     */
    validateBadgeFile(filePath: string, originalName: string): Promise<BadgeValidationResult>;
    /**
     * Valida se arquivo é uma imagem válida
     */
    private validateImageFile;
    /**
     * Escaneia arquivo em busca de vírus usando ClamAV
     */
    scanForViruses(filePath: string): Promise<{
        hasVirus: boolean;
        virusName?: string;
        warnings: string[];
    }>;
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
     * Formatar bytes para leitura humana
     */
    private formatBytes;
}
//# sourceMappingURL=BadgeSecurityService.d.ts.map