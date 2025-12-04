import mysql from 'mysql2/promise';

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

      console.log('Database connected successfully');
    } catch (error) {
      console.error('Database connection failed:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      console.log('Database disconnected');
    }
  }

  public getPool(): mysql.Pool {
    if (!this.pool) {
      throw new Error('Database not connected');
    }
    return this.pool;
  }

  public async query(sql: string, params?: any[], database?: string): Promise<any> {
    const pool = this.getPool();
    let connection: mysql.PoolConnection | null = null;

    try {
      connection = await pool.getConnection();

      // Se especificar um banco de dados, use-o
      if (database) {
        await connection.query(`USE \`${database}\``);
      }

      const [rows] = await connection.execute(sql, params);
      return rows;
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    } finally {
      if (connection) {
        connection.release();
      }
    }
  }

  public async queryOnDatabase(database: string, sql: string, params?: any[]): Promise<any> {
    return this.query(sql, params, database);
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
      console.error('Transaction failed:', error);
      throw error;
    } finally {
      connection.release();
    }
  }
}

export default Database;
