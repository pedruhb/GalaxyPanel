import { CMS, CMSCreateInput, CMSUpdateInput } from '@/models/CMS';
export declare class CMSService {
    private db;
    /**
     * Busca todas as CMS ativas
     */
    findAll(): Promise<CMS[]>;
    /**
     * Busca CMS por ID
     */
    findById(id: number): Promise<CMS | null>;
    /**
     * Cria uma nova CMS
     */
    create(data: CMSCreateInput): Promise<CMS>;
    /**
     * Atualiza uma CMS existente
     */
    update(id: number, data: CMSUpdateInput): Promise<CMS | null>;
    /**
     * Remove uma CMS (soft delete)
     */
    delete(id: number): Promise<boolean>;
    /**
     * Processa o conteúdo da configuração com variáveis
     */
    processConfigContent(configContent: string, variables: Record<string, string>): string;
    /**
     * Verifica se o arquivo da CMS existe
     */
    checkCMSFile(cms: CMS): Promise<boolean>;
    /**
     * Busca CMS por tipo e plano mínimo
     */
    findByTypeAndPlan(tipo: string, planoMinimo: string): Promise<CMS[]>;
}
//# sourceMappingURL=CMSService.d.ts.map