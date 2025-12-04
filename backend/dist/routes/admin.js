"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ServerController_1 = require("@/controllers/ServerController");
const AuthController_1 = require("@/controllers/AuthController");
const EmulatorController_1 = require("@/controllers/EmulatorController");
const BackupController_1 = require("@/controllers/BackupController");
const AdminStatsController_1 = require("@/controllers/AdminStatsController");
const AdminApiKeyController_1 = require("@/controllers/AdminApiKeyController");
const ResellerController_1 = require("@/controllers/ResellerController");
const auth_1 = require("@/middleware/auth");
const router = (0, express_1.Router)();
// Helper function to convert Request to AuthRequest
function asAuthRequest(req) {
    return req;
}
const serverController = new ServerController_1.ServerController();
const authController = new AuthController_1.AuthController();
const emulatorController = new EmulatorController_1.EmulatorController();
const backupController = new BackupController_1.BackupController();
const adminStatsController = new AdminStatsController_1.AdminStatsController();
const adminApiKeyController = new AdminApiKeyController_1.AdminApiKeyController();
const resellerController = new ResellerController_1.ResellerController();
// Login de administrador (não requer autenticação)
router.post('/login', authController.login.bind(authController));
// Todas as outras rotas requerem autenticação
router.use(auth_1.authenticateToken);
// ===== GERENCIAMENTO DE SERVIDORES =====
router.post('/servers/:server_id/impersonate', (0, auth_1.requirePermission)('admin.impersonate'), serverController.impersonateUser.bind(serverController));
// ===== GERENCIAMENTO DE EMULADOR =====
router.get('/emulator', emulatorController.index.bind(emulatorController));
router.post('/emulator', emulatorController.store.bind(emulatorController));
router.get('/emulator/:serverId', emulatorController.show.bind(emulatorController));
router.post('/emulator/:serverId/start', emulatorController.start.bind(emulatorController));
router.post('/emulator/:serverId/stop', emulatorController.stop.bind(emulatorController));
router.post('/emulator/:serverId/restart', emulatorController.restart.bind(emulatorController));
router.get('/emulator/:serverId/status', emulatorController.status.bind(emulatorController));
router.get('/emulator/:serverId/logs', emulatorController.logs.bind(emulatorController));
router.post('/emulator/:serverId/command', emulatorController.command.bind(emulatorController));
router.get('/emulator/:serverId/plugins', emulatorController.plugins.bind(emulatorController));
router.delete('/emulator/:serverId', emulatorController.destroy.bind(emulatorController));
// ===== GERENCIAMENTO DE BACKUPS =====
router.get('/backups', backupController.index.bind(backupController));
router.post('/backups', backupController.store.bind(backupController));
router.get('/backups/:id/download', backupController.download.bind(backupController));
router.post('/backups/:id/restore', backupController.restore.bind(backupController));
router.delete('/backups/:id', backupController.destroy.bind(backupController));
router.get('/backups/settings', backupController.getSettings.bind(backupController));
router.put('/backups/settings', backupController.updateSettings.bind(backupController));
// ===== ESTATÍSTICAS E DASHBOARD =====
router.get('/stats', auth_1.requireAdmin, adminStatsController.stats.bind(adminStatsController));
router.get('/recent-hotels', auth_1.requireAdmin, adminStatsController.recentHotels.bind(adminStatsController));
router.get('/recent-logs', auth_1.requireAdmin, adminStatsController.recentLogs.bind(adminStatsController));
// ===== GERENCIAMENTO DE API KEYS =====
router.get('/api-keys', auth_1.requireAdmin, adminApiKeyController.index.bind(adminApiKeyController));
router.post('/api-keys', auth_1.requireAdmin, adminApiKeyController.store.bind(adminApiKeyController));
router.post('/api-keys/regenerate', auth_1.requireAdmin, adminApiKeyController.regenerate.bind(adminApiKeyController));
// ===== GERENCIAMENTO DE PLANOS DE REVENDEDORES =====
router.get('/resellers/plans', auth_1.requireAdmin, resellerController.getAllPlans.bind(resellerController));
router.post('/resellers/plans', auth_1.requireAdmin, resellerController.createPlan.bind(resellerController));
router.put('/resellers/plans/:id', auth_1.requireAdmin, resellerController.updatePlan.bind(resellerController));
router.delete('/resellers/plans/:id', auth_1.requireAdmin, resellerController.deletePlan.bind(resellerController));
// ===== GERENCIAMENTO DE CONTAS DE REVENDEDORES =====
router.get('/resellers/accounts', auth_1.requireAdmin, resellerController.getAccounts.bind(resellerController));
router.post('/resellers/accounts', auth_1.requireAdmin, resellerController.createAccount.bind(resellerController));
router.put('/resellers/accounts/:id', auth_1.requireAdmin, resellerController.updateAccount.bind(resellerController));
router.delete('/resellers/accounts/:id', auth_1.requireAdmin, resellerController.deleteAccount.bind(resellerController));
exports.default = router;
//# sourceMappingURL=admin.js.map