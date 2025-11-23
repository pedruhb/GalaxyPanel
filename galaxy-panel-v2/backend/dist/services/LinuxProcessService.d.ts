export interface ProcessInfo {
    pid: number;
    name: string;
    status: 'running' | 'stopped' | 'error';
    cpu: number;
    memory: number;
    startTime?: Date;
}
export interface ScreenSession {
    name: string;
    pid: number;
    status: 'attached' | 'detached';
    created: Date;
}
export declare class LinuxProcessService {
    /**
     * Executa um comando no sistema Linux
     */
    executeCommand(command: string, options?: {
        cwd?: string;
        timeout?: number;
    }): Promise<{
        stdout: string;
        stderr: string;
        code: number;
    }>;
    /**
     * Inicia um processo em background usando screen
     */
    startScreenSession(name: string, command: string, workingDir?: string): Promise<boolean>;
    /**
     * Para uma screen session
     */
    stopScreenSession(name: string): Promise<boolean>;
    /**
     * Lista todas as screen sessions
     */
    listScreenSessions(): Promise<ScreenSession[]>;
    /**
     * Verifica se uma screen session existe
     */
    screenSessionExists(name: string): Promise<boolean>;
    /**
     * Obtém informações de uma screen session
     */
    getScreenSessionInfo(name: string): Promise<ScreenSession | null>;
    /**
     * Envia comando para uma screen session
     */
    sendCommandToScreen(name: string, command: string): Promise<boolean>;
    /**
     * Obtém saída de uma screen session
     */
    getScreenOutput(name: string, lines?: number): Promise<string>;
    /**
     * Lista processos em execução
     */
    listProcesses(): Promise<ProcessInfo[]>;
    /**
     * Mata um processo pelo PID
     */
    killProcess(pid: number): Promise<boolean>;
    /**
     * Verifica se um processo está em execução
     */
    isProcessRunning(pid: number): Promise<boolean>;
    /**
     * Obtém uso de CPU e memória do sistema
     */
    getSystemUsage(): Promise<{
        cpu: number;
        memory: {
            used: number;
            total: number;
            percentage: number;
        };
    }>;
    /**
     * Obtém uso de disco
     */
    getDiskUsage(): Promise<{
        path: string;
        used: number;
        available: number;
        percentage: number;
    }[]>;
    /**
     * Faz backup de arquivo/diretório
     */
    createBackup(source: string, destination: string): Promise<boolean>;
    /**
     * Restaura backup
     */
    restoreBackup(backupPath: string, destination: string): Promise<boolean>;
    /**
     * Verifica se um comando existe no sistema
     */
    commandExists(command: string): Promise<boolean>;
    /**
     * Obtém versão do Java instalado
     */
    getJavaVersion(): Promise<string | null>;
    /**
     * Verifica conectividade de rede
     */
    checkConnectivity(host: string, port: number, timeout?: number): Promise<boolean>;
    /**
     * Converte string de tamanho para GB
     */
    private parseSize;
}
//# sourceMappingURL=LinuxProcessService.d.ts.map