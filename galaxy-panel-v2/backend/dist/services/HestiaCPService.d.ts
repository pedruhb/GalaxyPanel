import { IHestiaCPService } from '@/types';
export declare class HestiaCPService implements IHestiaCPService {
    private client;
    private readonly apiUrl;
    constructor();
    /**
     * Faz chamada para API do HestiaCP
     */
    private apiCall;
    /**
     * Cria conta de hospedagem no HestiaCP
     */
    createAccount(username: string, password: string, email: string, plan: string): Promise<boolean>;
    /**
     * Suspende conta no HestiaCP
     */
    suspendAccount(username: string): Promise<boolean>;
    /**
     * Reativa conta no HestiaCP
     */
    unsuspendAccount(username: string): Promise<boolean>;
    /**
     * Remove conta do HestiaCP
     */
    deleteAccount(username: string): Promise<boolean>;
    /**
     * Adiciona domínio à conta
     */
    addDomain(username: string, domain: string): Promise<boolean>;
    /**
     * Remove domínio da conta
     */
    removeDomain(username: string, domain: string): Promise<boolean>;
    /**
     * Cria banco de dados para a conta
     */
    createDatabase(username: string, dbName: string): Promise<boolean>;
    /**
     * Lista domínios da conta
     */
    listDomains(username: string): Promise<string[]>;
    /**
     * Lista bancos de dados da conta
     */
    listDatabases(username: string): Promise<string[]>;
    /**
     * Verifica status da conta
     */
    getAccountStatus(username: string): Promise<any>;
    /**
     * Reinicia serviços do HestiaCP
     */
    restartService(service: string): Promise<boolean>;
    /**
     * Verifica se o HestiaCP está respondendo
     */
    healthCheck(): Promise<boolean>;
    /**
     * Obtém informações do sistema
     */
    getSystemInfo(): Promise<any>;
    /**
     * Lista todos os usuários
     */
    listUsers(): Promise<string[]>;
    /**
     * Adiciona registro DNS
     */
    addDNSRecord(username: string, domain: string, record: string, type: string, value: string): Promise<boolean>;
    /**
     * Remove registro DNS
     */
    removeDNSRecord(username: string, domain: string, recordId: string): Promise<boolean>;
    /**
     * Lista backups do usuário
     */
    listBackups(username: string): Promise<any>;
    /**
     * Cria backup do usuário via API do HestiaCP
     */
    createBackup(username: string): Promise<boolean>;
    /**
     * Restaura backup do usuário via API do HestiaCP
     */
    restoreBackup(username: string, backupName: string): Promise<boolean>;
}
//# sourceMappingURL=HestiaCPService.d.ts.map