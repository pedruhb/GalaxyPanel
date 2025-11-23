export interface CatalogPage {
    id: number;
    parent_id?: number;
    caption: string;
    caption_save: string;
    icon_color: number;
    icon_image: number;
    enabled: boolean;
    min_rank: number;
    club_only: boolean;
    order_num: number;
    page_layout: string;
    page_headline?: string;
    page_teaser?: string;
    page_special?: string;
    page_text_1?: string;
    page_text_2?: string;
    page_text_details?: string;
    page_text_teaser?: string;
    created_at: Date;
    updated_at: Date;
}
export interface CatalogItem {
    id: number;
    page_id: number;
    item_id: number;
    catalog_name: string;
    cost_credits: number;
    cost_points: number;
    points_type?: number;
    amount: number;
    vip: boolean;
    achievement?: number;
    song_id?: number;
    limited_stack?: number;
    limited_sells?: number;
    order_number: number;
    offer_id?: number;
    club_level?: number;
    giftable: boolean;
    bundle?: string;
    created_at: Date;
    updated_at: Date;
}
export interface CreateCatalogPageRequest {
    parent_id?: number;
    caption: string;
    caption_save: string;
    icon_color: number;
    icon_image: number;
    enabled?: boolean;
    min_rank?: number;
    club_only?: boolean;
    order_num?: number;
    page_layout: string;
    page_headline?: string;
    page_teaser?: string;
    page_special?: string;
    page_text_1?: string;
    page_text_2?: string;
    page_text_details?: string;
    page_text_teaser?: string;
}
export interface UpdateCatalogPageRequest {
    parent_id?: number;
    caption?: string;
    caption_save?: string;
    icon_color?: number;
    icon_image?: number;
    enabled?: boolean;
    min_rank?: number;
    club_only?: boolean;
    order_num?: number;
    page_layout?: string;
    page_headline?: string;
    page_teaser?: string;
    page_special?: string;
    page_text_1?: string;
    page_text_2?: string;
    page_text_details?: string;
    page_text_teaser?: string;
}
export interface CreateCatalogItemRequest {
    page_id: number;
    item_id: number;
    catalog_name: string;
    cost_credits: number;
    cost_points?: number;
    points_type?: number;
    amount?: number;
    vip?: boolean;
    achievement?: number;
    song_id?: number;
    limited_stack?: number;
    limited_sells?: number;
    order_number?: number;
    offer_id?: number;
    club_level?: number;
    giftable?: boolean;
    bundle?: string;
}
export interface UpdateCatalogItemRequest {
    page_id?: number;
    item_id?: number;
    catalog_name?: string;
    cost_credits?: number;
    cost_points?: number;
    points_type?: number;
    amount?: number;
    vip?: boolean;
    achievement?: number;
    song_id?: number;
    limited_stack?: number;
    limited_sells?: number;
    order_number?: number;
    offer_id?: number;
    club_level?: number;
    giftable?: boolean;
    bundle?: string;
}
export declare class CatalogService {
    private db;
    private logService;
    private fileService;
    private iconsDir;
    /**
     * Inicializar diretório de ícones
     */
    initialize(): Promise<void>;
    /**
     * Listar páginas do catálogo
     */
    findAllPages(): Promise<CatalogPage[]>;
    /**
     * Buscar página do catálogo por ID
     */
    findPageById(id: number): Promise<CatalogPage | null>;
    /**
     * Criar página do catálogo
     */
    createPage(request: CreateCatalogPageRequest): Promise<CatalogPage>;
    /**
     * Atualizar página do catálogo
     */
    updatePage(id: number, request: UpdateCatalogPageRequest): Promise<CatalogPage | null>;
    /**
     * Deletar página do catálogo
     */
    deletePage(id: number): Promise<boolean>;
    /**
     * Contar itens por página
     */
    private countItemsByPage;
    /**
     * Listar itens do catálogo
     */
    findAllItems(pageId?: number): Promise<CatalogItem[]>;
    /**
     * Buscar item do catálogo por ID
     */
    findItemById(id: number): Promise<CatalogItem | null>;
    /**
     * Criar item do catálogo
     */
    createItem(request: CreateCatalogItemRequest): Promise<CatalogItem>;
    /**
     * Atualizar item do catálogo
     */
    updateItem(id: number, request: UpdateCatalogItemRequest): Promise<CatalogItem | null>;
    /**
     * Deletar item do catálogo
     */
    deleteItem(id: number): Promise<boolean>;
    /**
     * Upload de ícone para página
     */
    uploadPageIcon(pageId: number, filePath: string, filename: string): Promise<string>;
    /**
     * Obter estatísticas do catálogo
     */
    getCatalogStats(): Promise<{
        total_pages: number;
        active_pages: number;
        total_items: number;
        vip_items: number;
        limited_items: number;
        average_price: number;
    }>;
    /**
     * Buscar itens por página
     */
    getItemsByPage(pageId: number): Promise<CatalogItem[]>;
    /**
     * Reordenar páginas
     */
    reorderPages(pageOrders: {
        id: number;
        order_num: number;
    }[]): Promise<boolean>;
    /**
     * Reordenar itens
     */
    reorderItems(itemOrders: {
        id: number;
        order_number: number;
    }[]): Promise<boolean>;
}
//# sourceMappingURL=CatalogService.d.ts.map