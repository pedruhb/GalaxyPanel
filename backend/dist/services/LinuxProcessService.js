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
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinuxProcessService = void 0;
const logger_1 = require("../utils/logger");
const child_process_1 = require("child_process");
const util_1 = require("util");
const fs = __importStar(require("fs/promises"));
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class LinuxProcessService {
    /**
     * Executa um comando no sistema Linux
     */
    async executeCommand(command, options = {}) {
        try {
            const { stdout, stderr } = await execAsync(command, {
                cwd: options.cwd,
                timeout: options.timeout || 30000,
                maxBuffer: 1024 * 1024 * 10 // 10MB buffer
            });
            return {
                stdout: stdout.toString(),
                stderr: stderr.toString(),
                code: 0
            };
        }
        catch (error) {
            return {
                stdout: error.stdout?.toString() || '',
                stderr: error.stderr?.toString() || error.message,
                code: error.code || 1
            };
        }
    }
    /**
     * Inicia um processo em background usando screen
     */
    async startScreenSession(name, command, workingDir) {
        try {
            logger_1.Logger.info(`Iniciando screen session: ${name}`);
            const screenCommand = workingDir
                ? `screen -dmS ${name} bash -c "cd ${workingDir} && ${command}"`
                : `screen -dmS ${name} ${command}`;
            const result = await this.executeCommand(screenCommand);
            if (result.code === 0) {
                logger_1.Logger.info(`Screen session iniciado: ${name}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao iniciar screen session ${name}:`, result.stderr);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao iniciar screen session ${name}:`, error);
            return false;
        }
    }
    /**
     * Para uma screen session
     */
    async stopScreenSession(name) {
        try {
            logger_1.Logger.info(`Parando screen session: ${name}`);
            const result = await this.executeCommand(`screen -S ${name} -X quit`);
            if (result.code === 0) {
                logger_1.Logger.info(`Screen session parado: ${name}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao parar screen session ${name}:`, result.stderr);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao parar screen session ${name}:`, error);
            return false;
        }
    }
    /**
     * Lista todas as screen sessions
     */
    async listScreenSessions() {
        try {
            const result = await this.executeCommand('screen -list');
            if (result.code !== 0) {
                logger_1.Logger.error('Erro ao listar screen sessions:', result.stderr);
                return [];
            }
            const sessions = [];
            const lines = result.stdout.split('\n');
            for (const line of lines) {
                // Exemplo de linha: "12345.session_name	(Detached)"
                const match = line.match(/(\d+)\.([^\s]+)\s+\(([^)]+)\)/);
                if (match) {
                    const [, pid, name, status] = match;
                    sessions.push({
                        name,
                        pid: parseInt(pid),
                        status: status.toLowerCase(),
                        created: new Date() // Aproximado
                    });
                }
            }
            return sessions;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar screen sessions:', error);
            return [];
        }
    }
    /**
     * Verifica se uma screen session existe
     */
    async screenSessionExists(name) {
        const sessions = await this.listScreenSessions();
        return sessions.some(session => session.name === name);
    }
    /**
     * Obtém informações de uma screen session
     */
    async getScreenSessionInfo(name) {
        const sessions = await this.listScreenSessions();
        return sessions.find(session => session.name === name) || null;
    }
    /**
     * Envia comando para uma screen session
     */
    async sendCommandToScreen(name, command) {
        try {
            logger_1.Logger.info(`Enviando comando para screen ${name}: ${command}`);
            // Primeiro, obtém o PID da screen session
            const session = await this.getScreenSessionInfo(name);
            if (!session) {
                logger_1.Logger.error(`Screen session não encontrada: ${name}`);
                return false;
            }
            // Envia comando usando screen -S name -X stuff
            const screenCommand = `screen -S ${name} -X stuff $'${command}\\n'`;
            const result = await this.executeCommand(screenCommand);
            if (result.code === 0) {
                logger_1.Logger.info(`Comando enviado para screen ${name}: ${command}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao enviar comando para screen ${name}:`, result.stderr);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao enviar comando para screen ${name}:`, error);
            return false;
        }
    }
    /**
     * Obtém saída de uma screen session
     */
    async getScreenOutput(name, lines = 50) {
        try {
            const result = await this.executeCommand(`screen -S ${name} -X hardcopy /tmp/screen_${name}.log`);
            if (result.code === 0) {
                try {
                    const logContent = await fs.readFile(`/tmp/screen_${name}.log`, 'utf8');
                    // Remove arquivo temporário
                    await fs.unlink(`/tmp/screen_${name}.log`).catch(() => { });
                    // Retorna últimas linhas
                    const allLines = logContent.split('\n');
                    return allLines.slice(-lines).join('\n');
                }
                catch (fileError) {
                    logger_1.Logger.error('Erro ao ler arquivo de log:', fileError);
                    return '';
                }
            }
            else {
                logger_1.Logger.error(`Erro ao obter output da screen ${name}:`, result.stderr);
                return '';
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao obter output da screen ${name}:`, error);
            return '';
        }
    }
    /**
     * Lista processos em execução
     */
    async listProcesses() {
        try {
            const result = await this.executeCommand('ps aux --no-headers');
            if (result.code !== 0) {
                logger_1.Logger.error('Erro ao listar processos:', result.stderr);
                return [];
            }
            const processes = [];
            const lines = result.stdout.split('\n').filter(line => line.trim());
            for (const line of lines) {
                const parts = line.trim().split(/\s+/);
                if (parts.length >= 11) {
                    const [, pid, cpu, memory, , , , , , , name] = parts;
                    processes.push({
                        pid: parseInt(pid),
                        name,
                        status: 'running',
                        cpu: parseFloat(cpu),
                        memory: parseFloat(memory)
                    });
                }
            }
            return processes;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar processos:', error);
            return [];
        }
    }
    /**
     * Mata um processo pelo PID
     */
    async killProcess(pid) {
        try {
            logger_1.Logger.info(`Matando processo: ${pid}`);
            const result = await this.executeCommand(`kill -9 ${pid}`);
            if (result.code === 0) {
                logger_1.Logger.info(`Processo morto: ${pid}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao matar processo ${pid}:`, result.stderr);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao matar processo ${pid}:`, error);
            return false;
        }
    }
    /**
     * Verifica se um processo está em execução
     */
    async isProcessRunning(pid) {
        try {
            const result = await this.executeCommand(`ps -p ${pid} --no-headers`);
            return result.code === 0 && result.stdout.trim() !== '';
        }
        catch (error) {
            return false;
        }
    }
    /**
     * Obtém uso de CPU e memória do sistema
     */
    async getSystemUsage() {
        try {
            // CPU usage
            const cpuResult = await this.executeCommand('top -bn1 | grep "Cpu(s)" | sed "s/.*, *\\([0-9.]*\\)%* id.*/\\1/" | awk \'{print 100 - $1}\'');
            const cpu = cpuResult.code === 0 ? parseFloat(cpuResult.stdout.trim()) : 0;
            // Memory usage
            const memResult = await this.executeCommand('free | grep Mem');
            const memParts = memResult.stdout.trim().split(/\s+/);
            const total = parseInt(memParts[1]) / 1024 / 1024; // GB
            const used = parseInt(memParts[2]) / 1024 / 1024; // GB
            const percentage = (used / total) * 100;
            return {
                cpu,
                memory: {
                    used: Math.round(used * 100) / 100,
                    total: Math.round(total * 100) / 100,
                    percentage: Math.round(percentage * 100) / 100
                }
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter uso do sistema:', error);
            return {
                cpu: 0,
                memory: { used: 0, total: 0, percentage: 0 }
            };
        }
    }
    /**
     * Obtém uso de disco
     */
    async getDiskUsage() {
        try {
            const result = await this.executeCommand('df -h | grep "^/dev"');
            if (result.code !== 0) {
                return [];
            }
            const disks = [];
            const lines = result.stdout.split('\n').filter(line => line.trim());
            for (const line of lines) {
                const parts = line.split(/\s+/);
                if (parts.length >= 6) {
                    const [, size, used, available, percentage, path] = parts;
                    disks.push({
                        path,
                        used: this.parseSize(used),
                        available: this.parseSize(available),
                        percentage: parseInt(percentage.replace('%', ''))
                    });
                }
            }
            return disks;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter uso de disco:', error);
            return [];
        }
    }
    /**
     * Faz backup de arquivo/diretório
     */
    async createBackup(source, destination) {
        try {
            logger_1.Logger.info(`Criando backup de ${source} para ${destination}`);
            const result = await this.executeCommand(`tar -czf "${destination}" "${source}"`);
            if (result.code === 0) {
                logger_1.Logger.info(`Backup criado: ${destination}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao criar backup:`, result.stderr);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao criar backup:`, error);
            return false;
        }
    }
    /**
     * Restaura backup
     */
    async restoreBackup(backupPath, destination) {
        try {
            logger_1.Logger.info(`Restaurando backup ${backupPath} para ${destination}`);
            // Cria diretório de destino se não existir
            await this.executeCommand(`mkdir -p "${destination}"`);
            const result = await this.executeCommand(`tar -xzf "${backupPath}" -C "${destination}"`);
            if (result.code === 0) {
                logger_1.Logger.info(`Backup restaurado: ${destination}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao restaurar backup:`, result.stderr);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao restaurar backup:`, error);
            return false;
        }
    }
    /**
     * Verifica se um comando existe no sistema
     */
    async commandExists(command) {
        try {
            const result = await this.executeCommand(`which ${command}`);
            return result.code === 0;
        }
        catch (error) {
            return false;
        }
    }
    /**
     * Obtém versão do Java instalado
     */
    async getJavaVersion() {
        try {
            const result = await this.executeCommand('java -version 2>&1 | head -n 1');
            return result.code === 0 ? result.stderr.trim() : null;
        }
        catch (error) {
            return null;
        }
    }
    /**
     * Verifica conectividade de rede
     */
    async checkConnectivity(host, port, timeout = 5000) {
        return new Promise((resolve) => {
            const net = require('net');
            const client = net.createConnection({ host, port }, () => {
                client.end();
                resolve(true);
            });
            client.setTimeout(timeout);
            client.on('timeout', () => {
                client.destroy();
                resolve(false);
            });
            client.on('error', () => {
                resolve(false);
            });
        });
    }
    /**
     * Converte string de tamanho para GB
     */
    parseSize(size) {
        const units = { K: 1024, M: 1024 ** 2, G: 1024 ** 3, T: 1024 ** 4 };
        const match = size.match(/^(\d+(?:\.\d+)?)\s*([KMGT])?B?$/i);
        if (!match)
            return 0;
        const [, num, unit] = match;
        const multiplier = unit ? units[unit.toUpperCase()] : 1;
        return parseFloat(num) * multiplier / (1024 ** 3); // Converte para GB
    }
}
exports.LinuxProcessService = LinuxProcessService;
//# sourceMappingURL=LinuxProcessService.js.map