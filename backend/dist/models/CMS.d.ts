export interface CMS {
    id: number;
    nome: string;
    nome_arquivo: string;
    versao?: string;
    tamanho?: string;
    print1?: string;
    print2?: string;
    print3?: string;
    plano_minimo: string;
    arquivo_path: string;
    config_path: string;
    config_content: string;
    runComposerInstall: boolean;
    status: 'ativo' | 'inativo';
    is_default?: boolean;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}
export interface CMSCreateInput {
    nome: string;
    nome_arquivo: string;
    versao?: string;
    tamanho?: string;
    status?: 'ativo' | 'inativo';
    is_default?: boolean;
    print1?: string;
    print2?: string;
    print3?: string;
    plano_minimo: string;
    arquivo_path: string;
    config_path: string;
    config_content: string;
    runComposerInstall?: boolean;
}
export interface CMSUpdateInput {
    nome?: string;
    nome_arquivo?: string;
    versao?: string;
    tamanho?: string;
    status?: 'ativo' | 'inativo';
    is_default?: boolean;
    print1?: string;
    print2?: string;
    print3?: string;
    plano_minimo?: string;
    arquivo_path?: string;
    config_path?: string;
    config_content?: string;
    runComposerInstall?: boolean;
    is_active?: boolean;
}
//# sourceMappingURL=CMS.d.ts.map