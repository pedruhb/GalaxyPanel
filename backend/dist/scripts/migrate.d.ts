declare class MigrationRunner {
    private db;
    private migrationsPath;
    /**
     * Obtém migrations críticas que precisam ser executadas sempre
     */
    private getCriticalMigrations;
    /**
     * Verifica se uma migration crítica ainda é necessária
     */
    private needsCriticalMigration;
    /**
     * Executa todas as migrations pendentes
     */
    migrate(): Promise<void>;
    /**
     * Reverte a última migration
     */
    rollback(steps?: number): Promise<void>;
    /**
     * Cria tabela de migrations se não existir
     */
    private createMigrationsTable;
    /**
     * Obtém lista de migrations executadas
     */
    private getExecutedMigrations;
    /**
     * Registra migration como executada
     */
    private recordMigration;
    /**
     * Remove registro de migration
     */
    private removeMigration;
    /**
     * Carrega migrations disponíveis
     */
    private getAvailableMigrations;
    /**
     * Lista status das migrations
     */
    status(): Promise<void>;
}
export default MigrationRunner;
//# sourceMappingURL=migrate.d.ts.map