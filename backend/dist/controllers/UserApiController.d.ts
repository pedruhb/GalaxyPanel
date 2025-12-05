import { Request, Response } from 'express';
import { AuthRequest } from '../types/index';
import multer from 'multer';
export declare class UserApiController {
    private apiKeyService;
    private emulatorService;
    private badgeService;
    private serverService;
    private resellerService;
    private backupService;
    private hotelLogsService;
    private hotelDashboardService;
    private userService;
    private hestiaService;
    private db;
    constructor();
    /**
     * Obter API key principal do usuário
     */
    getApiKey(req: any, res: Response): Promise<void>;
    /**
     * Regenerar API key principal
     */
    regenerateApiKey(req: any, res: Response): Promise<void>;
    /**
     * Listar API keys do usuário
     */
    listApiKeys(req: any, res: Response): Promise<void>;
    /**
     * Criar nova API key
     */
    createApiKey(req: any, res: Response): Promise<void>;
    /**
     * Atualizar API key
     */
    updateApiKey(req: any, res: Response): Promise<void>;
    /**
     * Deletar API key
     */
    deleteApiKey(req: any, res: Response): Promise<void>;
    /**
     * Obter estatísticas da API
     */
    getApiStats(req: any, res: Response): Promise<void>;
    /**
     * Alterar senha do usuário
     */
    changePassword(req: any, res: Response): Promise<void>;
    /**
     * Obter status do emulador
     */
    getEmulatorStatus(req: any, res: Response): Promise<void>;
    /**
     * Iniciar emulador
     */
    startEmulator(req: any, res: Response): Promise<void>;
    /**
     * Parar emulador
     */
    stopEmulator(req: any, res: Response): Promise<void>;
    /**
     * Reiniciar emulador
     */
    restartEmulator(req: any, res: Response): Promise<void>;
    /**
     * Listar badges do usuário
     */
    listBadges(req: any, res: Response): Promise<void>;
    /**
     * Upload de badge
     */
    /**
     * Listar servidores
     */
    listServers(req: any, res: Response): Promise<void>;
    /**
     * Obter servidor por ID
     */
    getServer(req: any, res: Response): Promise<void>;
    /**
     * Criar novo servidor
     */
    createServer(req: any, res: Response): Promise<void>;
    /**
     * Suspender servidor
     */
    suspendServer(req: any, res: Response): Promise<void>;
    /**
     * Ativar servidor
     */
    activateServer(req: any, res: Response): Promise<void>;
    /**
     * Remover servidor
     */
    deleteServer(req: any, res: Response): Promise<void>;
    /**
     * Listar revendedores
     */
    listResellers(req: any, res: Response): Promise<void>;
    /**
     * Listar planos disponíveis
     */
    listPlans(req: any, res: Response): Promise<void>;
    /**
     * Enviar mensagem
     */
    sendMessage(req: any, res: Response): Promise<void>;
    /**
     * Obter estatísticas do sistema
     */
    getStats(req: any, res: Response): Promise<void>;
    uploadBadge(req: any, res: Response): Promise<void>;
    /**
     * Deletar badge
     */
    deleteBadge(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Listar backups do servidor do usuário
     */
    listBackups(req: any, res: Response): Promise<void>;
    /**
     * Criar backup do servidor do usuário
     */
    createBackup(req: any, res: Response): Promise<void>;
    /**
     * Verificar status de backup
     */
    checkBackupStatus(req: any, res: Response): Promise<void>;
    /**
     * Restaurar backup do servidor do usuário
     */
    restoreBackup(req: any, res: Response): Promise<void>;
    /**
     * Listar todos os logs do servidor do usuário
     */
    listAllLogs(req: any, res: Response): Promise<void>;
    /**
     * Listar logs de chat do servidor do usuário
     */
    listChatLogs(req: any, res: Response): Promise<void>;
    /**
     * Listar logs do console do servidor do usuário
     */
    listConsoleLogs(req: any, res: Response): Promise<void>;
    /**
     * Listar logs de login do servidor do usuário
     */
    listLoginLogs(req: any, res: Response): Promise<void>;
    /**
     * Listar logs de compras do servidor do usuário
     */
    listPurchaseLogs(req: any, res: Response): Promise<void>;
    /**
     * Listar logs de staff do servidor do usuário
     */
    listStaffLogs(req: any, res: Response): Promise<void>;
    /**
     * Obter estatísticas dos logs do servidor do usuário
     */
    getHotelLogStats(req: any, res: Response): Promise<void>;
    /**
     * Obter dados completos do dashboard do hotel
     */
    getDashboardData(req: any, res: Response): Promise<void>;
    /**
     * Obter estatísticas do hotel
     */
    getHotelStats(req: any, res: Response): Promise<void>;
    /**
     * Obter dados de atividade de usuários
     */
    getUserActivityData(req: any, res: Response): Promise<void>;
    /**
     * Obter dados de receita
     */
    getRevenueData(req: any, res: Response): Promise<void>;
    /**
     * Obter top usuários
     */
    getTopUsers(req: any, res: Response): Promise<void>;
    /**
     * Obter mensagens recentes
     */
    getRecentMessages(req: any, res: Response): Promise<void>;
    /**
     * Listar usuários do servidor do usuário
     */
    listHotelUsers(req: any, res: Response): Promise<void>;
    /**
     * Buscar um usuário específico do hotel
     */
    getHotelUser(req: any, res: Response): Promise<void>;
    /**
     * Atualizar um usuário do hotel
     */
    updateHotelUser(req: any, res: Response): Promise<void>;
    /**
     * Listar permissões disponíveis no hotel
     */
    listHotelPermissions(req: any, res: Response): Promise<void>;
    /**
     * Obter informações do servidor do usuário (FTP, domínio, etc.)
     */
    getServerInfo(req: any, res: Response): Promise<void>;
    /**
     * Middleware para autenticação via API key
     */
    static authenticateApiKey(req: Request, res: Response, next: Function): Promise<void>;
    /**
     * Middleware para logging da API
     */
    static logApiRequest(req: Request, res: Response, next: Function): Promise<void>;
    /**
     * Obter informações de acesso ao banco de dados
     */
    getDatabaseAccess(req: any, res: Response): Promise<void>;
}
export declare const badgeUpload: multer.Multer;
//# sourceMappingURL=UserApiController.d.ts.map