"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Logger = void 0;
const winston_1 = __importDefault(require("winston"));
const path_1 = __importDefault(require("path"));
// Definir níveis de log
const levels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
};
// Definir cores para os níveis
const colors = {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'white',
};
// Adicionar cores ao winston
winston_1.default.addColors(colors);
// Definir formato do log
const format = winston_1.default.format.combine(
// Adicionar timestamp
winston_1.default.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }), 
// Adicionar cores
winston_1.default.format.colorize({ all: true }), 
// Definir formato
winston_1.default.format.printf((info) => `${info.timestamp} ${info.level}: ${info.message}`));
// Definir transportes (destinos) dos logs
const transports = [
    // Console log para desenvolvimento
    new winston_1.default.transports.Console(),
    // Arquivo para todos os logs
    new winston_1.default.transports.File({
        filename: path_1.default.join(process.cwd(), 'logs', 'all.log'),
    }),
    // Arquivo separado para erros
    new winston_1.default.transports.File({
        filename: path_1.default.join(process.cwd(), 'logs', 'error.log'),
        level: 'error',
    }),
    // Arquivo para logs HTTP
    new winston_1.default.transports.File({
        filename: path_1.default.join(process.cwd(), 'logs', 'http.log'),
        level: 'http',
    }),
];
// Criar logger
const Logger = winston_1.default.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    levels,
    format,
    transports,
});
exports.Logger = Logger;
exports.default = Logger;
//# sourceMappingURL=logger.js.map