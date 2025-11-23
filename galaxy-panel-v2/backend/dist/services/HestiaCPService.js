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
exports.HestiaCPService = void 0;
const logger_1 = require("@/utils/logger");
const child_process_1 = require("child_process");
const util_1 = require("util");
const axios_1 = __importDefault(require("axios"));
const https = __importStar(require("https"));
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class HestiaCPService {
    constructor() {
        const { host, port, protocol } = process.env.NODE_ENV === 'production'
            ? { host: 'localhost', port: 8083, protocol: 'https' }
            : {
                host: process.env.HESTIA_HOST || 'localhost',
                port: parseInt(process.env.HESTIA_PORT || '8083'),
                protocol: process.env.HESTIA_PROTOCOL || 'https'
            };
        this.apiUrl = `${protocol}://${host}:${port}/api/`;
        this.client = axios_1.default.create({
            baseURL: this.apiUrl,
            timeout: 30000,
            httpsAgent: new https.Agent({
                rejectUnauthorized: false // Para certificados auto-assinados
            })
        });
    }
    /**
     * Faz chamada para API do HestiaCP
     */
    async apiCall(endpoint, params) {
        try {
            const formData = new URLSearchParams();
            formData.append('user', process.env.HESTIA_USERNAME || 'admin');
            formData.append('password', process.env.HESTIA_PASSWORD || '');
            Object.entries(params).forEach(([key, value]) => {
                formData.append(key, String(value));
            });
            const response = await this.client.post(endpoint, formData, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                }
            });
            return response.data;
        }
        catch (error) {
            logger_1.Logger.error(`Erro na chamada API ${endpoint}:`, error);
            throw error;
        }
    }
    /**
     * Cria conta de hospedagem no HestiaCP
     */
    async createAccount(username, password, email, plan) {
        try {
            logger_1.Logger.info(`Criando conta HestiaCP: ${username}`);
            const result = await this.apiCall('', {
                cmd: 'v-add-user',
                arg1: username,
                arg2: password,
                arg3: email,
                arg4: plan,
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Conta HestiaCP criada com sucesso: ${username}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao criar conta HestiaCP: ${username}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao criar conta HestiaCP: ${username}`, error);
            return false;
        }
    }
    /**
     * Suspende conta no HestiaCP
     */
    async suspendAccount(username) {
        try {
            logger_1.Logger.info(`Suspendendo conta HestiaCP: ${username}`);
            const result = await this.apiCall('', {
                cmd: 'v-suspend-user',
                arg1: username,
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Conta HestiaCP suspensa: ${username}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao suspender conta HestiaCP: ${username}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao suspender conta HestiaCP: ${username}`, error);
            return false;
        }
    }
    /**
     * Reativa conta no HestiaCP
     */
    async unsuspendAccount(username) {
        try {
            logger_1.Logger.info(`Reativando conta HestiaCP: ${username}`);
            const result = await this.apiCall('', {
                cmd: 'v-unsuspend-user',
                arg1: username,
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Conta HestiaCP reativada: ${username}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao reativar conta HestiaCP: ${username}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao reativar conta HestiaCP: ${username}`, error);
            return false;
        }
    }
    /**
     * Remove conta do HestiaCP
     */
    async deleteAccount(username) {
        try {
            logger_1.Logger.info(`Removendo conta HestiaCP: ${username}`);
            const result = await this.apiCall('', {
                cmd: 'v-delete-user',
                arg1: username,
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Conta HestiaCP removida: ${username}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao remover conta HestiaCP: ${username}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao remover conta HestiaCP: ${username}`, error);
            return false;
        }
    }
    /**
     * Adiciona domínio à conta
     */
    async addDomain(username, domain) {
        try {
            logger_1.Logger.info(`Adicionando domínio ${domain} para ${username}`);
            const result = await this.apiCall('', {
                cmd: 'v-add-domain',
                arg1: username,
                arg2: domain,
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Domínio adicionado: ${domain}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao adicionar domínio: ${domain}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao adicionar domínio ${domain}:`, error);
            return false;
        }
    }
    /**
     * Remove domínio da conta
     */
    async removeDomain(username, domain) {
        try {
            logger_1.Logger.info(`Removendo domínio ${domain} de ${username}`);
            const result = await this.apiCall('', {
                cmd: 'v-delete-domain',
                arg1: username,
                arg2: domain,
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Domínio removido: ${domain}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao remover domínio: ${domain}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao remover domínio ${domain}:`, error);
            return false;
        }
    }
    /**
     * Cria banco de dados para a conta
     */
    async createDatabase(username, dbName) {
        try {
            logger_1.Logger.info(`Criando banco de dados ${dbName} para ${username}`);
            // Nome completo do banco: usuario_dbname
            const fullDbName = `${username}_${dbName}`;
            const result = await this.apiCall('', {
                cmd: 'v-add-database',
                arg1: username,
                arg2: fullDbName,
                arg3: fullDbName, // usuário do banco
                arg4: username, // senha (usando senha do usuário)
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Banco de dados criado: ${fullDbName}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao criar banco de dados: ${fullDbName}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao criar banco de dados ${dbName}:`, error);
            return false;
        }
    }
    /**
     * Lista domínios da conta
     */
    async listDomains(username) {
        try {
            const result = await this.apiCall('', {
                cmd: 'v-list-web-domains',
                arg1: username,
                format: 'json'
            });
            if (result && Array.isArray(result)) {
                return result;
            }
            return [];
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao listar domínios de ${username}:`, error);
            return [];
        }
    }
    /**
     * Lista bancos de dados da conta
     */
    async listDatabases(username) {
        try {
            const result = await this.apiCall('', {
                cmd: 'v-list-databases',
                arg1: username,
                format: 'json'
            });
            if (result && Array.isArray(result)) {
                return result;
            }
            return [];
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao listar bancos de dados de ${username}:`, error);
            return [];
        }
    }
    /**
     * Verifica status da conta
     */
    async getAccountStatus(username) {
        try {
            const result = await this.apiCall('', {
                cmd: 'v-list-user',
                arg1: username,
                format: 'json'
            });
            return result;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao obter status da conta ${username}:`, error);
            return null;
        }
    }
    /**
     * Reinicia serviços do HestiaCP
     */
    async restartService(service) {
        try {
            logger_1.Logger.info(`Reiniciando serviço: ${service}`);
            const { stdout, stderr } = await execAsync(`sudo systemctl restart ${service}`);
            if (stderr) {
                logger_1.Logger.warn(`Aviso ao reiniciar ${service}:`, stderr);
            }
            logger_1.Logger.info(`Serviço reiniciado: ${service}`, stdout);
            return true;
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao reiniciar serviço ${service}:`, error);
            return false;
        }
    }
    /**
     * Verifica se o HestiaCP está respondendo
     */
    async healthCheck() {
        try {
            const result = await this.apiCall('', {
                cmd: 'v-list-sys-info',
                format: 'json'
            });
            return result !== null;
        }
        catch (error) {
            logger_1.Logger.error('Health check do HestiaCP falhou:', error);
            return false;
        }
    }
    /**
     * Obtém informações do sistema
     */
    async getSystemInfo() {
        try {
            const result = await this.apiCall('', {
                cmd: 'v-list-sys-info',
                format: 'json'
            });
            return result;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter informações do sistema:', error);
            return null;
        }
    }
    /**
     * Lista todos os usuários
     */
    async listUsers() {
        try {
            const result = await this.apiCall('', {
                cmd: 'v-list-users',
                format: 'json'
            });
            if (result && Array.isArray(result)) {
                return result;
            }
            return [];
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar usuários:', error);
            return [];
        }
    }
    /**
     * Adiciona registro DNS
     */
    async addDNSRecord(username, domain, record, type, value) {
        try {
            logger_1.Logger.info(`Adicionando registro DNS: ${record} ${type} ${value} para ${domain}`);
            const result = await this.apiCall('', {
                cmd: 'v-add-dns-record',
                arg1: username,
                arg2: domain,
                arg3: record,
                arg4: type,
                arg5: value,
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Registro DNS adicionado: ${record}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao adicionar registro DNS: ${record}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao adicionar registro DNS ${record}:`, error);
            return false;
        }
    }
    /**
     * Remove registro DNS
     */
    async removeDNSRecord(username, domain, recordId) {
        try {
            logger_1.Logger.info(`Removendo registro DNS: ${recordId} de ${domain}`);
            const result = await this.apiCall('', {
                cmd: 'v-delete-dns-record',
                arg1: username,
                arg2: domain,
                arg3: recordId,
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Registro DNS removido: ${recordId}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao remover registro DNS: ${recordId}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao remover registro DNS ${recordId}:`, error);
            return false;
        }
    }
    /**
     * Lista backups do usuário
     */
    async listBackups(username) {
        try {
            logger_1.Logger.info(`Listando backups de ${username}`);
            const result = await this.apiCall('', {
                cmd: 'v-list-user-backups',
                arg1: username,
                format: 'json'
            });
            // A API retorna um objeto onde as chaves são os nomes dos backups
            if (result && typeof result === 'object') {
                return result;
            }
            return {};
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao listar backups de ${username}:`, error);
            return {};
        }
    }
    /**
     * Cria backup do usuário via API do HestiaCP
     */
    async createBackup(username) {
        try {
            logger_1.Logger.info(`Criando backup de ${username}`);
            const result = await this.apiCall('', {
                cmd: 'v-backup-user',
                arg1: username,
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Backup criado com sucesso: ${username}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao criar backup de ${username}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao criar backup de ${username}:`, error);
            return false;
        }
    }
    /**
     * Restaura backup do usuário via API do HestiaCP
     */
    async restoreBackup(username, backupName) {
        try {
            logger_1.Logger.info(`Restaurando backup ${backupName} de ${username}`);
            const result = await this.apiCall('', {
                cmd: 'v-restore-user',
                arg1: username,
                arg2: backupName,
                returncode: 'yes'
            });
            if (result === 0) {
                logger_1.Logger.info(`Backup restaurado com sucesso: ${backupName}`);
                return true;
            }
            else {
                logger_1.Logger.error(`Erro ao restaurar backup ${backupName} de ${username}`, result);
                return false;
            }
        }
        catch (error) {
            logger_1.Logger.error(`Erro ao restaurar backup ${backupName} de ${username}:`, error);
            return false;
        }
    }
}
exports.HestiaCPService = HestiaCPService;
//# sourceMappingURL=HestiaCPService.js.map