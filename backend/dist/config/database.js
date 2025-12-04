"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const promise_1 = __importDefault(require("mysql2/promise"));
class Database {
    constructor() {
        this.pool = null;
    }
    static getInstance() {
        if (!Database.instance) {
            Database.instance = new Database();
        }
        return Database.instance;
    }
    async connect(config) {
        try {
            this.pool = promise_1.default.createPool({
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
        }
        catch (error) {
            console.error('Database connection failed:', error);
            throw error;
        }
    }
    async disconnect() {
        if (this.pool) {
            await this.pool.end();
            this.pool = null;
            console.log('Database disconnected');
        }
    }
    getPool() {
        if (!this.pool) {
            throw new Error('Database not connected');
        }
        return this.pool;
    }
    async query(sql, params, database) {
        const pool = this.getPool();
        let connection = null;
        try {
            connection = await pool.getConnection();
            // Se especificar um banco de dados, use-o
            if (database) {
                await connection.query(`USE \`${database}\``);
            }
            const [rows] = await connection.execute(sql, params);
            return rows;
        }
        catch (error) {
            console.error('Database query error:', error);
            throw error;
        }
        finally {
            if (connection) {
                connection.release();
            }
        }
    }
    async queryOnDatabase(database, sql, params) {
        return this.query(sql, params, database);
    }
    async transaction(callback) {
        const pool = this.getPool();
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();
            await callback(connection);
            await connection.commit();
        }
        catch (error) {
            await connection.rollback();
            console.error('Transaction failed:', error);
            throw error;
        }
        finally {
            connection.release();
        }
    }
}
exports.default = Database;
//# sourceMappingURL=database.js.map