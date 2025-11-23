export interface EmulatorText {
    id: number;
    key: string;
    value: string;
    created_at: Date;
    updated_at: Date;
}
export interface UpdateTextRequest {
    value: string;
}
export declare class TextService {
    private db;
    private logService;
    private cache;
    /**
     * Listar todos os textos do emulador
     */
    findAll(): Promise<EmulatorText[]>;
    /**
     * Buscar texto por chave
     */
    findByKey(key: string): Promise<EmulatorText | null>;
    /**
     * Atualizar texto
     */
    updateText(key: string, request: UpdateTextRequest, adminId?: number): Promise<EmulatorText | null>;
    /**
     * Buscar textos por padrão
     */
    searchTexts(search: string, limit?: number): Promise<EmulatorText[]>;
    /**
     * Obter estatísticas dos textos
     */
    getTextStats(): Promise<{
        total_texts: number;
        total_characters: number;
        average_length: number;
        longest_text: EmulatorText | null;
        shortest_text: EmulatorText | null;
    }>;
    /**
     * Exportar textos para backup
     */
    exportTexts(): Promise<Record<string, string>>;
    /**
     * Importar textos de backup
     */
    importTexts(textData: Record<string, string>): Promise<number>;
    /**
     * Resetar textos para valores padrão
     */
    resetToDefaults(): Promise<number>;
    /**
     * Validar formato do texto
     */
    validateTextValue(value: string): {
        valid: boolean;
        errors: string[];
    };
    /**
     * Verificar integridade dos dados
     */
    checkDataIntegrity(): Promise<{
        total_texts: number;
        corrupted_texts: number;
        missing_texts: string[];
        issues: string[];
    }>;
    /**
     * Limpar textos corrompidos
     */
    cleanCorruptedTexts(): Promise<number>;
}
//# sourceMappingURL=TextService.d.ts.map