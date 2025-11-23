export interface WordFilter {
    id: number;
    word: string;
    replacement?: string;
    severity: 'warning' | 'mute' | 'kick' | 'ban';
    is_active: boolean;
    is_regex: boolean;
    created_by: number;
    created_at: Date;
    updated_at: Date;
}
export interface CreateWordFilterRequest {
    word: string;
    replacement?: string;
    severity: 'warning' | 'mute' | 'kick' | 'ban';
    is_regex?: boolean;
}
export interface UpdateWordFilterRequest {
    word?: string;
    replacement?: string;
    severity?: 'warning' | 'mute' | 'kick' | 'ban';
    is_regex?: boolean;
    is_active?: boolean;
}
export interface FilterCheckResult {
    filtered: boolean;
    original: string;
    filtered_text: string;
    violations: WordFilter[];
    severity: 'warning' | 'mute' | 'kick' | 'ban' | null;
}
export declare class FilterService {
    private db;
    private logService;
    /**
     * Listar filtros de palavras
     */
    findAll(activeOnly?: boolean): Promise<WordFilter[]>;
    /**
     * Buscar filtro por ID
     */
    findById(id: number): Promise<WordFilter | null>;
    /**
     * Criar filtro de palavra
     */
    create(request: CreateWordFilterRequest, createdBy: number): Promise<WordFilter>;
    /**
     * Atualizar filtro de palavra
     */
    update(id: number, request: UpdateWordFilterRequest): Promise<WordFilter | null>;
    /**
     * Deletar filtro de palavra
     */
    delete(id: number): Promise<boolean>;
    /**
     * Buscar filtro por palavra
     */
    private findByWord;
    /**
     * Verificar texto contra filtros
     */
    checkText(text: string): Promise<FilterCheckResult>;
    /**
     * Importar filtros de arquivo
     */
    importFilters(filtersData: Array<Omit<CreateWordFilterRequest, 'created_by'>>, importedBy: number): Promise<number>;
    /**
     * Exportar filtros
     */
    exportFilters(): Promise<Array<Omit<WordFilter, 'id' | 'created_at' | 'updated_at'>>>;
    /**
     * Obter estatísticas dos filtros
     */
    getFilterStats(): Promise<{
        total_filters: number;
        active_filters: number;
        filters_by_severity: Record<string, number>;
        regex_filters: number;
        replacement_filters: number;
    }>;
    /**
     * Limpar filtros inativos antigos
     */
    cleanOldInactiveFilters(daysToKeep?: number): Promise<number>;
}
//# sourceMappingURL=FilterService.d.ts.map