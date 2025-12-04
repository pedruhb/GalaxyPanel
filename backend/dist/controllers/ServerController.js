"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServerController = void 0;
const ServerService_1 = require("@/services/ServerService");
const ResellerService_1 = require("@/services/ResellerService");
const UserService_1 = require("@/services/UserService");
const AuditService_1 = require("@/services/AuditService");
const LogService_1 = require("@/services/LogService");
const HestiaCPService_1 = require("@/services/HestiaCPService");
const logger_1 = require("@/utils/logger");
class ServerController {
    constructor() {
        this.serverService = new ServerService_1.ServerService();
        this.resellerService = new ResellerService_1.ResellerService();
        this.userService = new UserService_1.UserService();
        this.auditService = new AuditService_1.AuditService();
        this.logService = new LogService_1.LogService();
        this.hestiaCPService = new HestiaCPService_1.HestiaCPService();
    }
    /**
     * Lista todos os servidores
     */
    async index(req, res) {
        try {
            const servers = await this.serverService.findAll();
            // Enriquecer dados com informações do dono
            const enrichedServers = await Promise.all(servers.map(async (server) => {
                let ownerInfo = null;
                if (server.reseller_id) {
                    // Buscar informações do revendedor
                    const reseller = await this.resellerService.getAccountById(server.reseller_id);
                    if (reseller) {
                        const user = await this.userService.findById(reseller.user_id);
                        ownerInfo = {
                            type: 'reseller',
                            id: reseller.user_id,
                            name: user?.username || 'Revendedor',
                            account_id: reseller.id
                        };
                    }
                }
                else {
                    // É um servidor admin
                    ownerInfo = {
                        type: 'admin',
                        id: 1, // Admin principal
                        name: 'Administrador',
                        account_id: null
                    };
                }
                return {
                    ...server,
                    owner: ownerInfo
                };
            }));
            const response = {
                success: true,
                data: enrichedServers
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao listar servidores:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Busca servidor por ID
     */
    async show(req, res) {
        try {
            const { id } = req.params;
            const serverId = parseInt(id);
            if (isNaN(serverId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            const server = await this.serverService.findById(serverId);
            if (!server) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            const response = {
                success: true,
                data: server
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar servidor:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Cria um novo servidor
     */
    async store(req, res) {
        try {
            const data = req.body;
            const currentUser = req.user;
            // Validações básicas
            if (!data.hotel_name?.trim() || !data.usuario?.trim() || !data.cliente_email?.trim() ||
                !data.hotel_url?.trim() || !data.senha?.trim() || !data.plano) {
                res.status(400).json({
                    success: false,
                    message: 'Campos obrigatórios não preenchidos',
                    errors: {
                        hotel_name: !data.hotel_name?.trim() ? 'Nome do hotel é obrigatório' : undefined,
                        usuario: !data.usuario?.trim() ? 'Usuário é obrigatório' : undefined,
                        cliente_email: !data.cliente_email?.trim() ? 'Email é obrigatório' : undefined,
                        hotel_url: !data.hotel_url?.trim() ? 'URL do hotel é obrigatória' : undefined,
                        senha: !data.senha?.trim() ? 'Senha é obrigatória' : undefined,
                        plano: !data.plano ? 'Plano é obrigatório' : undefined
                    }
                });
                return;
            }
            // Validar formato do email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(data.cliente_email)) {
                res.status(400).json({
                    success: false,
                    message: 'Email inválido',
                    errors: { cliente_email: 'Formato de email inválido' }
                });
                return;
            }
            // Validar usuário (apenas letras, números e underscore)
            if (!/^[a-zA-Z0-9_]+$/.test(data.usuario)) {
                res.status(400).json({
                    success: false,
                    message: 'Usuário inválido',
                    errors: { usuario: 'Usuário deve conter apenas letras, números e underscore' }
                });
                return;
            }
            // Verificar se usuário já existe
            const existingServer = await this.serverService.findByUsername(data.usuario);
            if (existingServer) {
                res.status(409).json({
                    success: false,
                    message: 'Usuário já existe',
                    errors: { usuario: 'Este usuário já está em uso' }
                });
                return;
            }
            // Verificar se é um revendedor e validar limites
            if (currentUser?.role === 'reseller') {
                const resellerAccount = await this.resellerService.getAccountByUsername(currentUser.username);
                if (!resellerAccount) {
                    res.status(403).json({
                        success: false,
                        message: 'Conta de revendedor não encontrada'
                    });
                    return;
                }
                if (!resellerAccount.is_active) {
                    res.status(403).json({
                        success: false,
                        message: 'Conta de revendedor está inativa'
                    });
                    return;
                }
                // Verificar limites
                const limits = await this.resellerService.checkLimits(resellerAccount.id);
                if (!limits.can_create_hotel) {
                    res.status(403).json({
                        success: false,
                        message: 'Limite de criação de hotéis atingido ou conta sem espaço suficiente',
                        data: {
                            limits,
                            plan: resellerAccount.plan
                        }
                    });
                    return;
                }
                // Definir o email do cliente como o email do revendedor para rastreamento
                data.cliente_email = resellerAccount.email;
                logger_1.Logger.info(`Revendedor ${currentUser.username} criando hotel: ${data.hotel_name}`);
            }
            const server = await this.serverService.create(data);
            // Integrar com HestiaCP se habilitado
            if (process.env.HESTIA_ENABLED === 'true') {
                try {
                    logger_1.Logger.info(`Integrando servidor com HestiaCP: ${data.usuario}`);
                    // Criar conta no HestiaCP
                    await this.hestiaCPService.createAccount({
                        username: data.usuario,
                        domain: data.hotel_url.replace(/^https?:\/\//, ''),
                        email: data.cliente_email,
                        package: 'habbo_basic', // Pode ser configurado por plano
                        password: data.senha
                    });
                    // Criar banco de dados no HestiaCP
                    await this.hestiaCPService.createDatabase({
                        name: `habbo_${data.usuario}`,
                        user: `habbo_${data.usuario}`,
                        password: this.generateRandomPassword()
                    });
                    // Criar conta FTP
                    await this.hestiaCPService.createFTPAccount(data.usuario, data.senha, data.hotel_url.replace(/^https?:\/\//, ''));
                    // Criar SSL se disponível
                    try {
                        await this.hestiaCPService.createSSL(data.usuario, data.hotel_url.replace(/^https?:\/\//, ''));
                    }
                    catch (sslError) {
                        logger_1.Logger.warn('SSL não pôde ser criado:', sslError);
                    }
                    logger_1.Logger.info(`Servidor integrado com HestiaCP: ${data.usuario}`);
                }
                catch (hestiaError) {
                    logger_1.Logger.error('Erro na integração com HestiaCP:', hestiaError);
                    // Não falhar a criação do servidor por causa do HestiaCP
                }
            }
            // Se foi criado por um revendedor, atualizar o uso
            if (currentUser?.role === 'reseller') {
                try {
                    const resellerAccount = await this.resellerService.getAccountByUsername(currentUser.username);
                    if (resellerAccount) {
                        // Estimar uso de disco (pode ser ajustado baseado no plano do servidor)
                        const estimatedDiskUsage = 100; // MB - pode ser calculado baseado no plano
                        await this.resellerService.updateUsage(resellerAccount.id, resellerAccount.used_disk_space + estimatedDiskUsage);
                    }
                }
                catch (error) {
                    logger_1.Logger.warn('Erro ao atualizar uso do revendedor:', error);
                    // Não falhar a criação por causa disso
                }
            }
            // Registrar log de auditoria
            await this.logService.logAdminAction(currentUser.id, 'SERVER_CREATED', `Servidor "${data.hotel_name}" criado para usuário "${data.usuario}"`, server.id);
            const response = {
                success: true,
                message: 'Servidor criado com sucesso',
                data: server
            };
            res.status(201).json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar servidor:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Troca o domínio de um servidor
     */
    async changeDomain(req, res) {
        try {
            const { id } = req.params;
            const serverId = parseInt(id);
            if (isNaN(serverId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            const { new_domain } = req.body;
            if (!new_domain || typeof new_domain !== 'string') {
                res.status(400).json({
                    success: false,
                    message: 'Novo domínio é obrigatório'
                });
                return;
            }
            // Validar formato do domínio
            const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}$/;
            const cleanDomain = new_domain.replace(/^https?:\/\//, '');
            if (!domainRegex.test(cleanDomain)) {
                res.status(400).json({
                    success: false,
                    message: 'Formato de domínio inválido'
                });
                return;
            }
            const server = await this.serverService.changeDomain(serverId, cleanDomain, req.user.id);
            if (!server) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            // Registrar log de auditoria
            await this.logService.logAdminAction(req.user.id, 'SERVER_DOMAIN_CHANGED', `Domínio do servidor "${server.hotel_name || server.hotel_nome}" alterado para "${cleanDomain}"`, server.id);
            const response = {
                success: true,
                message: 'Domínio alterado com sucesso',
                data: server
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao trocar domínio:', error);
            const statusCode = error.message?.includes('já está sendo usado') ? 409 : 500;
            res.status(statusCode).json({
                success: false,
                message: error.message || 'Erro ao trocar domínio'
            });
        }
    }
    /**
     * Atualiza servidor
     */
    async update(req, res) {
        try {
            const { id } = req.params;
            const serverId = parseInt(id);
            if (isNaN(serverId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            const data = req.body;
            const server = await this.serverService.update(serverId, data);
            if (!server) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            // Registrar log de auditoria
            await this.logService.logAdminAction(req.user.id, 'SERVER_UPDATED', `Servidor "${server.hotel_name || server.hotel_nome}" foi atualizado`, server.id);
            const response = {
                success: true,
                message: 'Servidor atualizado com sucesso',
                data: server
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar servidor:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Remove servidor
     */
    async destroy(req, res) {
        try {
            const { id } = req.params;
            const serverId = parseInt(id);
            if (isNaN(serverId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            // Buscar servidor antes de deletar para log
            const serverToDelete = await this.serverService.findById(serverId);
            const deleted = await this.serverService.delete(serverId);
            if (!deleted) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            // Registrar log de auditoria
            if (serverToDelete) {
                await this.logService.logAdminAction(req.user.id, 'SERVER_DELETED', `Servidor "${serverToDelete.hotel_name || serverToDelete.hotel_nome}" foi removido`, serverId);
            }
            const response = {
                success: true,
                message: 'Servidor removido com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao remover servidor:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Suspende servidor
     */
    async suspend(req, res) {
        try {
            const { id } = req.params;
            const serverId = parseInt(id);
            if (isNaN(serverId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            // Buscar servidor antes de suspender para log
            const serverToSuspend = await this.serverService.findById(serverId);
            const success = await this.serverService.suspend(serverId);
            if (!success) {
                res.status(500).json({
                    success: false,
                    message: 'Falha ao suspender servidor'
                });
                return;
            }
            // Registrar log de auditoria
            if (serverToSuspend) {
                await this.logService.logAdminAction(req.user.id, 'SERVER_SUSPENDED', `Servidor "${serverToSuspend.hotel_name || serverToSuspend.hotel_nome}" foi suspenso`, serverId);
            }
            const response = {
                success: true,
                message: 'Servidor suspenso com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao suspender servidor:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Reativa servidor
     */
    async unsuspend(req, res) {
        try {
            const { id } = req.params;
            const serverId = parseInt(id);
            if (isNaN(serverId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            // Buscar servidor antes de reativar para log
            const serverToUnsuspend = await this.serverService.findById(serverId);
            const success = await this.serverService.unsuspend(serverId);
            if (!success) {
                res.status(500).json({
                    success: false,
                    message: 'Falha ao reativar servidor'
                });
                return;
            }
            // Registrar log de auditoria
            if (serverToUnsuspend) {
                await this.logService.logAdminAction(req.user.id, 'SERVER_UNSUSPENDED', `Servidor "${serverToUnsuspend.hotel_name || serverToUnsuspend.hotel_nome}" foi reativado`, serverId);
            }
            const response = {
                success: true,
                message: 'Servidor reativado com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao reativar servidor:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Reinicia servidor
     */
    async restart(req, res) {
        try {
            const { id } = req.params;
            const serverId = parseInt(id);
            if (isNaN(serverId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            // Buscar servidor antes de reiniciar para log
            const serverToRestart = await this.serverService.findById(serverId);
            const success = await this.serverService.restart(serverId);
            if (!success) {
                res.status(500).json({
                    success: false,
                    message: 'Falha ao reiniciar servidor'
                });
                return;
            }
            // Registrar log de auditoria
            if (serverToRestart) {
                await this.logService.logAdminAction(req.user.id, 'SERVER_RESTARTED', `Servidor "${serverToRestart.hotel_name || serverToRestart.hotel_nome}" foi reiniciado`, serverId);
            }
            const response = {
                success: true,
                message: 'Servidor reiniciado com sucesso'
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao reiniciar servidor:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Obtém estatísticas dos servidores
     */
    async statistics(req, res) {
        try {
            const stats = await this.serverService.getStatistics();
            const response = {
                success: true,
                data: stats
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao obter estatísticas:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Lista servidores por plano
     */
    async byPlan(req, res) {
        try {
            const { planId } = req.params;
            const planIdNum = parseInt(planId);
            if (isNaN(planIdNum)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do plano inválido'
                });
                return;
            }
            const servers = await this.serverService.findByPlan(planIdNum);
            const response = {
                success: true,
                data: servers
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar servidores por plano:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Lista servidores ativos/inativos
     */
    async byStatus(req, res) {
        try {
            const { status } = req.params;
            const suspended = status === 'suspended';
            const servers = await this.serverService.findByStatus(suspended);
            const response = {
                success: true,
                data: servers
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao buscar servidores por status:', error);
            res.status(500).json({
                success: false,
                message: 'Erro interno do servidor'
            });
        }
    }
    /**
     * Iniciar personificação (login como usuário do servidor)
     */
    async impersonateUser(req, res) {
        try {
            const { server_id } = req.params;
            const serverId = parseInt(server_id);
            if (isNaN(serverId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID do servidor inválido'
                });
                return;
            }
            // Buscar servidor
            const server = await this.serverService.findById(serverId);
            if (!server) {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
                return;
            }
            // Verificar permissões
            if (req.user?.role === 'user') {
                res.status(403).json({
                    success: false,
                    message: 'Usuários normais não podem personificar outros usuários'
                });
                return;
            }
            if (req.user?.role === 'reseller' && server.reseller_id !== req.user.resellerId) {
                res.status(403).json({
                    success: false,
                    message: 'Você não tem permissão para personificar usuários deste servidor'
                });
                return;
            }
            // Buscar usuário do servidor
            const serverUser = await this.userService.findByEmail(server.client_email);
            if (!serverUser) {
                res.status(404).json({
                    success: false,
                    message: 'Usuário do servidor não encontrado'
                });
                return;
            }
            // Iniciar personificação
            const session = await this.auditService.startImpersonation(req.user.id, req.user.role === 'admin' ? 'admin' : 'reseller', serverUser.id, 'user', req.ip, req.get('User-Agent') || '');
            const response = {
                success: true,
                message: 'Personificação iniciada com sucesso',
                data: {
                    session,
                    impersonation_token: session.session_token,
                    target_user: {
                        id: serverUser.id,
                        username: serverUser.username,
                        email: serverUser.email,
                        server: {
                            id: server.id,
                            hotel_name: server.hotel_name,
                            hotel_url: server.hotel_url
                        }
                    }
                }
            };
            res.json(response);
        }
        catch (error) {
            logger_1.Logger.error('Erro ao iniciar personificação:', error);
            res.status(error.status || 500).json({
                success: false,
                message: error.message || 'Erro ao iniciar personificação'
            });
        }
    }
    generateRandomPassword(length = 16) {
        const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        let password = '';
        for (let i = 0; i < length; i++) {
            password += charset.charAt(Math.floor(Math.random() * charset.length));
        }
        return password;
    }
    /**
     * Criar servidor
     */
    async create(req, res) {
        try {
            const serverData = req.body;
            const currentUser = req.user;
            const server = await this.serverService.create(serverData, currentUser.id);
            res.json({
                success: true,
                data: server,
                message: 'Servidor criado com sucesso'
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao criar servidor:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Atualizar status do servidor
     */
    async updateStatus(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body;
            const currentUser = req.user;
            const serverId = parseInt(id);
            if (isNaN(serverId)) {
                res.status(400).json({
                    success: false,
                    message: 'ID inválido'
                });
                return;
            }
            // Implementar lógica de atualização de status
            const success = status === 'active' ?
                await this.serverService.unsuspend(serverId) :
                await this.serverService.suspendServer(serverId, currentUser.id || 0);
            if (success) {
                res.json({
                    success: true,
                    message: `Servidor ${status === 'active' ? 'ativado' : 'suspenso'} com sucesso`
                });
            }
            else {
                res.status(404).json({
                    success: false,
                    message: 'Servidor não encontrado'
                });
            }
        }
        catch (error) {
            logger_1.Logger.error('Erro ao atualizar status do servidor:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
    /**
     * Verificar limites do revendedor
     */
    async checkLimits(req, res) {
        try {
            const currentUser = req.user;
            if (currentUser.role !== 'reseller') {
                res.status(403).json({
                    success: false,
                    message: 'Apenas revendedores podem verificar limites'
                });
                return;
            }
            const limits = await this.resellerService.checkLimits(currentUser.id);
            res.json({
                success: true,
                data: limits
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao verificar limites:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Erro interno do servidor'
            });
        }
    }
}
exports.ServerController = ServerController;
//# sourceMappingURL=ServerController.js.map