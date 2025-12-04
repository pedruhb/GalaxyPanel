import { DatabaseConfig } from './database';
export interface AppConfig {
    port: number;
    host: string;
    jwtSecret: string;
    jwtExpiresIn: string;
    bcryptRounds: number;
    NODE_ENV?: string;
    monitoring?: {
        enabled?: boolean;
        metricsInterval?: number;
    };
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
    badges: {
        uploadPath: string;
        maxFileSize: number;
        allowedExtensions: string[];
        enableVirusScan: boolean;
        enableDuplicateCheck: boolean;
        enableImageValidation?: boolean;
        enableDimensionCheck?: boolean;
        maxWidth?: number;
        maxHeight?: number;
    };
    database: {
        uploadPath: string;
        maxFileSize: number;
    };
    logLevel: string;
    rateLimit: {
        windowMs: number;
        max: number;
    };
    backup?: {
        enabled?: boolean;
        schedule?: string;
        retention?: number;
        remote?: string;
        encryption?: string;
    };
    passwordHash?: {
        algorithm?: string;
        saltRounds?: number;
    };
    pluginSecurity?: {
        enableVirusScan?: boolean;
        enableSignatureCheck?: boolean;
        enableSandbox?: boolean;
        maxFileSize?: number;
        allowedExtensions?: string[];
        clamavSocket?: string;
        clamavHost?: string;
        clamavPort?: number;
        enableContentValidation?: boolean;
        enableMetadataExtraction?: boolean;
    };
}
declare const config: AppConfig;
export declare const databaseConfig: DatabaseConfig;
export declare const rootDatabaseConfig: DatabaseConfig;
export { config };
export default config;
//# sourceMappingURL=index.d.ts.map