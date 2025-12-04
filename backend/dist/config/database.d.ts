import mysql from 'mysql2/promise';
export interface DatabaseConfig {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
    connectionLimit: number;
}
declare class Database {
    private static instance;
    private pool;
    private constructor();
    static getInstance(): Database;
    connect(config: DatabaseConfig): Promise<void>;
    disconnect(): Promise<void>;
    getPool(): mysql.Pool;
    query(sql: string, params?: any[], database?: string): Promise<any>;
    queryOnDatabase(database: string, sql: string, params?: any[]): Promise<any>;
    transaction(callback: (connection: mysql.PoolConnection) => Promise<void>): Promise<void>;
}
export default Database;
//# sourceMappingURL=database.d.ts.map