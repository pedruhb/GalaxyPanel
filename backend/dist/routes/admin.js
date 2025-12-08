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
const express_1 = require("express");
const ServerController_1 = require("../controllers/ServerController");
const AuthController_1 = require("../controllers/AuthController");
const EmulatorController_1 = require("../controllers/EmulatorController");
const BackupController_1 = require("../controllers/BackupController");
const AdminStatsController_1 = require("../controllers/AdminStatsController");
const AdminApiKeyController_1 = require("../controllers/AdminApiKeyController");
const ResellerController_1 = require("../controllers/ResellerController");
const CMSController_1 = require("../controllers/CMSController");
const PlanController_1 = require("../controllers/PlanController");
const DatabaseController_1 = require("../controllers/DatabaseController");
const AuditController_1 = require("../controllers/AuditController");
const PluginController_1 = require("../controllers/PluginController");
const BadgeController_1 = require("../controllers/BadgeController");
const TextController_1 = require("../controllers/TextController");
const rateLimiter_1 = require("../middleware/rateLimiter");
const EmulatorConfigController_1 = require("../controllers/EmulatorConfigController");
const MessageController_1 = require("../controllers/MessageController");
const UserApiController_1 = require("../controllers/UserApiController");
const LogController_1 = require("../controllers/LogController");
const auth_1 = require("../middleware/auth");
// ===== ROUTER PRINCIPAL =====
const router = (0, express_1.Router)();
// Helper function to convert Request to AuthRequest
function asAuthRequest(req) {
    return req;
}
// ===== CONTROLLERS =====
const serverController = new ServerController_1.ServerController();
const authController = new AuthController_1.AuthController();
const emulatorController = new EmulatorController_1.EmulatorController();
const backupController = new BackupController_1.BackupController();
const adminStatsController = new AdminStatsController_1.AdminStatsController();
const adminApiKeyController = new AdminApiKeyController_1.AdminApiKeyController();
const resellerController = new ResellerController_1.ResellerController();
const cmsController = new CMSController_1.CMSController();
const planController = new PlanController_1.PlanController();
const databaseController = new DatabaseController_1.DatabaseController();
const pluginController = new PluginController_1.PluginController();
const badgeController = new BadgeController_1.BadgeController();
const textController = new TextController_1.TextController();
const configController = new EmulatorConfigController_1.EmulatorConfigController();
const messageController = new MessageController_1.MessageController();
const userApiController = new UserApiController_1.UserApiController();
const logController = new LogController_1.LogController();
// ===== SEM MIDDLEWARES GLOBAIS =====
// Autenticação será aplicada individualmente em cada rota que precisar
// ===== ROTAS =====
// Login de administrador (pública - sem middlewares)
router.post('/login', authController.adminLogin.bind(authController));
// ===== GERENCIAMENTO DE SERVIDORES =====
router.get('/servers', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.servers.view'), userApiController.listServers.bind(userApiController));
router.post('/servers', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.servers.create'), userApiController.createServer.bind(userApiController));
router.get('/servers/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.servers.view'), userApiController.getServer.bind(userApiController));
router.put('/servers/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.servers.edit'), serverController.update.bind(serverController));
router.delete('/servers/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.servers.delete'), userApiController.deleteServer.bind(userApiController));
router.post('/servers/:id/start', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.servers.control'), serverController.updateStatus.bind(serverController));
router.post('/servers/:id/stop', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.servers.control'), serverController.updateStatus.bind(serverController));
router.post('/servers/:id/restart', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.servers.control'), serverController.updateStatus.bind(serverController));
router.get('/servers/:id/status', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.servers.view'), userApiController.getEmulatorStatus.bind(userApiController));
router.get('/servers/:id/logs', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.servers.view'), logController.getServerLogs.bind(logController));
router.post('/servers/:server_id/impersonate', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.impersonate'), serverController.impersonateUser.bind(serverController));
// ===== GERENCIAMENTO DE EMULADOR =====
router.get('/emulator', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.index.bind(emulatorController));
router.post('/emulator', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.store.bind(emulatorController));
router.get('/emulator/:serverId', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.show.bind(emulatorController));
router.post('/emulator/:serverId/start', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.start.bind(emulatorController));
router.post('/emulator/:serverId/stop', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.stop.bind(emulatorController));
router.post('/emulator/:serverId/restart', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.restart.bind(emulatorController));
router.get('/emulator/:serverId/status', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.status.bind(emulatorController));
router.get('/emulator/:serverId/logs', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.logs.bind(emulatorController));
router.post('/emulator/:serverId/command', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.command.bind(emulatorController));
router.get('/emulator/:serverId/plugins', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.plugins.bind(emulatorController));
router.delete('/emulator/:serverId', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, emulatorController.destroy.bind(emulatorController));
// ===== GERENCIAMENTO DE BACKUPS =====
router.get('/backups', backupController.index.bind(backupController));
router.post('/backups', backupController.store.bind(backupController));
router.get('/backups/:id/download', backupController.download.bind(backupController));
router.post('/backups/:id/restore', backupController.restore.bind(backupController));
router.delete('/backups/:id', backupController.destroy.bind(backupController));
router.get('/backups/settings', backupController.getSettings.bind(backupController));
router.put('/backups/settings', backupController.updateSettings.bind(backupController));
// ===== ESTATÍSTICAS E DASHBOARD =====
router.get('/stats', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, adminStatsController.stats.bind(adminStatsController));
router.get('/recent-hotels', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, adminStatsController.recentHotels.bind(adminStatsController));
router.get('/recent-logs', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, adminStatsController.recentLogs.bind(adminStatsController));
// ===== GERENCIAMENTO DE API KEYS =====
router.get('/api-keys', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, adminApiKeyController.index.bind(adminApiKeyController));
router.post('/api-keys', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, adminApiKeyController.store.bind(adminApiKeyController));
router.post('/api-keys/regenerate', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, adminApiKeyController.regenerate.bind(adminApiKeyController));
// ===== GERENCIAMENTO DE PLANOS DE REVENDEDORES =====
router.get('/resellers/plans', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, resellerController.getAllPlans.bind(resellerController));
router.post('/resellers/plans', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, resellerController.createPlan.bind(resellerController));
router.put('/resellers/plans/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, resellerController.updatePlan.bind(resellerController));
router.delete('/resellers/plans/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, resellerController.deletePlan.bind(resellerController));
// ===== GERENCIAMENTO DE CONTAS DE REVENDEDORES =====
router.get('/resellers/accounts', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, resellerController.getAccounts.bind(resellerController));
router.post('/resellers/accounts', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, resellerController.createAccount.bind(resellerController));
router.put('/resellers/accounts/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, resellerController.updateAccount.bind(resellerController));
router.delete('/resellers/accounts/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, resellerController.deleteAccount.bind(resellerController));
// ===== GERENCIAMENTO DE CMS =====
router.get('/cms', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.cms.view'), cmsController.index.bind(cmsController));
router.get('/cms/search', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.cms.view'), cmsController.findByTypeAndPlan.bind(cmsController));
router.get('/cms/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.cms.view'), cmsController.show.bind(cmsController));
router.get('/cms/:id/download', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.cms.download'), rateLimiter_1.heavyOperationRateLimit, cmsController.download.bind(cmsController));
router.post('/cms', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.cms.create'), rateLimiter_1.createRateLimit, cmsController.uploadFile(), cmsController.store.bind(cmsController));
router.put('/cms/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.cms.edit'), rateLimiter_1.createRateLimit, cmsController.uploadFile(), cmsController.update.bind(cmsController));
router.delete('/cms/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.cms.delete'), rateLimiter_1.heavyOperationRateLimit, cmsController.destroy.bind(cmsController));
router.patch('/cms/:id/default', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.cms.edit'), cmsController.setDefault.bind(cmsController));
// ===== GERENCIAMENTO DE PLANOS =====
router.get('/plans', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.plans.manage'), planController.index.bind(planController));
router.get('/plans/hestia-packages', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.plans.manage'), async (req, res) => {
    try {
        const { HestiaCPService } = await Promise.resolve().then(() => __importStar(require('../services/HestiaCPService')));
        const hestiaService = new HestiaCPService();
        const rawPackages = await hestiaService.listPackages();
        // Filtrar apenas packages com SHELL = "bash" e extrair informações relevantes
        const filteredPackages = [];
        if (rawPackages && typeof rawPackages === 'object') {
            for (const [packageName, packageData] of Object.entries(rawPackages)) {
                if (packageData && typeof packageData === 'object' && packageData.SHELL === 'bash') {
                    filteredPackages.push({
                        name: packageName,
                        diskQuota: parseInt(packageData.DISK_QUOTA) || 0,
                        shell: packageData.SHELL
                    });
                }
            }
        }
        res.json({
            success: true,
            data: filteredPackages
        });
    }
    catch (error) {
        console.error('Erro ao listar packages Hestia:', error);
        // Fallback para packages padrão quando HestiaCP não estiver disponível
        res.json({
            success: true,
            data: [
                { name: 'habbo_1', diskQuota: 2048, shell: 'bash' },
                { name: 'habbo_2', diskQuota: 4096, shell: 'bash' },
                { name: 'habbo_3', diskQuota: 6144, shell: 'bash' },
                { name: 'habbo_4', diskQuota: 10240, shell: 'bash' },
                { name: 'habbo_5', diskQuota: 20480, shell: 'bash' }
            ]
        });
    }
});
router.post('/plans', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.plans.manage'), planController.create.bind(planController));
router.get('/plans/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.plans.manage'), planController.show.bind(planController));
router.put('/plans/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.plans.manage'), planController.update.bind(planController));
router.delete('/plans/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.plans.manage'), planController.delete.bind(planController));
// ===== GERENCIAMENTO DE RELEASES DE DATABASE =====
router.get('/database', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.database.view'), databaseController.index.bind(databaseController));
router.get('/database/latest-active', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.database.view'), databaseController.getLatestActive.bind(databaseController));
router.get('/database/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.database.view'), databaseController.show.bind(databaseController));
router.post('/database', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.database.create'), databaseController.uploadFile(), databaseController.create.bind(databaseController));
router.put('/database/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.database.edit'), databaseController.update.bind(databaseController));
router.delete('/database/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.database.delete'), databaseController.destroy.bind(databaseController));
router.get('/database/:id/download', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.database.download'), databaseController.download.bind(databaseController));
router.post('/database/execute-active/:serverId', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.database.execute'), databaseController.executeActiveOnServer.bind(databaseController));
router.post('/database/:id/execute/:serverId', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.database.execute'), databaseController.executeOnServer.bind(databaseController));
router.get('/database/stats/overview', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.database.view'), databaseController.stats.bind(databaseController));
// ===== AUDITORIA E LOGS =====
router.get('/audit', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('audit.view'), AuditController_1.auditController.index.bind(AuditController_1.auditController));
router.get('/audit/stats', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('audit.view'), AuditController_1.auditController.stats.bind(AuditController_1.auditController));
router.get('/audit/report', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('audit.view'), AuditController_1.auditController.report.bind(AuditController_1.auditController));
router.get('/audit/export', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('audit.export'), AuditController_1.auditController.export.bind(AuditController_1.auditController));
router.post('/audit/impersonate/start', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('audit.impersonate'), AuditController_1.auditController.startImpersonation.bind(AuditController_1.auditController));
router.post('/audit/impersonate/end', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('audit.impersonate'), AuditController_1.auditController.endImpersonation.bind(AuditController_1.auditController));
router.get('/audit/impersonate/sessions', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('audit.impersonate'), AuditController_1.auditController.getImpersonationSessions.bind(AuditController_1.auditController));
router.post('/audit/cleanup', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('audit.admin'), AuditController_1.auditController.cleanup.bind(AuditController_1.auditController));
// ===== MENSAGENS DO SISTEMA =====
router.get('/messages', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.messages.view'), messageController.index.bind(messageController));
router.post('/messages', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.messages.create'), messageController.create.bind(messageController));
router.put('/messages/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.messages.edit'), messageController.update.bind(messageController));
router.patch('/messages/:id/toggle', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.messages.edit'), messageController.toggleActive.bind(messageController));
router.delete('/messages/:id', auth_1.authenticateToken, auth_1.loadPermissions, auth_1.requireAdminSession, (0, auth_1.requirePermission)('admin.messages.delete'), messageController.delete.bind(messageController));
exports.default = router;
//# sourceMappingURL=admin.js.map