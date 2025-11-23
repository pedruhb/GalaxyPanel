"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmulatorService = void 0;
const logger_1 = require("@/utils/logger");
const database_1 = __importDefault(require("@/config/database"));
const LinuxProcessService_1 = require("./LinuxProcessService");
const FileService_1 = require("./FileService");
const path_1 = __importDefault(require("path"));
const fs = __importStar(require("fs/promises"));
class EmulatorService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.linuxService = new LinuxProcessService_1.LinuxProcessService();
        this.fileService = new FileService_1.FileService();
    }
    /**
     * Cria uma nova instância de emulador
     */
    async createInstance(serverId, username) {
        try {
            logger_1.Logger.info(`Criando instância de emulador para servidor ${serverId}`);
            // Verifica se já existe
            const existing = await this.findByServerId(serverId);
            if (existing) {
                throw new Error('Instância de emulador já existe para este servidor');
            }
            // Cria diretório do emulador
            const emulatorDir = path_1.default.join(process.cwd(), 'emulators', username);
            await this.fileService.createDirectory(emulatorDir);
            const instance = {
                servidor_id: serverId,
                username,
                status: 'stopped',
                screen_name: `emu_${username}`,
                config_path: path_1.default.join(emulatorDir, 'config.ini'),
                log_file: path_1.default.join(emulatorDir, 'logging', 'debug.txt'),
                created_at: new Date(),
                updated_at: new Date()
            };
            // Insere no banco
            const sql = `
        INSERT INTO emulator_instances
        (servidor_id, username, status, screen_name, config_path, log_file, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
            const result = await this.db.query(sql, [
                instance.servidor_id,
                instance.username,
                instance.status,
                instance.screen_name,
                instance.config_path,
                instance.log_file,
                instance.created_at,
                instance.updated_at
            ]);
            instance.id = result.insertId;
            logger_1.Logger.info(`Instância de emulador criada: ${instance.id}`);
            return instance;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar instância de emulador:', error);
            throw error;
        }
    }
    /**
     * Copia arquivos base do emulador
     */
    async copyEmulatorFiles(instance, basePath) {
        try {
            logger_1.Logger.info(`Copiando arquivos base para ${instance.username}`);
            const emulatorDir = path_1.default.dirname(instance.config_path);
            // Arquivos essenciais
            const essentialFiles = [
                'Habbo.jar',
                'allandesign.ini',
                'Arcturus.exe',
                'run.bat'
            ];
            for (const file of essentialFiles) {
                const source = path_1.default.join(basePath, file);
                const dest = path_1.default.join(emulatorDir, file);
                if (await this.fileService.exists(source)) {
                    await this.fileService.copy(source, dest);
                }
            }
            // Copia plugins
            const pluginsSource = path_1.default.join(basePath, 'plugins');
            const pluginsDest = path_1.default.join(emulatorDir, 'plugins');
            if (await this.fileService.exists(pluginsSource)) {
                await this.fileService.createDirectory(pluginsDest);
                const pluginFiles = await this.fileService.listDirectory(pluginsSource);
                for (const file of pluginFiles) {
                    const source = path_1.default.join(pluginsSource, file);
                    const dest = path_1.default.join(pluginsDest, file);
                    await this.fileService.copy(source, dest);
                }
            }
            // Copia SSL se existir
            const sslSource = path_1.default.join(basePath, 'ssl');
            const sslDest = path_1.default.join(emulatorDir, 'ssl');
            if (await this.fileService.exists(sslSource)) {
                await this.fileService.createDirectory(sslDest);
                const sslFiles = await this.fileService.listDirectory(sslSource);
                for (const file of sslFiles) {
                    const source = path_1.default.join(sslSource, file);
                    const dest = path_1.default.join(sslDest, file);
                    await this.fileService.copy(source, dest);
                }
            }
            logger_1.Logger.info(`Arquivos base copiados para ${instance.username}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao copiar arquivos base para ${instance.username}:`, error);
            return false;
        }
    }
    /**
     * Gera configuração do emulador
     */
    async generateConfig(instance) {
        try {
            logger_1.Logger.info(`Gerando configuração para ${instance.username}`);
            // Busca dados do servidor
            const serverSql = `
        SELECT s.*, p.espaco
        FROM servidores s, planos p
        WHERE p.id = s.plano AND s.id = ?
      `;
            const serverRows = await this.db.query(serverSql, [instance.servidor_id]);
            const server = serverRows[0];
            if (!server) {
                throw new Error('Servidor não encontrado');
            }
            const config = {
                database: {
                    host: process.env.DB_HOST || 'localhost',
                    port: parseInt(process.env.DB_PORT || '3306'),
                    name: `${server.usuario}_h`,
                    username: `${server.usuario}_h`,
                    password: server.senha
                },
                game: {
                    host: process.env.EMULATOR_IP || '0.0.0.0',
                    port: server.porta_tcp,
                    maxConnections: 1000
                },
                mus: {
                    host: process.env.EMULATOR_IP || '0.0.0.0',
                    port: server.porta_mus
                },
                nitro: {
                    host: process.env.EMULATOR_IP || '0.0.0.0',
                    port: server.porta_nitro
                }
            };
            const configContent = this.buildConfigFile(config);
            // Escreve arquivo de configuração
            await fs.writeFile(instance.config_path, configContent, 'utf8');
            // Atualiza porta Nitro no banco do hotel
            await this.updateNitroPort(server.id, server.porta_nitro);
            logger_1.Logger.info(`Configuração gerada para ${instance.username}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao gerar configuração para ${instance.username}:`, error);
            return false;
        }
    }
    /**
     * Inicia o emulador
     */
    async startEmulator(instance) {
        try {
            logger_1.Logger.info(`Iniciando emulador para ${instance.username}`);
            await this.updateStatus(instance.id, 'starting');
            const emulatorDir = path_1.default.dirname(instance.config_path);
            const javaCommand = `java -Dfile.encoding=UTF-8 -jar Habbo.jar`;
            const success = await this.linuxService.startScreenSession(instance.screen_name, javaCommand, emulatorDir);
            if (success) {
                await this.updateStatus(instance.id, 'running');
                await this.updateStartedAt(instance.id);
                logger_1.Logger.info(`Emulador iniciado para ${instance.username}`);
                return true;
            }
            else {
                await this.updateStatus(instance.id, 'error', 'Falha ao iniciar');
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao iniciar emulador para ${instance.username}:`, error);
            await this.updateStatus(instance.id, 'error', error.message);
            return false;
        }
    }
    /**
     * Para o emulador
     */
    async stopEmulator(instance) {
        try {
            logger_1.Logger.info(`Parando emulador para ${instance.username}`);
            await this.updateStatus(instance.id, 'stopping');
            const success = await this.linuxService.stopScreenSession(instance.screen_name);
            if (success) {
                await this.updateStatus(instance.id, 'stopped');
                await this.updateStoppedAt(instance.id);
                logger_1.Logger.info(`Emulador parado para ${instance.username}`);
                return true;
            }
            else {
                await this.updateStatus(instance.id, 'error', 'Falha ao parar');
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao parar emulador para ${instance.username}:`, error);
            await this.updateStatus(instance.id, 'error', error.message);
            return false;
        }
    }
    /**
     * Reinicia o emulador
     */
    async restartEmulator(instance) {
        const stopped = await this.stopEmulator(instance);
        if (!stopped) {
            return false;
        }
        // Pequena pausa
        await new Promise(resolve => setTimeout(resolve, 2000));
        return await this.startEmulator(instance);
    }
    /**
     * Obtém status do emulador
     */
    async getStatus(instance) {
        const sessionExists = await this.linuxService.screenSessionExists(instance.screen_name);
        if (!sessionExists) {
            if (instance.status !== 'stopped') {
                await this.updateStatus(instance.id, 'stopped');
            }
            return 'stopped';
        }
        return instance.status;
    }
    /**
     * Obtém logs do emulador
     */
    async getLogs(instance, lines = 100) {
        try {
            return await this.linuxService.getScreenOutput(instance.screen_name, lines);
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao obter logs de ${instance.username}:`, error);
            return '';
        }
    }
    /**
     * Envia comando para o emulador
     */
    async sendCommand(instance, command) {
        try {
            return await this.linuxService.sendCommandToScreen(instance.screen_name, command);
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao enviar comando para ${instance.username}:`, error);
            return false;
        }
    }
    /**
     * Lista plugins do emulador
     */
    async listPlugins(instance) {
        try {
            return await this.fileService.listDirectory(path_1.default.join(emulatorDir, 'plugins'));
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao listar plugins de ${instance.username}:`, error);
            return [];
        }
    }
    /**
     * Remove instância de emulador
     */
    async removeInstance(instance) {
        try {
            logger_1.Logger.info(`Removendo instância de emulador para ${instance.username}`);
            // Para o emulador se estiver rodando
            if (instance.status === 'running') {
                await this.stopEmulator(instance);
            }
            // Remove arquivos
            const emulatorDir = path_1.default.dirname(instance.config_path);
            await this.fileService.removeDirectory(emulatorDir);
            // Remove do banco
            const sql = 'DELETE FROM emulator_instances WHERE id = ?';
            await this.db.query(sql, [instance.id]);
            logger_1.Logger.info(`Instância de emulador removida: ${instance.username}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao remover instância de emulador ${instance.username}:`, error);
            return false;
        }
    }
    /**
     * Busca instância por servidor ID
     */
    async findByServerId(serverId) {
        try {
            const sql = 'SELECT * FROM emulator_instances WHERE servidor_id = ?';
            const rows = await this.db.query(sql, [serverId]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                servidor_id: row.servidor_id,
                username: row.username,
                status: row.status,
                screen_name: row.screen_name,
                config_path: row.config_path,
                log_file: row.log_file,
                pid: row.pid,
                started_at: row.started_at ? new Date(row.started_at) : undefined,
                stopped_at: row.stopped_at ? new Date(row.stopped_at) : undefined,
                last_error: row.last_error,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar instância por servidor ID:', error);
            return null;
        }
    }
    /**
     * Lista todas as instâncias
     */
    async findAll() {
        try {
            const sql = 'SELECT * FROM emulator_instances ORDER BY created_at DESC';
            const rows = await this.db.query(sql);
            return rows.map(row => ({
                id: row.id,
                servidor_id: row.servidor_id,
                username: row.username,
                status: row.status,
                screen_name: row.screen_name,
                config_path: row.config_path,
                log_file: row.log_file,
                pid: row.pid,
                started_at: row.started_at ? new Date(row.started_at) : undefined,
                stopped_at: row.stopped_at ? new Date(row.stopped_at) : undefined,
                last_error: row.last_error,
                created_at: new Date(row.created_at),
                updated_at: new Date(row.updated_at)
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar instâncias:', error);
            return [];
        }
    }
    /**
     * Atualiza status da instância
     */
    async updateStatus(id, status, error) {
        const sql = 'UPDATE emulator_instances SET status = ?, last_error = ?, updated_at = NOW() WHERE id = ?';
        await this.db.query(sql, [status, error || null, id]);
    }
    /**
     * Atualiza data de início
     */
    async updateStartedAt(id) {
        const sql = 'UPDATE emulator_instances SET started_at = NOW() WHERE id = ?';
        await this.db.query(sql, [id]);
    }
    /**
     * Atualiza data de parada
     */
    async updateStoppedAt(id) {
        const sql = 'UPDATE emulator_instances SET stopped_at = NOW() WHERE id = ?';
        await this.db.query(sql, [id]);
    }
    /**
     * Atualiza porta Nitro no banco do hotel
     */
    async updateNitroPort(serverId, nitroPort) {
        try {
            // Busca dados do servidor para conectar no banco do hotel
            const serverSql = 'SELECT usuario, senha FROM servidores WHERE id = ?';
            const serverRows = await this.db.query(serverSql, [serverId]);
            const server = serverRows[0];
            if (!server) {
                return;
            }
            // Conecta no banco do hotel e atualiza
            const hotelDbConfig = {
                host: process.env.DB_HOST || 'localhost',
                user: `${server.usuario}_h`,
                password: server.senha,
                database: `${server.usuario}_h`
            };
            const mysql = require('mysql2/promise');
            const connection = await mysql.createConnection(hotelDbConfig);
            const updateSql = "UPDATE emulator_settings SET `value` = ? WHERE `key` = 'ws.nitro.port'";
            await connection.execute(updateSql, [nitroPort.toString()]);
            await connection.end();
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar porta Nitro:', error);
        }
    }
    /**
     * Constrói arquivo de configuração
     */
    buildConfigFile(config) {
        return `#Database Configuration
db.hostname=${config.database.host}
db.port=${config.database.port}
db.database=${config.database.name}
db.username=${config.database.username}
db.password=${config.database.password}
db.params=
db.pool.minsize=25
db.pool.maxsize=100

#Game Configuration
game.host=${config.game.host}
game.port=${config.game.port}

#RCON Configuration
rcon.host=${config.mus.host}
rcon.port=${config.mus.port}
rcon.allowed=${config.mus.host}

#Encryption
enc.enabled=true
enc.e=3
enc.n=86851dd364d5c5cece3c883171cc6ddc5760779b992482bd1e20dd296888df91b33b936a7b93f06d29e8870f703a216257dec7c81de0058fea4cc5116f75e6efc4e9113513e45357dc3fd43d4efab5963ef178b78bd61e81a14c603b24c8bcce0a12230b320045498edc29282ff0603bc7b7dae8fc1b05b52b2f301a9dc783b7
enc.d=59ae13e243392e89ded305764bdd9e92e4eafa67bb6dac7e1415e8c645b0950bccd26246fd0d4af37145af5fa026c0ec3a94853013eaae5ff1888360f4f9449ee023762ec195dff3f30ca0b08b8c947e3859877b5d7dced5c8715c58b53740b84e11fbc71349a27c31745fcefeeea57cff291099205e230e0c7c27e8e1c0512b`;
    }
}
exports.EmulatorService = EmulatorService;
//# sourceMappingURL=EmulatorService.js.map