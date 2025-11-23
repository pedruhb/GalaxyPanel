#!/usr/bin/env node
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const app_1 = __importDefault(require("./app"));
const config_1 = require("./config");
const logger_1 = require("./utils/logger");
// Capturar exceções não tratadas
process.on('uncaughtException', (error) => {
    logger_1.Logger.error('Exceção não tratada:', error);
    process.exit(1);
});
process.on('unhandledRejection', (reason, promise) => {
    logger_1.Logger.error('Promise rejeitada não tratada:', reason);
    process.exit(1);
});
// Capturar sinais de interrupção
process.on('SIGINT', () => {
    logger_1.Logger.info('Recebido SIGINT, encerrando graciosamente...');
    process.exit(0);
});
process.on('SIGTERM', () => {
    logger_1.Logger.info('Recebido SIGTERM, encerrando graciosamente...');
    process.exit(0);
});
// Inicializar aplicação
const app = new app_1.default();
const port = config_1.config.port || 3000;
// Iniciar servidor
app.listen(port).catch((error) => {
    logger_1.Logger.error('Erro fatal ao iniciar aplicação:', error);
    process.exit(1);
});
exports.default = app;
//# sourceMappingURL=index.js.map