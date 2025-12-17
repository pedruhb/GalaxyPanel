export interface CMS {
    id: number;
    name: string;
    filename: string;
    version?: string;
    size?: number;
    description?: string;
    screenshots?: string[];
    file_path: string;
    config_path: string;
    config_content: string;
    run_composer_install: boolean;
    is_active: boolean;
    is_default?: boolean;
    allowed_plans?: number[];
    created_at: Date;
    updated_at: Date;
}
export interface CMSCreateInput {
    name: string;
    filename: string;
    version?: string;
    size?: number;
    description?: string;
    is_active?: boolean;
    is_default?: boolean;
    screenshots?: string[];
    file_path: string;
    config_path: string;
    config_content: string;
    run_composer_install?: boolean;
    allowed_plans?: number[];
}
export interface CMSUpdateInput {
    name?: string;
    filename?: string;
    version?: string;
    size?: number;
    description?: string;
    is_active?: boolean;
    is_default?: boolean;
    screenshots?: string[];
    file_path?: string;
    config_path?: string;
    config_content?: string;
    run_composer_install?: boolean;
    allowed_plans?: number[];
}
//# sourceMappingURL=CMS.d.ts.map