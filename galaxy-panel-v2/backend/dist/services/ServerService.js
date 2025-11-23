"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServerService = void 0;
const database_1 = __importDefault(require("@/config/database"));
const logger_1 = require("@/utils/logger");
const HestiaCPService_1 = require("./HestiaCPService");
const EmulatorService_1 = require("./EmulatorService");
const CMSService_1 = require("./CMSService");
const PHBToolsService_1 = require("./PHBToolsService");
class ServerService {
    constructor() {
        this.db = database_1.default.getInstance();
        this.hestiaCP = new HestiaCPService_1.HestiaCPService();
        this.emulator = new EmulatorService_1.EmulatorService();
        this.cms = new CMSService_1.CMSService();
        this.tools = new PHBToolsService_1.PHBToolsService();
    }
    /**
     * Busca todos os servidores
     */
    async findAll() {
        try {
            const sql = `
        SELECT s.*, p.name as plan_name, p.hestia_name, p.disk_space
        FROM servers s
        LEFT JOIN plans p ON p.id = s.plan_id
        ORDER BY s.created_at DESC
      `;
            const rows = await this.db.query(sql);
            return rows.map(row => ({
                id: row.id,
                client_email: row.client_email,
                username: row.username,
                password: row.password,
                is_suspended: row.is_suspended,
                plan_id: row.plan_id,
                hotel_name: row.hotel_name,
                hotel_url: row.hotel_url,
                cms_type: row.cms_type || 'cosmic',
                tcp_port: row.tcp_port,
                mus_port: row.mus_port,
                nitro_port: row.nitro_port,
                created_at: new Date(row.created_at || Date.now()),
                updated_at: new Date(row.updated_at || Date.now())
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar servidores:', error);
            throw error;
        }
    }
    /**
     * Busca servidor por ID
     */
    async findById(id) {
        try {
            const sql = `
        SELECT s.*, p.nome as plano_nome, p.vesta_nome, p.espaco
        FROM servidores s
        LEFT JOIN planos p ON p.id = s.plano
        WHERE s.id = ?
      `;
            const rows = await this.db.query(sql, [id]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                cliente_email: row.cliente_email,
                usuario: row.usuario,
                senha: row.senha,
                bloqueado: row.bloqueado === 'sim',
                plano: row.plano,
                hotel_nome: row.hotel_nome,
                hotel_url: row.hotel_url,
                cms: row.cms || 'cosmic',
                porta_tcp: row.porta_tcp,
                porta_mus: row.porta_mus,
                porta_nitro: row.porta_nitro,
                data_criacao: new Date(row.data_criacao * 1000),
                created_at: new Date(row.created_at || Date.now()),
                updated_at: new Date(row.updated_at || Date.now())
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar servidor por ID:', error);
            throw error;
        }
    }
    /**
     * Busca servidor por email do cliente (para API do usuário)
     */
    async findByClientEmailFromUser(userId) {
        try {
            // Primeiro buscar o email do usuário
            const userSql = 'SELECT email FROM users WHERE id = ?';
            const userRows = await this.db.query(userSql, [userId]);
            if (userRows.length === 0) {
                return null;
            }
            const userEmail = userRows[0].email;
            // Agora buscar o servidor pelo email do cliente
            const serverSql = `
        SELECT s.*, p.nome as plano_nome, p.vesta_nome, p.espaco
        FROM servidores s
        LEFT JOIN planos p ON p.id = s.plano
        WHERE s.cliente_email = ?
        AND s.bloqueado = 'nao'
        ORDER BY s.data_criacao DESC
        LIMIT 1
      `;
            const rows = await this.db.query(serverSql, [userEmail]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                cliente_email: row.cliente_email,
                usuario: row.usuario,
                senha: row.senha,
                bloqueado: row.bloqueado === 'sim',
                plano: row.plano,
                hotel_nome: row.hotel_nome,
                hotel_url: row.hotel_url,
                cms: row.cms || 'cosmic',
                porta_tcp: row.porta_tcp,
                porta_mus: row.porta_mus,
                porta_nitro: row.porta_nitro,
                data_criacao: new Date(row.data_criacao * 1000),
                created_at: new Date(row.created_at || Date.now()),
                updated_at: new Date(row.updated_at || Date.now())
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar servidor por email do usuário:', error);
            return null;
        }
    }
    /**
     * Busca servidor por usuário
     */
    async findByUsername(username) {
        try {
            const sql = `
        SELECT s.*, p.nome as plano_nome, p.vesta_nome, p.espaco
        FROM servidores s
        LEFT JOIN planos p ON p.id = s.plano
        WHERE s.usuario = ?
      `;
            const rows = await this.db.query(sql, [username]);
            if (rows.length === 0) {
                return null;
            }
            const row = rows[0];
            return {
                id: row.id,
                cliente_email: row.cliente_email,
                usuario: row.usuario,
                senha: row.senha,
                bloqueado: row.bloqueado === 'sim',
                plano: row.plano,
                hotel_nome: row.hotel_nome,
                hotel_url: row.hotel_url,
                cms: row.cms || 'cosmic',
                porta_tcp: row.porta_tcp,
                porta_mus: row.porta_mus,
                porta_nitro: row.porta_nitro,
                data_criacao: new Date(row.data_criacao * 1000),
                created_at: new Date(row.created_at || Date.now()),
                updated_at: new Date(row.updated_at || Date.now())
            };
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar servidor por usuário:', error);
            throw error;
        }
    }
    /**
     * Cria um novo servidor (fluxo completo)
     */
    async create(data, cmsId) {
        const transaction = await this.db.getPool().getConnection();
        try {
            await transaction.beginTransaction();
            logger_1.Logger.info(`Iniciando criação de servidor: ${data.usuario}`);
            // 1. Obter portas disponíveis
            const portaTcp = await this.tools.getNextTcpPort();
            const portaMus = await this.tools.getNextMusPort();
            const portaNitro = await this.tools.getNextNitroPort();
            // 2. Buscar plano
            const planoSql = 'SELECT vesta_nome FROM planos WHERE id = ?';
            const planoRows = await transaction.execute(planoSql, [data.plano]);
            if (planoRows.length === 0) {
                throw new Error('Plano não encontrado');
            }
            const planoVestaNome = planoRows[0].vesta_nome;
            // 3. Criar conta no HestiaCP
            const hestiaSuccess = await this.hestiaCP.createAccount(data.usuario, data.senha, data.cliente_email, planoVestaNome);
            if (!hestiaSuccess) {
                throw new Error('Falha ao criar conta no HestiaCP');
            }
            // 4. Adicionar domínio
            const dominioSuccess = await this.hestiaCP.addDomain(data.usuario, data.hotel_url);
            if (!dominioSuccess) {
                // Tentar reverter criação da conta
                await this.hestiaCP.deleteAccount(data.usuario);
                throw new Error('Falha ao adicionar domínio');
            }
            // 5. Criar banco de dados
            const dbSuccess = await this.hestiaCP.createDatabase(data.usuario, 'h');
            if (!dbSuccess) {
                throw new Error('Falha ao criar banco de dados');
            }
            // 6. Inserir servidor no banco
            const serverSql = `
        INSERT INTO servidores (
          cliente_email, usuario, senha, plano, hotel_url, hotel_nome,
          porta_tcp, porta_mus, porta_nitro, data_criacao, bloqueado, cms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'nao', ?)
      `;
            const result = await transaction.execute(serverSql, [
                data.cliente_email,
                data.usuario,
                data.senha,
                data.plano,
                data.hotel_url,
                data.hotel_nome,
                portaTcp,
                portaMus,
                portaNitro,
                Math.floor(Date.now() / 1000),
                cmsId ? 'cosmic' : 'cosmic' // Por enquanto, depois implementar seleção de CMS
            ]);
            const serverId = result.insertId;
            // 7. Instalar CMS se especificada
            if (cmsId) {
                await this.installCMS(serverId, cmsId);
            }
            // 8. Preparar emulador
            await this.prepareEmulator(serverId);
            await transaction.commit();
            logger_1.Logger.info(`Servidor criado com sucesso: ${data.usuario} (ID: ${serverId})`);
            return await this.findById(serverId);
        }
        catch (error) {
            await transaction.rollback();
            logger_1.Logger.error('Erro ao criar servidor:', error);
            // Tentar cleanup em caso de erro
            try {
                await this.hestiaCP.deleteAccount(data.usuario);
            }
            catch (cleanupError) {
                logger_1.Logger.error('Erro no cleanup:', cleanupError);
            }
            throw error;
        }
        finally {
            transaction.release();
        }
    }
    /**
     * Atualiza servidor
     */
    async update(id, data) {
        try {
            const updateFields = [];
            const updateValues = [];
            if (data.hotel_nome !== undefined) {
                updateFields.push('hotel_nome = ?');
                updateValues.push(data.hotel_nome);
            }
            if (data.cliente_email !== undefined) {
                updateFields.push('cliente_email = ?');
                updateValues.push(data.cliente_email);
            }
            if (data.hotel_url !== undefined) {
                updateFields.push('hotel_url = ?');
                updateValues.push(data.hotel_url);
            }
            if (data.bloqueado !== undefined) {
                updateFields.push('bloqueado = ?');
                updateValues.push(data.bloqueado ? 'sim' : 'nao');
            }
            if (data.plano !== undefined) {
                updateFields.push('plano = ?');
                updateValues.push(data.plano);
            }
            if (updateFields.length === 0) {
                return await this.findById(id);
            }
            updateFields.push('updated_at = NOW()');
            updateValues.push(id);
            const sql = `UPDATE servidores SET ${updateFields.join(', ')} WHERE id = ?`;
            await this.db.query(sql, updateValues);
            return await this.findById(id);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar servidor:', error);
            throw error;
        }
    }
    /**
     * Remove servidor
     */
    async delete(id) {
        const transaction = await this.db.getPool().getConnection();
        try {
            await transaction.beginTransaction();
            const server = await this.findById(id);
            if (!server) {
                return false;
            }
            logger_1.Logger.info(`Removendo servidor: ${server.usuario}`);
            // 1. Parar e remover emulador
            const emulator = await this.emulator.findByServerId(id);
            if (emulator) {
                await this.emulator.removeInstance(emulator);
            }
            // 2. Remover conta do HestiaCP
            await this.hestiaCP.deleteAccount(server.usuario);
            // 3. Remover do banco
            const sql = 'DELETE FROM servidores WHERE id = ?';
            await transaction.execute(sql, [id]);
            await transaction.commit();
            logger_1.Logger.info(`Servidor removido: ${server.usuario}`);
            return true;
        }
        catch (error) {
            await transaction.rollback();
            logger_1.Logger.error('Erro ao remover servidor:', error);
            throw error;
        }
        finally {
            transaction.release();
        }
    }
    /**
     * Suspende servidor
     */
    async suspend(id) {
        try {
            const server = await this.findById(id);
            if (!server) {
                return false;
            }
            logger_1.Logger.info(`Suspendendo servidor: ${server.usuario}`);
            // Suspender no HestiaCP
            const hestiaSuccess = await this.hestiaCP.suspendAccount(server.usuario);
            if (hestiaSuccess) {
                // Atualizar status no banco
                await this.update(id, { bloqueado: true });
                // Suspender emulador se existir
                const emulator = await this.emulator.findByServerId(id);
                if (emulator && emulator.status === 'running') {
                    await this.emulator.stopEmulator(emulator);
                }
                logger_1.Logger.info(`Servidor suspenso: ${server.usuario}`);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao suspender servidor:', error);
            return false;
        }
    }
    /**
     * Reativa servidor
     */
    async unsuspend(id) {
        try {
            const server = await this.findById(id);
            if (!server) {
                return false;
            }
            logger_1.Logger.info(`Reativando servidor: ${server.usuario}`);
            // Reativar no HestiaCP
            const hestiaSuccess = await this.hestiaCP.unsuspendAccount(server.usuario);
            if (hestiaSuccess) {
                // Atualizar status no banco
                await this.update(id, { bloqueado: false });
                logger_1.Logger.info(`Servidor reativado: ${server.usuario}`);
                return true;
            }
            return false;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao reativar servidor:', error);
            return false;
        }
    }
    /**
     * Instala CMS no servidor
     */
    async installCMS(serverId, cmsId) {
        try {
            const server = await this.findById(serverId);
            const cmsData = await this.cms.findById(cmsId);
            if (!server || !cmsData) {
                throw new Error('Servidor ou CMS não encontrados');
            }
            logger_1.Logger.info(`Instalando CMS ${cmsData.nome} no servidor ${server.usuario}`);
            // Implementar instalação da CMS via SSH
            // Esta é uma versão simplificada - em produção seria mais complexa
        }
        catch (error) {
            logger_1.Logger.error('Erro ao instalar CMS:', error);
            throw error;
        }
    }
    /**
     * Prepara emulador para o servidor
     */
    async prepareEmulator(serverId) {
        try {
            const server = await this.findById(serverId);
            if (!server) {
                return;
            }
            logger_1.Logger.info(`Preparando emulador para ${server.usuario}`);
            // Criar instância do emulador
            await this.emulator.createInstance(serverId, server.usuario);
            // Copiar arquivos base (se existir um diretório base)
            // await this.emulator.copyEmulatorFiles(instance, basePath)
            // Gerar configuração
            // await this.emulator.generateConfig(instance)
        }
        catch (error) {
            logger_1.Logger.error('Erro ao preparar emulador:', error);
            // Não lançar erro pois emulador pode ser configurado depois
        }
    }
    /**
     * Reinicia servidor completo (CMS + Emulador)
     */
    async restart(id) {
        try {
            const server = await this.findById(id);
            if (!server) {
                return false;
            }
            logger_1.Logger.info(`Reiniciando servidor: ${server.usuario}`);
            // Reiniciar emulador se existir
            const emulator = await this.emulator.findByServerId(id);
            if (emulator) {
                await this.emulator.restartEmulator(emulator);
            }
            // Reiniciar serviços no HestiaCP se necessário
            // await this.hestiaCP.restartService('nginx')
            // await this.hestiaCP.restartService('php-fpm')
            logger_1.Logger.info(`Servidor reiniciado: ${server.usuario}`);
            return true;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao reiniciar servidor:', error);
            return false;
        }
    }
    /**
     * Obtém estatísticas dos servidores
     */
    async getStatistics() {
        try {
            const servers = await this.findAll();
            const stats = {
                total: servers.length,
                active: servers.filter(s => !s.bloqueado).length,
                suspended: servers.filter(s => s.bloqueado).length,
                byPlan: {}
            };
            servers.forEach(server => {
                stats.byPlan[server.plano] = (stats.byPlan[server.plano] || 0) + 1;
            });
            return stats;
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas:', error);
            return { total: 0, active: 0, suspended: 0, byPlan: {} };
        }
    }
    /**
     * Lista servidores por plano
     */
    async findByPlan(planId) {
        try {
            const sql = `
        SELECT s.*, p.nome as plano_nome, p.vesta_nome, p.espaco
        FROM servidores s
        LEFT JOIN planos p ON p.id = s.plano
        WHERE s.plano = ?
        ORDER BY s.data_criacao DESC
      `;
            const rows = await this.db.query(sql, [planId]);
            return rows.map(row => ({
                id: row.id,
                cliente_email: row.cliente_email,
                usuario: row.usuario,
                senha: row.senha,
                bloqueado: row.bloqueado === 'sim',
                plano: row.plano,
                hotel_nome: row.hotel_nome,
                hotel_url: row.hotel_url,
                cms: row.cms || 'cosmic',
                porta_tcp: row.porta_tcp,
                porta_mus: row.porta_mus,
                porta_nitro: row.porta_nitro,
                data_criacao: new Date(row.data_criacao * 1000),
                created_at: new Date(row.created_at || Date.now()),
                updated_at: new Date(row.updated_at || Date.now())
            }));
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar servidores por plano:', error);
            return [];
        }
    }
    /**
     * Busca servidores por status
     */
    async findByStatus(suspended) {
        try {
            const servers = await this.findAll();
            return servers.filter(server => server.bloqueado === suspended);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar servidores por status:', error);
            return [];
        }
    }
}
exports.ServerService = ServerService;
//# sourceMappingURL=ServerService.js.map