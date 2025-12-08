export interface CMS {
    id: number;
    type: 'cosmic' | 'brain';
    name: string;
    filename: string;
    version?: string;
    size?: number;
    screenshot1?: string;
    screenshot2?: string;
    screenshot3?: string;
    screenshot4?: string;
    screenshot5?: string;
    screenshot6?: string;
    screenshot7?: string;
    screenshot8?: string;
    screenshot9?: string;
    screenshot10?: string;
    min_plan_id?: number;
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
    type: 'cosmic' | 'brain';
    name: string;
    filename: string;
    version?: string;
    size?: number;
    is_active?: boolean;
    is_default?: boolean;
    screenshot1?: string;
    screenshot2?: string;
    screenshot3?: string;
    screenshot4?: string;
    screenshot5?: string;
    screenshot6?: string;
    screenshot7?: string;
    screenshot8?: string;
    screenshot9?: string;
    screenshot10?: string;
    min_plan_id?: number;
    file_path: string;
    config_path: string;
    config_content: string;
    run_composer_install?: boolean;
    allowed_plans?: number[];
}
export interface CMSUpdateInput {
    type?: 'cosmic' | 'brain';
    name?: string;
    filename?: string;
    version?: string;
    size?: number;
    is_active?: boolean;
    is_default?: boolean;
    screenshot1?: string;
    screenshot2?: string;
    screenshot3?: string;
    screenshot4?: string;
    screenshot5?: string;
    screenshot6?: string;
    screenshot7?: string;
    screenshot8?: string;
    screenshot9?: string;
    screenshot10?: string;
    min_plan_id?: number;
    file_path?: string;
    config_path?: string;
    config_content?: string;
    run_composer_install?: boolean;
    allowed_plans?: number[];
}
//# sourceMappingURL=CMS.d.ts.map