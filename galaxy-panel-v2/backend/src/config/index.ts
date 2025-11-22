import dotenv from 'dotenv';
import Database, { DatabaseConfig } from './database';

dotenv.config();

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

const config: AppConfig = {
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
    protocol: (process.env.HESTIA_PROTOCOL as 'http' | 'https') || 'https'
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
  logLevel: process.env.LOG_LEVEL || 'info',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:8080,http://localhost:3000').split(','),
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX || '100')
  }
};

export const databaseConfig: DatabaseConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'galaxy',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'galaxy_panel',
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10')
};

export { config };
export default config;
