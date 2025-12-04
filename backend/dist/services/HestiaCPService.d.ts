interface HestiaCPAccount {
    username: string;
    domain: string;
    email: string;
    package: string;
    password: string;
}
interface HestiaCPDatabase {
    name: string;
    user: string;
    password: string;
}
export declare class HestiaCPService {
    private client;
    private config;
    private cache;
    private metrics;
    private retryConfig;
    private circuitBreaker;
    private rateLimiter;
    constructor();
    /**
     * Generate authentication hash for HestiaCP API
     */
    private generateAuthHash;
    /**
     * Sleep utility for retry delays
     */
    private sleep;
    /**
     * Calculate retry delay with exponential backoff
     */
    private calculateRetryDelay;
    /**
     * Determine if error is retryable
     */
    private isRetryableError;
    /**
     * Classify error type
     */
    private classifyError;
    /**
     * Clean expired cache entries
     */
    private cleanExpiredCache;
    /**
     * Get cached data if valid
     */
    private getCache;
    /**
     * Set cache data
     */
    private setCache;
    /**
     * Check rate limit
     */
    private checkRateLimit;
    /**
     * Check circuit breaker state
     */
    private checkCircuitBreaker;
    /**
     * Update circuit breaker state
     */
    private updateCircuitBreaker;
    /**
     * Update metrics
     */
    private updateMetrics;
    /**
     * Validate input parameters
     */
    private validateInput;
    /**
     * Make API request to HestiaCP with retry logic and circuit breaker
     */
    private makeRequest;
    /**
     * Execute HestiaCP command using configured method (API or direct execution)
     */
    private executeCommand;
    /**
     * Execute HestiaCP command directly via CLI
     */
    private executeCommandDirect;
    /**
     * Run HestiaCP command using child_process
     */
    private runHestiaCommand;
    /**
     * Find the correct HestiaCP binary path
     */
    private findHestiaBinary;
    /**
     * Validate configuration
     */
    private validateConfig;
    /**
     * Perform comprehensive health check
     */
    private performHealthCheck;
    /**
     * Handle health alerts
     */
    private handleHealthAlert;
    /**
     * Get service metrics
     */
    getMetrics(): any;
    /**
     * Clear cache
     */
    clearCache(): void;
    /**
     * Get system alerts and warnings
     */
    getAlerts(): Promise<{
        critical: string[];
        warnings: string[];
        info: string[];
    }>;
    /**
     * Test connection to HestiaCP with detailed status
     */
    testConnection(): Promise<{
        success: boolean;
        message: string;
        details?: any;
    }>;
    /**
     * Create a hosting account in HestiaCP with validation and rollback
     */
    createAccount(account: HestiaCPAccount): Promise<any>;
    /**
     * Suspend a hosting account
     */
    suspendAccount(username: string): Promise<any>;
    /**
     * Unsuspend a hosting account
     */
    unsuspendAccount(username: string): Promise<any>;
    /**
     * Terminate a hosting account
     */
    terminateAccount(username: string): Promise<any>;
    /**
     * Change user password
     */
    changeUserPassword(username: string, newPassword: string): Promise<any>;
    /**
     * Create database for Habbo server
     */
    createDatabase(database: HestiaCPDatabase): Promise<any>;
    /**
     * Delete database
     */
    deleteDatabase(username: string, database: string): Promise<any>;
    /**
     * Create FTP account for file access
     */
    createFTPAccount(username: string, password: string, domain: string): Promise<any>;
    /**
     * Get account information
     */
    getAccountInfo(username: string): Promise<any>;
    /**
     * Get disk usage for account
     */
    getDiskUsage(username: string): Promise<any>;
    /**
     * Create SSL certificate for domain with validation
     */
    createSSL(username: string, domain: string, options?: {
        email?: string;
        staging?: boolean;
        force?: boolean;
        aliases?: string[];
    }): Promise<{
        success: boolean;
        domain: string;
        certificate?: string;
        validUntil?: Date;
        message?: string;
    }>;
    /**
     * Remove SSL certificate
     */
    removeSSL(username: string, domain: string): Promise<{
        success: boolean;
        domain: string;
        message?: string;
    }>;
    /**
     * Create domain redirect
     */
    createRedirect(username: string, domain: string, from: string, to: string, type?: 'permanent' | 'temporary'): Promise<{
        success: boolean;
        domain: string;
        from: string;
        to: string;
        message?: string;
    }>;
    /**
     * Remove domain redirect
     */
    removeRedirect(username: string, domain: string, from: string): Promise<{
        success: boolean;
        domain: string;
        from: string;
        message?: string;
    }>;
    /**
     * Create email account for notifications
     */
    createEmailAccount(username: string, email: string, password: string): Promise<any>;
    /**
     * Backup user account with progress tracking
     */
    backupAccount(username: string, options?: {
        type?: 'full' | 'incremental';
        compression?: 'gzip' | 'bzip2';
        exclude?: string[];
        notification?: boolean;
    }): Promise<{
        success: boolean;
        backupName?: string;
        message?: string;
        estimatedTime?: number;
    }>;
    /**
     * List user backups with detailed information
     */
    listBackups(username: string): Promise<{
        success: boolean;
        backups?: Record<string, {
            size: number;
            date: string;
            type: string;
            status: 'complete' | 'incomplete' | 'corrupted';
        }>;
        totalSize?: number;
        count?: number;
        message?: string;
    }>;
    /**
     * Restore user account from backup with validation
     */
    restoreAccount(username: string, backup: string, options?: {
        validate?: boolean;
        force?: boolean;
        notification?: boolean;
    }): Promise<{
        success: boolean;
        message?: string;
        estimatedTime?: number;
    }>;
    /**
     * Get backup status (for async operations)
     */
    getBackupStatus(username: string, backupName: string): Promise<{
        success: boolean;
        status?: 'running' | 'completed' | 'failed';
        progress?: number;
        message?: string;
    }>;
    /**
     * List available packages
     */
    listPackages(): Promise<any>;
    /**
     * Get system information
     */
    getSystemInfo(): Promise<any>;
    /**
     * Add domain to hosting account with validation and advanced features
     */
    addDomain(username: string, domain: string, options?: {
        ssl?: boolean;
        redirects?: {
            from: string;
            to: string;
            type: 'permanent' | 'temporary';
        }[];
        aliases?: string[];
    }): Promise<{
        success: boolean;
        domain: string;
        ssl?: boolean;
        message?: string;
    }>;
    /**
     * Remove domain from hosting account with cleanup
     */
    removeDomain(username: string, domain: string, options?: {
        removeSSL?: boolean;
        removeBackups?: boolean;
    }): Promise<{
        success: boolean;
        domain: string;
        message?: string;
    }>;
    /**
     * Deletar conta de usuário no HestiaCP
     */
    deleteAccount(username: string): Promise<boolean>;
}
export {};
//# sourceMappingURL=HestiaCPService.d.ts.map