export interface MobisItem {
    id: number;
    item_id: number;
    item_name: string;
    public_name: string;
    sprite_id: number;
    width: number;
    height: number;
    length: number;
    stack_height: number;
    allow_stack: boolean;
    allow_sit: boolean;
    allow_lay: boolean;
    allow_walk: boolean;
    allow_gift: boolean;
    allow_trade: boolean;
    allow_recycle: boolean;
    allow_marketplace: boolean;
    allow_inventory_stack: boolean;
    type: 's' | 'i' | 'e' | 'h' | 'v' | 'b' | 'r';
    interaction_type: string;
    interaction_modes_count: number;
    vending_ids: string;
    multiheight: string;
    customparams: string;
    effect_id_male?: number;
    effect_id_female?: number;
    clothing_on_walk?: string;
    rare: boolean;
    can_stand_on: boolean;
    created_at: Date;
    updated_at: Date;
}
export interface CreateMobisRequest {
    item_id: number;
    item_name: string;
    public_name: string;
    sprite_id: number;
    width?: number;
    height?: number;
    length?: number;
    stack_height?: number;
    allow_stack?: boolean;
    allow_sit?: boolean;
    allow_lay?: boolean;
    allow_walk?: boolean;
    allow_gift?: boolean;
    allow_trade?: boolean;
    allow_recycle?: boolean;
    allow_marketplace?: boolean;
    allow_inventory_stack?: boolean;
    type: 's' | 'i' | 'e' | 'h' | 'v' | 'b' | 'r';
    interaction_type?: string;
    interaction_modes_count?: number;
    vending_ids?: string;
    multiheight?: string;
    customparams?: string;
    effect_id_male?: number;
    effect_id_female?: number;
    clothing_on_walk?: string;
    rare?: boolean;
    can_stand_on?: boolean;
}
export interface UpdateMobisRequest {
    item_name?: string;
    public_name?: string;
    sprite_id?: number;
    width?: number;
    height?: number;
    length?: number;
    stack_height?: number;
    allow_stack?: boolean;
    allow_sit?: boolean;
    allow_lay?: boolean;
    allow_walk?: boolean;
    allow_gift?: boolean;
    allow_trade?: boolean;
    allow_recycle?: boolean;
    allow_marketplace?: boolean;
    allow_inventory_stack?: boolean;
    type?: 's' | 'i' | 'e' | 'h' | 'v' | 'b' | 'r';
    interaction_type?: string;
    interaction_modes_count?: number;
    vending_ids?: string;
    multiheight?: string;
    customparams?: string;
    effect_id_male?: number;
    effect_id_female?: number;
    clothing_on_walk?: string;
    rare?: boolean;
    can_stand_on?: boolean;
}
export declare class MobisService {
    private db;
    private logService;
    /**
     * Listar mobis
     */
    findAll(filters?: {
        type?: string;
        rare?: boolean;
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        items: MobisItem[];
        total: number;
        page: number;
        pages: number;
    }>;
    /**
     * Buscar mobi por ID ou item_id
     */
    findById(identifier: number | string): Promise<MobisItem | null>;
    /**
     * Criar mobi
     */
    create(request: CreateMobisRequest): Promise<MobisItem>;
    /**
     * Atualizar mobi
     */
    update(id: number, updates: UpdateMobisRequest): Promise<MobisItem | null>;
    /**
     * Deletar mobi
     */
    delete(id: number): Promise<boolean>;
    /**
     * Importar mobis de arquivo
     */
    importMobis(items: CreateMobisRequest[]): Promise<number>;
    /**
     * Exportar mobis
     */
    exportMobis(type?: string, rare?: boolean): Promise<MobisItem[]>;
    /**
     * Obter estatísticas dos mobis
     */
    getMobisStats(): Promise<{
        total_items: number;
        rare_items: number;
        items_by_type: Record<string, number>;
        stackable_items: number;
        tradeable_items: number;
        marketplace_items: number;
        top_types: string[];
    }>;
    /**
     * Buscar mobis similares por sprite_id
     */
    findSimilarBySprite(spriteId: number, excludeId?: number): Promise<MobisItem[]>;
    /**
     * Limpar mobis não utilizados
     */
    cleanUnusedMobis(): Promise<number>;
}
//# sourceMappingURL=MobisService.d.ts.map