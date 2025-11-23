import { DatabaseConfig } from './database';
export interface AppConfig {
    port: number;
    host: string;
    jwtSecret: string;
    jwtExpiresIn: string;
    bcryptRounds: number;
    redis: {
        host: string;
        port: number;
        password?: string;
    };
    hestiaCP: {
        host: string;
        port: number;
        username: string;
        password: string;
        protocol: 'http' | 'https';
    };
    whmcs: {
        url: string;
        username: string;
        password: string;
        identifier: string;
        secret: string;
    };
    uploadPath: string;
    maxFileSize: number;
    allowedFileTypes: string[];
    logLevel: string;
    corsOrigins: string[];
    rateLimit: {
        windowMs: number;
        max: number;
    };
}
declare const config: AppConfig;
export declare const databaseConfig: DatabaseConfig;
export { config };
export default config;
//# sourceMappingURL=index.d.ts.map