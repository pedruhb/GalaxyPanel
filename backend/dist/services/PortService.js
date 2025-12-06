"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PortService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
class PortService {
    constructor() {
        this.db = database_1.default.getInstance();
    }
    /**
     * Obtém próxima porta TCP disponível
     */
    async getNextTcpPort() {
        try {
            const sql = 'SELECT tcp_port FROM servers ORDER BY tcp_port DESC LIMIT 1';
            const rows = await this.db.query(sql);
            const lastPort = rows.length > 0 ? rows[0].tcp_port : 3499;
            return lastPort + 3;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter próxima porta TCP:', error);
            return 3500;
        }
    }
    /**
     * Obtém próxima porta MUS disponível
     */
    async getNextMusPort() {
        try {
            const sql = 'SELECT mus_port FROM servers ORDER BY mus_port DESC LIMIT 1';
            const rows = await this.db.query(sql);
            const lastPort = rows.length > 0 ? rows[0].mus_port : 3500;
            return lastPort + 3;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter próxima porta MUS:', error);
            return 3501;
        }
    }
    /**
     * Obtém próxima porta Nitro disponível
     */
    async getNextNitroPort() {
        try {
            const sql = 'SELECT nitro_port FROM servers ORDER BY nitro_port DESC LIMIT 1';
            const rows = await this.db.query(sql);
            const lastPort = rows.length > 0 ? rows[0].nitro_port : 3501;
            return lastPort + 3;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter próxima porta Nitro:', error);
            return 3502;
        }
    }
}
exports.PortService = PortService;
//# sourceMappingURL=PortService.js.map