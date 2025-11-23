import { EmulatorInstance } from '@/types';
export declare class EmulatorService {
    private db;
    private linuxService;
    private fileService;
    /**
     * Cria uma nova instância de emulador
     */
    createInstance(serverId: number, username: string): Promise<EmulatorInstance>;
    /**
     * Copia arquivos base do emulador
     */
    copyEmulatorFiles(instance: EmulatorInstance, basePath: string): Promise<boolean>;
    /**
     * Gera configuração do emulador
     */
    generateConfig(instance: EmulatorInstance): Promise<boolean>;
    /**
     * Inicia o emulador
     */
    startEmulator(instance: EmulatorInstance): Promise<boolean>;
    /**
     * Para o emulador
     */
    stopEmulator(instance: EmulatorInstance): Promise<boolean>;
    /**
     * Reinicia o emulador
     */
    restartEmulator(instance: EmulatorInstance): Promise<boolean>;
    /**
     * Obtém status do emulador
     */
    getStatus(instance: EmulatorInstance): Promise<string>;
    /**
     * Obtém logs do emulador
     */
    getLogs(instance: EmulatorInstance, lines?: number): Promise<string>;
    /**
     * Envia comando para o emulador
     */
    sendCommand(instance: EmulatorInstance, command: string): Promise<boolean>;
    /**
     * Lista plugins do emulador
     */
    listPlugins(instance: EmulatorInstance): Promise<string[]>;
    /**
     * Remove instância de emulador
     */
    removeInstance(instance: EmulatorInstance): Promise<boolean>;
    /**
     * Busca instância por servidor ID
     */
    findByServerId(serverId: number): Promise<EmulatorInstance | null>;
    /**
     * Lista todas as instâncias
     */
    findAll(): Promise<EmulatorInstance[]>;
    /**
     * Atualiza status da instância
     */
    private updateStatus;
    /**
     * Atualiza data de início
     */
    private updateStartedAt;
    /**
     * Atualiza data de parada
     */
    private updateStoppedAt;
    /**
     * Atualiza porta Nitro no banco do hotel
     */
    private updateNitroPort;
    /**
     * Constrói arquivo de configuração
     */
    private buildConfigFile;
}
//# sourceMappingURL=EmulatorService.d.ts.map