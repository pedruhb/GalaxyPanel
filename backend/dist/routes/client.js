"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ServerController_1 = require("../controllers/ServerController");
const BackupController_1 = require("../controllers/BackupController");
const FileManagerController_1 = require("../controllers/FileManagerController");
const LogController_1 = require("../controllers/LogController");
const MobisController_1 = require("../controllers/MobisController");
const BadgeController_1 = require("../controllers/BadgeController");
const UserController_1 = require("../controllers/UserController");
const PluginController_1 = require("../controllers/PluginController");
const TextController_1 = require("../controllers/TextController");
const EmulatorConfigController_1 = require("../controllers/EmulatorConfigController");
const UserApiController_1 = require("../controllers/UserApiController");
const ReinstallController_1 = require("../controllers/ReinstallController");
const UserManagementController_1 = require("../controllers/UserManagementController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Controllers
const serverController = new ServerController_1.ServerController();
const backupController = new BackupController_1.BackupController();
const fileManagerController = new FileManagerController_1.FileManagerController();
const logController = new LogController_1.LogController();
const mobisController = new MobisController_1.MobisController();
const badgeController = new BadgeController_1.BadgeController();
const userController = new UserController_1.UserController();
const pluginController = new PluginController_1.PluginController();
const textController = new TextController_1.TextController();
const emulatorConfigController = new EmulatorConfigController_1.EmulatorConfigController();
const userApiController = new UserApiController_1.UserApiController();
const reinstallController = new ReinstallController_1.ReinstallController();
const userManagementController = new UserManagementController_1.UserManagementController();
// Todas as rotas de cliente requerem autenticação e sessão de cliente
router.use(auth_1.authenticateToken);
router.use(auth_1.loadPermissions);
router.use(auth_1.requireClientSession);
// ===== GERENCIAMENTO DE BACKUPS =====
router.get('/backups', backupController.index.bind(backupController));
router.post('/backups', backupController.store.bind(backupController));
router.get('/backups/:id', backupController.show.bind(backupController));
router.delete('/backups/:id', backupController.destroy.bind(backupController));
router.get('/backups/:id/download', backupController.download.bind(backupController));
router.post('/backups/:id/restore', backupController.restore.bind(backupController));
// ===== GERENCIADOR DE ARQUIVOS =====
router.post('/file-manager', fileManagerController.processElfinder.bind(fileManagerController));
// ===== LOGS =====
router.get('/logs', logController.getUserLogs.bind(logController));
router.get('/logs/console', logController.getConsoleLogs.bind(logController));
router.get('/logs/conversation', logController.getConversationLogs.bind(logController));
// ===== MOBIS =====
router.get('/mobis', mobisController.index.bind(mobisController));
router.get('/mobis/:id', mobisController.show.bind(mobisController));
router.post('/mobis', mobisController.create.bind(mobisController));
router.put('/mobis/:id', mobisController.update.bind(mobisController));
router.delete('/mobis/:id', mobisController.destroy.bind(mobisController));
// ===== EMBLEMAS =====
router.get('/badges', badgeController.index.bind(badgeController));
router.get('/badges/:id', badgeController.show.bind(badgeController));
router.get('/badges/user/me', badgeController.getUserBadges.bind(badgeController));
// ===== PERFIL DO USUÁRIO =====
router.get('/profile', userController.profile.bind(userController));
router.get('/permissions', userController.permissions.bind(userController));
router.put('/profile', userController.update.bind(userController));
router.put('/password', userController.changePassword.bind(userController));
// ===== PLUGINS =====
router.get('/plugins', pluginController.index.bind(pluginController));
router.get('/plugins/:id', pluginController.show.bind(pluginController));
router.get('/plugins/:id/config', pluginController.getConfig.bind(pluginController));
// ===== TEXTOS DO SISTEMA =====
router.get('/texts', textController.index.bind(textController));
router.get('/texts/:key', textController.show.bind(textController));
router.get('/texts/category/:category', textController.getByCategory.bind(textController));
router.post('/texts/validate', textController.validate.bind(textController));
// ===== CONFIGURAÇÕES DO EMULADOR =====
router.get('/emulator-config', emulatorConfigController.index.bind(emulatorConfigController));
router.get('/emulator-config/:key', emulatorConfigController.show.bind(emulatorConfigController));
router.get('/emulator-config/categories/all', emulatorConfigController.getByCategory.bind(emulatorConfigController));
router.get('/emulator-config/categories/:category', emulatorConfigController.getCategory.bind(emulatorConfigController));
router.post('/emulator-config/validate', emulatorConfigController.validate.bind(emulatorConfigController));
// ===== API DO USUÁRIO =====
router.get('/api/status', userApiController.getEmulatorStatus.bind(userApiController));
router.get('/api/stats', userApiController.getStats.bind(userApiController));
router.get('/api/server-info', userApiController.getServerInfo.bind(userApiController));
// ===== GESTÃO DE USUÁRIOS (Emulador) =====
router.get('/user-management/users', userManagementController.listUsers.bind(userManagementController));
router.get('/user-management/users/search/:identifier', userManagementController.findUser.bind(userManagementController));
router.put('/user-management/users/:userId', userManagementController.updateUser.bind(userManagementController));
router.get('/user-management/users/:userId/inventory', userManagementController.getUserInventory.bind(userManagementController));
router.post('/user-management/users/:userId/inventory/give', userManagementController.giveItem.bind(userManagementController));
router.post('/user-management/users/:userId/inventory/remove', userManagementController.removeItem.bind(userManagementController));
router.get('/user-management/staff', userManagementController.getStaff.bind(userManagementController));
router.get('/user-management/rooms', userManagementController.getRooms.bind(userManagementController));
router.put('/user-management/rooms/:roomId', userManagementController.updateRoom.bind(userManagementController));
router.post('/user-management/rooms/:roomId/kick/:userId', userManagementController.kickUserFromRoom.bind(userManagementController));
router.post('/user-management/rooms/:roomId/ban/:userId', userManagementController.banUserFromRoom.bind(userManagementController));
router.get('/user-management/stats/users', userManagementController.getUserStats.bind(userManagementController));
// ===== REINSTALAÇÃO =====
router.post('/reinstall/cms', reinstallController.reinstallCMS.bind(reinstallController));
router.post('/reinstall/database', reinstallController.reinstallDatabase.bind(reinstallController));
router.post('/reinstall/emulator', reinstallController.reinstallEmulator.bind(reinstallController));
exports.default = router;
//# sourceMappingURL=client.js.map