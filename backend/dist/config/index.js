"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = exports.rootDatabaseConfig = exports.databaseConfig = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const config = {
    port: parseInt(process.env.PORT || '3000'),
    host: process.env.HOST || 'localhost',
    jwtSecret: process.env.JWT_SECRET || 'your-secret-key',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12'),
    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD
    },
    hestiaCP: {
        host: process.env.HESTIA_HOST || 'localhost',
        port: parseInt(process.env.HESTIA_PORT || '8083'),
        username: process.env.HESTIA_USERNAME || 'admin',
        password: process.env.HESTIA_PASSWORD || '',
        protocol: process.env.HESTIA_PROTOCOL || 'https'
    },
    whmcs: {
        url: process.env.WHMCS_URL || '',
        username: process.env.WHMCS_USERNAME || '',
        password: process.env.WHMCS_PASSWORD || '',
        identifier: process.env.WHMCS_IDENTIFIER || '',
        secret: process.env.WHMCS_SECRET || ''
    },
    uploadPath: process.env.UPLOAD_PATH || './uploads',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
    allowedFileTypes: (process.env.ALLOWED_FILE_TYPES || 'jpg,jpeg,png,gif,pdf,zip,tar.gz').split(','),
    badges: {
        uploadPath: process.env.BADGES_UPLOAD_PATH || './uploads/badges',
        maxFileSize: parseInt(process.env.BADGES_MAX_FILE_SIZE || '1048576'), // 1MB
        allowedExtensions: ['gif'], // Apenas GIF é permitido
        enableVirusScan: process.env.BADGES_ENABLE_VIRUS_SCAN !== 'false',
        enableDuplicateCheck: process.env.BADGES_ENABLE_DUPLICATE_CHECK !== 'false'
    },
    database: {
        uploadPath: process.env.DATABASE_RELEASES_DIR || './uploads/database-releases',
        maxFileSize: parseInt(process.env.DATABASE_MAX_FILE_SIZE || '52428800'), // 50MB
    },
    logLevel: process.env.LOG_LEVEL || 'info',
    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
        max: parseInt(process.env.RATE_LIMIT_MAX || '100')
    }
};
exports.config = config;
exports.databaseConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'galaxypanel',
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10')
};
// Configuração para conexão root (acesso a todos os bancos)
exports.rootDatabaseConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_ROOT_USER || 'root',
    password: process.env.DB_ROOT_PASSWORD || '',
    database: undefined, // Sem banco padrão - usaremos USE dinamicamente
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10')
};
exports.default = config;
//# sourceMappingURL=index.js.map