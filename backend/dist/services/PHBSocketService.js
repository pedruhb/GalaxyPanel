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
exports.PHBSocketService = void 0;
const net = __importStar(require("net"));
const logger_1 = require("@/utils/logger");
const database_1 = __importDefault(require("@/config/database"));
class PHBSocketService {
    constructor() {
        this.db = database_1.default.getInstance();
    }
    /**
     * Envia mensagem via socket para o emulador
     */
    async sendMessage(message, serverId) {
        return new Promise(async (resolve) => {
            try {
                let servicePort;
                let address;
                if (serverId) {
                    // Para servidor específico
                    const sql = 'SELECT porta_mus FROM servidores WHERE id = ?';
                    const rows = await this.db.query(sql, [serverId]);
                    if (rows.length === 0) {
                        resolve(false);
                        return;
                    }
                    servicePort = rows[0].porta_mus;
                    address = '127.0.0.1'; // Local para servidores específicos
                }
                else {
                    // Para o servidor atual do usuário
                    // Aqui você precisaria obter o contexto do usuário atual
                    // Por enquanto, assumimos que é passado o serverId
                    resolve(false);
                    return;
                }
                const client = new net.Socket();
                client.connect(servicePort, address, () => {
                    logger_1.Logger.info(`Conectado ao emulador ${address}:${servicePort}`);
                    client.write(message);
                });
                client.on('data', (data) => {
                    const response = data.toString();
                    logger_1.Logger.info('Resposta do emulador:', response);
                    client.destroy();
                    resolve(response);
                });
                client.on('error', (error) => {
                    logger_1.Logger.error('Erro na conexão socket:', error);
                    resolve(false);
                });
                client.on('timeout', () => {
                    logger_1.Logger.error('Timeout na conexão socket');
                    client.destroy();
                    resolve(false);
                });
                // Timeout de 5 segundos
                client.setTimeout(5000);
            }
            catch (error) {
                logger_1.Logger.error('Erro ao enviar mensagem via socket:', error);
                resolve(false);
            }
        });
    }
    /**
     * Envia mensagem para um hotel específico
     */
    async sendMessageToHotel(message, hotelId) {
        return this.sendMessage(message, hotelId);
    }
    /**
     * Comando para parar o emulador
     */
    async stopEmulator(hotelId) {
        const response = await this.sendMessageToHotel('stop', hotelId);
        return response !== false;
    }
    /**
     * Comando para reiniciar o emulador
     */
    async restartEmulator(hotelId) {
        const response = await this.sendMessageToHotel('restart', hotelId);
        return response !== false;
    }
    /**
     * Comando para obter status do emulador
     */
    async getEmulatorStatus(hotelId) {
        return await this.sendMessageToHotel('status', hotelId);
    }
    /**
     * Verifica se o emulador está respondendo
     */
    async checkEmulatorConnection(hotelId) {
        const response = await this.getEmulatorStatus(hotelId);
        return response !== false && response !== 'offline';
    }
    /**
     * Envia comando personalizado para o emulador
     */
    async sendCustomCommand(hotelId, command) {
        return await this.sendMessageToHotel(command, hotelId);
    }
    /**
     * Comando para alertar usuários no hotel
     */
    async sendHotelAlert(hotelId, message, username) {
        const command = username
            ? `alert_user ${username} ${message}`
            : `alert_hotel ${message}`;
        const response = await this.sendMessageToHotel(command, hotelId);
        return response !== false;
    }
    /**
     * Comando para dar créditos a um usuário
     */
    async giveCredits(hotelId, username, amount) {
        const command = `give_credits ${username} ${amount}`;
        const response = await this.sendMessageToHotel(command, hotelId);
        return response !== false;
    }
    /**
     * Comando para dar duckets a um usuário
     */
    async giveDuckets(hotelId, username, amount) {
        const command = `give_duckets ${username} ${amount}`;
        const response = await this.sendMessageToHotel(command, hotelId);
        return response !== false;
    }
    /**
     * Comando para dar diamonds a um usuário
     */
    async giveDiamonds(hotelId, username, amount) {
        const command = `give_diamonds ${username} ${amount}`;
        const response = await this.sendMessageToHotel(command, hotelId);
        return response !== false;
    }
    /**
     * Comando para banir usuário
     */
    async banUser(hotelId, username, reason, hours) {
        const command = `ban_user ${username} ${reason} ${hours}`;
        const response = await this.sendMessageToHotel(command, hotelId);
        return response !== false;
    }
    /**
     * Comando para desbanir usuário
     */
    async unbanUser(hotelId, username) {
        const command = `unban_user ${username}`;
        const response = await this.sendMessageToHotel(command, hotelId);
        return response !== false;
    }
    /**
     * Comando para kickar usuário
     */
    async kickUser(hotelId, username, reason) {
        const command = reason ? `kick_user ${username} ${reason}` : `kick_user ${username}`;
        const response = await this.sendMessageToHotel(command, hotelId);
        return response !== false;
    }
    /**
     * Comando para atualizar motd (mensagem do dia)
     */
    async updateMOTD(hotelId, message) {
        const command = `update_motd ${message}`;
        const response = await this.sendMessageToHotel(command, hotelId);
        return response !== false;
    }
    /**
     * Comando para executar manutenção no hotel
     */
    async setMaintenance(hotelId, enabled) {
        const command = `maintenance ${enabled ? 'on' : 'off'}`;
        const response = await this.sendMessageToHotel(command, hotelId);
        return response !== false;
    }
    /**
     * Comando para atualizar configurações do emulador
     */
    async reloadConfig(hotelId) {
        const response = await this.sendMessageToHotel('reload_config', hotelId);
        return response !== false;
    }
    /**
     * Comando para obter estatísticas do hotel
     */
    async getHotelStats(hotelId) {
        const response = await this.sendMessageToHotel('stats', hotelId);
        if (response === false) {
            return false;
        }
        try {
            // Assumindo que o emulador retorna JSON
            return JSON.parse(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao parsear estatísticas:', error);
            return false;
        }
    }
    /**
     * Comando para executar housekeeping (limpeza)
     */
    async runHousekeeping(hotelId) {
        const response = await this.sendMessageToHotel('housekeeping', hotelId);
        return response !== false;
    }
}
exports.PHBSocketService = PHBSocketService;
//# sourceMappingURL=PHBSocketService.js.map