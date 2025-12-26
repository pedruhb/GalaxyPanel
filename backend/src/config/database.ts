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
  // Pool dedicado para o painel - sempre conectado ao banco do painel
  private panelPool: mysql.Pool | null = null;
  // Pool genérico para hotéis - pode alternar entre diferentes bancos
  private hotelPool: mysql.Pool | null = null;
  private panelDatabase: string;

  private constructor() {
    this.panelDatabase = process.env.DB_PANEL_DATABASE || 'galaxy_panel';
  }

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  public async connect(config: DatabaseConfig): Promise<void> {
    try {
      // Pool do painel - sempre conectado ao banco do painel
      this.panelPool = mysql.createPool({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database, // Banco do painel
        connectionLimit: Math.max(5, Math.floor(config.connectionLimit * 0.6)), // 60% das conexões para o painel
        timezone: '+00:00',
        dateStrings: true,
        supportBigNumbers: true,
        bigNumberStrings: true
      });

      // Pool de hotéis - sem database padrão, usa USE quando necessário
      this.hotelPool = mysql.createPool({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        // Não define database padrão - será especificado via USE quando necessário
        connectionLimit: Math.max(5, Math.floor(config.connectionLimit * 0.4)), // 40% das conexões para hotéis
        timezone: '+00:00',
        dateStrings: true,
        supportBigNumbers: true,
        bigNumberStrings: true
      });

      // Test panel connection
      const panelConnection = await this.panelPool.getConnection();
      await panelConnection.ping();
      panelConnection.release();

      // Test hotel connection
      const hotelConnection = await this.hotelPool.getConnection();
      await hotelConnection.ping();
      hotelConnection.release();

      console.log('Database connected successfully (Panel + Hotel pools)');
    } catch (error) {
      console.error('Database connection failed:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    if (this.panelPool) {
      await this.panelPool.end();
      this.panelPool = null;
    }
    if (this.hotelPool) {
      await this.hotelPool.end();
      this.hotelPool = null;
    }
    console.log('Database disconnected');
  }

  public getPanelPool(): mysql.Pool {
    if (!this.panelPool) {
      throw new Error('Panel database pool not connected');
    }
    return this.panelPool;
  }

  public getHotelPool(): mysql.Pool {
    if (!this.hotelPool) {
      throw new Error('Hotel database pool not connected');
    }
    return this.hotelPool;
  }

  /**
   * Converte undefined para null nos parâmetros (MySQL não aceita undefined)
   */
  private sanitizeParams(params?: any[]): any[] {
    if (!params) return [];
    return params.map(param => param === undefined ? null : param);
  }

  /**
   * Query no banco do painel - sempre usa o pool do painel
   * Thread-safe: cada conexão do pool mantém seu próprio contexto
   */
  public async queryPanel(sql: string, params?: any[]): Promise<any> {
    const pool = this.getPanelPool();
    let connection: mysql.PoolConnection | null = null;

    try {
      connection = await pool.getConnection();
      // Não precisa de USE - o pool já está conectado ao banco do painel
      const sanitizedParams = this.sanitizeParams(params);
      const [rows] = await connection.execute(sql, sanitizedParams);
      return rows;
    } catch (error) {
      console.error('Panel database query error:', error);
      throw error;
    } finally {
      if (connection) {
        connection.release();
      }
    }
  }

  /**
   * Query em banco de hotel - usa o pool de hotéis
   * Thread-safe: cada conexão do pool mantém seu próprio contexto
   */
  public async queryHotel(database: string, sql: string, params?: any[]): Promise<any> {
    const pool = this.getHotelPool();
    let connection: mysql.PoolConnection | null = null;

    try {
      connection = await pool.getConnection();
      // Usa o banco especificado - cada conexão tem seu próprio contexto
      await connection.query(`USE \`${database}\``);
      const sanitizedParams = this.sanitizeParams(params);
      const [rows] = await connection.execute(sql, sanitizedParams);
      return rows;
    } catch (error) {
      console.error(`Hotel database query error (${database}):`, error);
      throw error;
    } finally {
      if (connection) {
        connection.release();
      }
    }
  }

  /**
   * Query em banco específico - wrapper para facilitar uso
   */
  public async queryOnDatabase(database: string, sql: string, params?: any[]): Promise<any> {
    if (database === this.panelDatabase) {
      return this.queryPanel(sql, params);
    }
    return this.queryHotel(database, sql, params);
  }

  /**
   * Remove um banco de dados do hotel (DROP DATABASE)
   * Não pode ser executado dentro de um banco específico
   */
  public async dropHotelDatabase(databaseName: string): Promise<void> {
    const pool = this.getHotelPool();
    let connection: mysql.PoolConnection | null = null;

    try {
      connection = await pool.getConnection();
      // DROP DATABASE não pode usar parâmetros, precisa escapar manualmente
      const escapedName = databaseName.replace(/`/g, '``');
      await connection.query(`DROP DATABASE IF EXISTS \`${escapedName}\``);
    } catch (error) {
      console.error(`Error dropping hotel database (${databaseName}):`, error);
      throw error;
    } finally {
      if (connection) {
        connection.release();
      }
    }
  }

  /**
   * Transação no banco do painel
   */
  public async transactionPanel(callback: (connection: mysql.PoolConnection) => Promise<void>): Promise<void> {
    const pool = this.getPanelPool();
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();
      await callback(connection);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      console.error('Panel transaction failed:', error);
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Transação em banco de hotel
   */
  public async transactionHotel(database: string, callback: (connection: mysql.PoolConnection) => Promise<void>): Promise<void> {
    const pool = this.getHotelPool();
    const connection = await pool.getConnection();

    try {
      await connection.query(`USE \`${database}\``);
      await connection.beginTransaction();
      await callback(connection);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      console.error(`Hotel transaction failed (${database}):`, error);
      throw error;
    } finally {
      connection.release();
    }
  }

}

export default Database;
