export interface PlanPermissions {
    id: number;
    [key: string]: boolean | number;
}
export interface UpdatePermissionsRequest {
    [key: string]: boolean;
}
export declare class PermissionService {
    private db;
    /**
     * Busca permissões de um plano
     */
    findByPlanId(planId: number): Promise<PlanPermissions | null>;
    /**
     * Atualiza permissões de um plano
     */
    updatePlanPermissions(planId: number, permissions: UpdatePermissionsRequest): Promise<PlanPermissions | null>;
    /**
     * Cria permissões padrão para um novo plano
     */
    createDefaultPermissions(planId: number): Promise<PlanPermissions>;
    /**
     * Copia permissões de um plano para outro
     */
    copyPermissions(fromPlanId: number, toPlanId: number): Promise<boolean>;
    /**
     * Lista todas as permissões disponíveis
     */
    getAllPermissions(): string[];
    /**
     * Obtém todas as chaves de permissão
     */
    private getAllPermissionKeys;
    /**
     * Agrupa permissões por categoria
     */
    groupPermissionsByCategory(): Record<string, string[]>;
    /**
     * Valida se uma permissão existe
     */
    isValidPermission(permission: string): boolean;
    /**
     * Conta planos com permissões específicas
     */
    countPlansWithPermission(permission: string): Promise<number>;
    /**
     * Reseta permissões de um plano para padrão
     */
    resetPlanPermissions(planId: number): Promise<PlanPermissions | null>;
    /**
     * Exporta permissões de um plano
     */
    exportPlanPermissions(planId: number): Promise<PlanPermissions | null>;
    /**
     * Importa permissões para um plano
     */
    importPlanPermissions(planId: number, permissions: Record<string, boolean>): Promise<PlanPermissions | null>;
}
//# sourceMappingURL=PermissionService.d.ts.map