"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PHBToolsService = void 0;
const database_1 = __importDefault(require("../config/database"));
const logger_1 = require("../utils/logger");
const bcrypt_1 = __importDefault(require("bcrypt"));
const ssh2_1 = require("ssh2");
const promises_1 = require("fs/promises");
const config_1 = require("../config");
class PHBToolsService {
    constructor() {
        this.db = database_1.default.getInstance();
    }
    /**
     * Obtém username pelo ID
     */
    async getUsernameById(id) {
        try {
            const sql = 'SELECT username FROM users WHERE id = ?';
            const rows = await this.db.query(sql, [id]);
            return rows.length > 0 ? rows[0].username : '?';
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter username por ID:', error);
            return '?';
        }
    }
    /**
     * Conta usuários online
     */
    async getOnlineUsers() {
        try {
            const sql = 'SELECT COUNT(*) as count FROM users WHERE online = 1';
            const rows = await this.db.query(sql);
            return rows[0].count || 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao contar usuários online:', error);
            return 0;
        }
    }
    /**
     * Conta quartos ativos
     */
    async getActiveRooms() {
        try {
            const sql = 'SELECT COUNT(*) as count FROM rooms WHERE users > 0';
            const rows = await this.db.query(sql);
            return rows[0].count || 0;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao contar quartos ativos:', error);
            return 0;
        }
    }
    /**
     * Move arquivo enviado para o servidor
     */
    async moveUploadedFile(file, destination) {
        try {
            // Para este exemplo, assumimos que o arquivo já foi processado pelo multer
            // Em um ambiente real, você implementaria a lógica de FTP ou cópia local
            await (0, promises_1.writeFile)(destination, file.buffer || await (0, promises_1.readFile)(file.path));
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao mover arquivo:', error);
            return false;
        }
    }
    /**
     * Copia arquivo
     */
    async copyFile(source, destination) {
        try {
            const content = await (0, promises_1.readFile)(source);
            await (0, promises_1.writeFile)(destination, content);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao copiar arquivo:', error);
            return false;
        }
    }
    /**
     * Remove arquivo
     */
    async removeFile(filePath) {
        try {
            await (0, promises_1.unlink)(filePath);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover arquivo:', error);
            return false;
        }
    }
    /**
     * Verifica senha (MD5 ou bcrypt)
     */
    async checkPassword(password, dbPassword) {
        try {
            if (config_1.config.passwordHash?.algorithm === 'md5') {
                const hashedPassword = require('crypto').createHash('md5').update(require('crypto').createHash('md5').update(password).digest('hex')).digest('hex');
                return hashedPassword === dbPassword;
            }
            else {
                return await bcrypt_1.default.compare(password, dbPassword);
            }
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar senha:', error);
            return false;
        }
    }
    /**
     * Baixa arquivo da URL
     */
    async downloadFileFromUrl(url, filename) {
        try {
            const axios = require('axios');
            const response = await axios.get(url, { responseType: 'arraybuffer' });
            await (0, promises_1.writeFile)(filename, response.data);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao baixar arquivo da URL:', error);
            return false;
        }
    }
    /**
     * Remove diretório e arquivos recursivamente
     */
    async removeDirectoryRecursive(target) {
        try {
            await (0, promises_1.rm)(target, { recursive: true, force: true });
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover diretório:', error);
            return false;
        }
    }
    /**
     * Obtém IP do cliente
     */
    getClientIP(req) {
        const forwarded = req.headers['x-forwarded-for'];
        const realIP = req.headers['x-real-ip'];
        const cfConnectingIP = req.headers['cf-connecting-ip'];
        if (cfConnectingIP) {
            return cfConnectingIP;
        }
        else if (forwarded) {
            return forwarded.split(',')[0].trim();
        }
        else if (realIP) {
            return realIP;
        }
        else {
            return req.ip || req.connection.remoteAddress || '127.0.0.1';
        }
    }
    /**
     * Limpa domínio (remove protocolos e www)
     */
    cleanDomain(domain) {
        return domain
            .replace(/^https?:\/\//, '')
            .replace(/^www\./, '')
            .replace(/[:/\\]/g, '');
    }
    /**
     * Envia arquivo via SSH
     */
    async sendFileSSH(serverId, localFile, remotePath) {
        return new Promise((resolve) => {
            // Obter dados do servidor do banco
            const sql = `
        SELECT servers.*, plans.disk_space as espaco
        FROM servers, plans
        WHERE plans.id = servers.plan_id AND servers.id = ?
      `;
            this.db.query(sql, [serverId]).then((rows) => {
                if (rows.length === 0) {
                    resolve(false);
                    return;
                }
                const server = rows[0];
                const conn = new ssh2_1.Client();
                conn.on('ready', () => {
                    conn.sftp((err, sftp) => {
                        if (err) {
                            logger_1.Logger.error('Erro no SFTP:', err);
                            conn.end();
                            resolve(false);
                            return;
                        }
                        sftp.fastPut(localFile, remotePath, (err) => {
                            if (err) {
                                logger_1.Logger.error('Erro ao enviar arquivo:', err);
                                resolve(false);
                            }
                            else {
                                logger_1.Logger.info(`Arquivo enviado com sucesso: ${remotePath}`);
                                resolve(true);
                            }
                            conn.end();
                        });
                    });
                }).on('error', (err) => {
                    logger_1.Logger.error('Erro na conexão SSH:', err);
                    resolve(false);
                }).connect({
                    host: config_1.config.hestiaCP.host,
                    port: 22,
                    username: server.usuario,
                    password: server.senha
                });
            }).catch((error) => {
                logger_1.Logger.error('Erro ao obter dados do servidor:', error);
                resolve(false);
            });
        });
    }
    /**
     * Recebe arquivo via SSH
     */
    async receiveFileSSH(remoteFile, localPath) {
        return new Promise((resolve) => {
            const conn = new ssh2_1.Client();
            conn.on('ready', () => {
                conn.sftp((err, sftp) => {
                    if (err) {
                        logger_1.Logger.error('Erro no SFTP:', err);
                        conn.end();
                        resolve(false);
                        return;
                    }
                    sftp.fastGet(remoteFile, localPath, (err) => {
                        if (err) {
                            logger_1.Logger.error('Erro ao receber arquivo:', err);
                            resolve(false);
                        }
                        else {
                            logger_1.Logger.info(`Arquivo recebido com sucesso: ${localPath}`);
                            resolve(true);
                        }
                        conn.end();
                    });
                });
            }).on('error', (err) => {
                logger_1.Logger.error('Erro na conexão SSH:', err);
                resolve(false);
            }).connect({
                host: config_1.config.hestiaCP.host,
                port: 22,
                username: config_1.config.hestiaCP.username,
                password: config_1.config.hestiaCP.password
            });
        });
    }
    /**
     * Descompacta arquivo TAR via SSH
     */
    async extractTarSSH(serverId, tarFile, outputPath) {
        return new Promise((resolve) => {
            // Obter dados do servidor
            const sql = `
        SELECT servers.*, plans.disk_space as espaco
        FROM servers, plans
        WHERE plans.id = servers.plan_id AND servers.id = ?
      `;
            this.db.query(sql, [serverId]).then((rows) => {
                if (rows.length === 0) {
                    resolve(false);
                    return;
                }
                const server = rows[0];
                const conn = new ssh2_1.Client();
                conn.on('ready', () => {
                    conn.exec(`cd "${outputPath}" && tar xf "${tarFile}" 2>tar.${Date.now()}.log`, (err, stream) => {
                        if (err) {
                            logger_1.Logger.error('Erro ao executar tar:', err);
                            resolve(false);
                            return;
                        }
                        stream.on('close', (code) => {
                            logger_1.Logger.info(`Tar extraído com código: ${code}`);
                            resolve(code === 0);
                            conn.end();
                        }).on('data', (data) => {
                            logger_1.Logger.info('Saída do tar:', data.toString());
                        }).stderr.on('data', (data) => {
                            logger_1.Logger.error('Erro do tar:', data.toString());
                        });
                    });
                }).on('error', (err) => {
                    logger_1.Logger.error('Erro na conexão SSH:', err);
                    resolve(false);
                }).connect({
                    host: config_1.config.hestiaCP.host,
                    port: 22,
                    username: server.usuario,
                    password: server.senha
                });
            }).catch((error) => {
                logger_1.Logger.error('Erro ao obter dados do servidor:', error);
                resolve(false);
            });
        });
    }
    /**
     * Recria public_html via SSH
     */
    async recreatePublicHtmlSSH(serverId) {
        return new Promise((resolve) => {
            // Obter dados do servidor
            const sql = `
        SELECT servers.*, plans.disk_space as espaco
        FROM servers, plans
        WHERE plans.id = servers.plan_id AND servers.id = ?
      `;
            this.db.query(sql, [serverId]).then((rows) => {
                if (rows.length === 0) {
                    resolve(false);
                    return;
                }
                const server = rows[0];
                const conn = new ssh2_1.Client();
                conn.on('ready', () => {
                    const commands = [
                        `cd /home/${server.usuario}/web/${server.hotel_url}/ && rm -rf public_html`,
                        `cd /home/${server.usuario}/web/${server.hotel_url}/ && mkdir public_html`
                    ];
                    let commandIndex = 0;
                    const executeNext = () => {
                        if (commandIndex >= commands.length) {
                            resolve(true);
                            conn.end();
                            return;
                        }
                        conn.exec(commands[commandIndex], (err, stream) => {
                            if (err) {
                                logger_1.Logger.error(`Erro no comando ${commandIndex}:`, err);
                                resolve(false);
                                conn.end();
                                return;
                            }
                            stream.on('close', (code) => {
                                if (code !== 0) {
                                    logger_1.Logger.error(`Comando ${commandIndex} falhou com código: ${code}`);
                                    resolve(false);
                                    conn.end();
                                    return;
                                }
                                commandIndex++;
                                executeNext();
                            });
                        });
                    };
                    executeNext();
                }).on('error', (err) => {
                    logger_1.Logger.error('Erro na conexão SSH:', err);
                    resolve(false);
                }).connect({
                    host: config_1.config.hestiaCP.host,
                    port: 22,
                    username: server.usuario,
                    password: server.senha
                });
            }).catch((error) => {
                logger_1.Logger.error('Erro ao obter dados do servidor:', error);
                resolve(false);
            });
        });
    }
    /**
     * Apaga arquivo via SSH
     */
    async deleteFileSSH(serverId, filePath) {
        return new Promise((resolve) => {
            // Obter dados do servidor
            const sql = `
        SELECT servers.*, plans.disk_space as espaco
        FROM servers, plans
        WHERE plans.id = servers.plan_id AND servers.id = ?
      `;
            this.db.query(sql, [serverId]).then((rows) => {
                if (rows.length === 0) {
                    resolve(false);
                    return;
                }
                const server = rows[0];
                const conn = new ssh2_1.Client();
                conn.on('ready', () => {
                    conn.exec(`rm "${filePath}"`, (err, stream) => {
                        if (err) {
                            logger_1.Logger.error('Erro ao executar rm:', err);
                            resolve(false);
                            return;
                        }
                        stream.on('close', (code) => {
                            resolve(code === 0);
                            conn.end();
                        });
                    });
                }).on('error', (err) => {
                    logger_1.Logger.error('Erro na conexão SSH:', err);
                    resolve(false);
                }).connect({
                    host: config_1.config.hestiaCP.host,
                    port: 22,
                    username: server.usuario,
                    password: server.senha
                });
            }).catch((error) => {
                logger_1.Logger.error('Erro ao obter dados do servidor:', error);
                resolve(false);
            });
        });
    }
    /**
     * Obtém próxima porta TCP disponível
     */
    async getNextTcpPort() {
        try {
            const sql = 'SELECT tcp_port FROM servers ORDER BY id DESC LIMIT 1';
            const rows = await this.db.query(sql);
            const lastPort = rows.length > 0 ? rows[0].porta_tcp : 3499;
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
            const sql = 'SELECT mus_port FROM servers ORDER BY id DESC LIMIT 1';
            const rows = await this.db.query(sql);
            const lastPort = rows.length > 0 ? rows[0].porta_mus : 3500;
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
            const sql = 'SELECT nitro_port FROM servers ORDER BY id DESC LIMIT 1';
            const rows = await this.db.query(sql);
            const lastPort = rows.length > 0 ? rows[0].porta_nitro : 3501;
            return lastPort + 3;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter próxima porta Nitro:', error);
            return 3502;
        }
    }
    /**
     * Verifica qual CMS está sendo usada
     */
    async getCMS(serverId) {
        try {
            const sql = 'SELECT cms_type FROM servers WHERE id = ?';
            const rows = await this.db.query(sql, [serverId]);
            if (rows.length === 0) {
                return this.updateCMS(serverId);
            }
            const cms = rows[0].cms;
            if (['cosmic', 'brain'].includes(cms)) {
                return cms;
            }
            return this.updateCMS(serverId);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter CMS:', error);
            return 'cosmic';
        }
    }
    /**
     * Atualiza qual CMS está sendo usada
     */
    async updateCMS(serverId) {
        return new Promise((resolve) => {
            // Obter dados do servidor
            const sql = `
        SELECT servers.*, plans.disk_space as espaco
        FROM servers, plans
        WHERE plans.id = servers.plan_id AND servers.id = ?
      `;
            this.db.query(sql, [serverId]).then((rows) => {
                if (rows.length === 0) {
                    resolve('cosmic');
                    return;
                }
                const server = rows[0];
                const conn = new ssh2_1.Client();
                conn.on('ready', () => {
                    conn.exec(`if [ -d /home/${server.usuario}/web/${server.hotel_url}/public_html/system/ ]; then echo 'brain'; else echo 'cosmic'; fi`, (err, stream) => {
                        if (err) {
                            logger_1.Logger.error('Erro ao executar comando:', err);
                            resolve('cosmic');
                            conn.end();
                            return;
                        }
                        let output = '';
                        stream.on('data', (data) => {
                            output += data.toString();
                        }).on('close', async (code) => {
                            const cms = output.trim() || 'cosmic';
                            // Atualizar no banco
                            try {
                                await this.db.query('UPDATE servers SET cms_type = ? WHERE id = ?', [cms, serverId]);
                                resolve(cms);
                            }
                            catch (error) {
                                logger_1.Logger.error('Erro ao atualizar CMS no banco:', error);
                                resolve('cosmic');
                            }
                            conn.end();
                        });
                    });
                }).on('error', (err) => {
                    logger_1.Logger.error('Erro na conexão SSH:', err);
                    resolve('cosmic');
                }).connect({
                    host: config_1.config.hestiaCP.host,
                    port: 22,
                    username: server.usuario,
                    password: server.senha
                });
            }).catch((error) => {
                logger_1.Logger.error('Erro ao obter dados do servidor:', error);
                resolve('cosmic');
            });
        });
    }
}
exports.PHBToolsService = PHBToolsService;
//# sourceMappingURL=PHBToolsService.js.map