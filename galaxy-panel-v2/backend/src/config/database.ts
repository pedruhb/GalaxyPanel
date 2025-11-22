import mysql from 'mysql2/promise';
import { Logger } from '@/utils/logger';

export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  connectionLimit: number;
}

class Database {
  private static instance: Database;
  private pool: mysql.Pool | null = null;

  private constructor() {}

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  public async connect(config: DatabaseConfig): Promise<void> {
    try {
      this.pool = mysql.createPool({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
        connectionLimit: config.connectionLimit,
        timezone: '+00:00',
        dateStrings: true,
        supportBigNumbers: true,
        bigNumberStrings: true
      });

      // Test connection
      const connection = await this.pool.getConnection();
      await connection.ping();
      connection.release();

      Logger.info('Database connected successfully');
    } catch (error) {
      Logger.error('Database connection failed:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      Logger.info('Database disconnected');
    }
  }

  public getPool(): mysql.Pool {
    if (!this.pool) {
      throw new Error('Database not connected');
    }
    return this.pool;
  }

  public async query(sql: string, params?: any[]): Promise<any> {
    const pool = this.getPool();
    try {
      const [rows] = await pool.execute(sql, params);
      return rows;
    } catch (error) {
      Logger.error('Database query error:', error);
      throw error;
    }
  }

  public async transaction(callback: (connection: mysql.PoolConnection) => Promise<void>): Promise<void> {
    const pool = this.getPool();
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();
      await callback(connection);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      Logger.error('Transaction failed:', error);
      throw error;
    } finally {
      connection.release();
    }
  }
}

export default Database;
