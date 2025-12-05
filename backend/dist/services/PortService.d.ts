export declare class PortService {
    private db;
    /**
     * Obtém próxima porta TCP disponível
     */
    getNextTcpPort(): Promise<number>;
    /**
     * Obtém próxima porta MUS disponível
     */
    getNextMusPort(): Promise<number>;
    /**
     * Obtém próxima porta Nitro disponível
     */
    getNextNitroPort(): Promise<number>;
}
//# sourceMappingURL=PortService.d.ts.map