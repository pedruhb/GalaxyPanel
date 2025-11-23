export interface CMS {
    id: number;
    tipo: 'cosmic' | 'brain';
    nome: string;
    nome_arquivo: string;
    print1?: string;
    print2?: string;
    print3?: string;
    plano_minimo: string;
    arquivo_path: string;
    config_path: string;
    config_content: string;
    ativo: boolean;
    created_at: Date;
    updated_at: Date;
}
export interface CMSCreateInput {
    tipo: 'cosmic' | 'brain';
    nome: string;
    nome_arquivo: string;
    print1?: string;
    print2?: string;
    print3?: string;
    plano_minimo: string;
    arquivo_path: string;
    config_path: string;
    config_content: string;
}
export interface CMSUpdateInput {
    tipo?: 'cosmic' | 'brain';
    nome?: string;
    nome_arquivo?: string;
    print1?: string;
    print2?: string;
    print3?: string;
    plano_minimo?: string;
    arquivo_path?: string;
    config_path?: string;
    config_content?: string;
    ativo?: boolean;
}
//# sourceMappingURL=CMS.d.ts.map