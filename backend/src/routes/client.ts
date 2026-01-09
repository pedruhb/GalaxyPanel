import { Router } from 'express'
import { ServerController } from '@/controllers/ServerController'
import { BackupController } from '@/controllers/BackupController'
import { FileManagerController } from '@/controllers/FileManagerController'
import { LogController } from '@/controllers/LogController'
import { MobisController } from '@/controllers/MobisController'
import { BadgeController } from '@/controllers/BadgeController'
import { UserController } from '@/controllers/UserController'
import { PluginController } from '@/controllers/PluginController'
import { TextController } from '@/controllers/TextController'
import { EmulatorConfigController } from '@/controllers/EmulatorConfigController'
import { UserApiController } from '@/controllers/UserApiController'
import { ReinstallController } from '@/controllers/ReinstallController'
import { UserManagementController } from '@/controllers/UserManagementController'
import { authenticateToken, loadPermissions, requireClientSession } from '@/middleware/auth'

const router = Router()

// Controllers
const serverController = new ServerController()
const backupController = new BackupController()
const fileManagerController = new FileManagerController()
const logController = new LogController()
const mobisController = new MobisController()
const badgeController = new BadgeController()
const userController = new UserController()
const pluginController = new PluginController()
const textController = new TextController()
const emulatorConfigController = new EmulatorConfigController()
const userApiController = new UserApiController()
const reinstallController = new ReinstallController()
const userManagementController = new UserManagementController()

// Todas as rotas de cliente requerem autenticação e sessão de cliente
router.use(authenticateToken)
router.use(loadPermissions)
router.use(requireClientSession)


// ===== GERENCIAMENTO DE BACKUPS =====
router.get('/backups', backupController.index.bind(backupController))
router.post('/backups', backupController.store.bind(backupController))
router.get('/backups/:id', backupController.show.bind(backupController))
router.delete('/backups/:id', backupController.destroy.bind(backupController))
router.get('/backups/:id/download', backupController.download.bind(backupController))
router.post('/backups/:id/restore', backupController.restore.bind(backupController))

// ===== GERENCIADOR DE ARQUIVOS =====
router.post('/file-manager', fileManagerController.processElfinder.bind(fileManagerController))

// ===== LOGS =====
router.get('/logs', logController.getUserLogs.bind(logController))
router.get('/logs/console', logController.getConsoleLogs.bind(logController))
router.get('/logs/conversation', logController.getConversationLogs.bind(logController))

// ===== MOBIS =====
router.get('/mobis', mobisController.index.bind(mobisController))
router.get('/mobis/:id', mobisController.show.bind(mobisController))
router.post('/mobis', mobisController.create.bind(mobisController))
router.put('/mobis/:id', mobisController.update.bind(mobisController))
router.delete('/mobis/:id', mobisController.destroy.bind(mobisController))

// ===== EMBLEMAS =====
router.get('/badges', badgeController.index.bind(badgeController))
router.get('/badges/:id', badgeController.show.bind(badgeController))
router.get('/badges/user/me', badgeController.getUserBadges.bind(badgeController))

// ===== PERFIL DO USUÁRIO =====
router.get('/profile', userController.profile.bind(userController))
router.get('/permissions', userController.permissions.bind(userController))
router.put('/profile', userController.update.bind(userController))
router.put('/password', userController.changePassword.bind(userController))

// ===== PLUGINS =====
router.get('/plugins', pluginController.index.bind(pluginController))
router.get('/plugins/:id', pluginController.show.bind(pluginController))
router.get('/plugins/:id/config', pluginController.getConfig.bind(pluginController))

// ===== TEXTOS DO SISTEMA =====
router.get('/texts', textController.index.bind(textController))
router.get('/texts/:key', textController.show.bind(textController))
router.get('/texts/category/:category', textController.getByCategory.bind(textController))
router.post('/texts/validate', textController.validate.bind(textController))

// ===== CONFIGURAÇÕES DO EMULADOR =====
router.get('/emulator-config', emulatorConfigController.index.bind(emulatorConfigController))
router.get('/emulator-config/:key', emulatorConfigController.show.bind(emulatorConfigController))
router.get('/emulator-config/categories/all', emulatorConfigController.getByCategory.bind(emulatorConfigController))
router.get('/emulator-config/categories/:category', emulatorConfigController.getCategory.bind(emulatorConfigController))
router.post('/emulator-config/validate', emulatorConfigController.validate.bind(emulatorConfigController))

// ===== API DO USUÁRIO =====
router.get('/api/status', userApiController.getEmulatorStatus.bind(userApiController))
router.get('/api/stats', userApiController.getStats.bind(userApiController))
router.get('/api/server-info', userApiController.getServerInfo.bind(userApiController))
router.post('/emulator/start', userApiController.startEmulator.bind(userApiController))
router.post('/emulator/stop', userApiController.stopEmulator.bind(userApiController))
router.post('/emulator/restart', userApiController.restartEmulator.bind(userApiController))
router.get('/emulator/settings', userApiController.getEmulatorSettings.bind(userApiController))
router.post('/emulator/settings', userApiController.updateEmulatorSetting.bind(userApiController))
router.post('/change-password', userController.changePassword.bind(userController))
router.get('/database-access', userApiController.getDatabaseAccess.bind(userApiController))
router.get('/api-key', userApiController.getApiKey.bind(userApiController))
router.post('/api-key/regenerate', userApiController.regenerateApiKey.bind(userApiController))
router.patch('/domain', userApiController.updateDomain.bind(userApiController))
router.get('/dns', userApiController.getDNSRecords.bind(userApiController))
router.post('/dns', userApiController.addDNSRecord.bind(userApiController))
router.delete('/dns/:recordId', userApiController.deleteDNSRecord.bind(userApiController))

// ===== DASHBOARD =====
router.get('/dashboard', userApiController.getDashboardData.bind(userApiController))
router.get('/dashboard/messages', userApiController.getRecentMessages.bind(userApiController))

// ===== GESTÃO DE USUÁRIOS (Emulador) =====
router.get('/user-management/users', userManagementController.listUsers.bind(userManagementController))
router.get('/user-management/users/search/:identifier', userManagementController.findUser.bind(userManagementController))
router.put('/user-management/users/:userId', userManagementController.updateUser.bind(userManagementController))
router.get('/user-management/users/:userId/inventory', userManagementController.getUserInventory.bind(userManagementController))
router.post('/user-management/users/:userId/inventory/give', userManagementController.giveItem.bind(userManagementController))
router.post('/user-management/users/:userId/inventory/remove', userManagementController.removeItem.bind(userManagementController))
router.get('/user-management/staff', userManagementController.getStaff.bind(userManagementController))
router.get('/user-management/rooms', userManagementController.getRooms.bind(userManagementController))
router.put('/user-management/rooms/:roomId', userManagementController.updateRoom.bind(userManagementController))
router.post('/user-management/rooms/:roomId/kick/:userId', userManagementController.kickUserFromRoom.bind(userManagementController))
router.post('/user-management/rooms/:roomId/ban/:userId', userManagementController.banUserFromRoom.bind(userManagementController))
router.get('/user-management/stats/users', userManagementController.getUserStats.bind(userManagementController))

// ===== REINSTALAÇÃO =====
router.get('/reinstall/cms/versions', reinstallController.getAvailableCMS.bind(reinstallController))
router.post('/reinstall/cms', reinstallController.reinstallCMS.bind(reinstallController))
router.post('/reinstall/database', reinstallController.reinstallDatabase.bind(reinstallController))
router.post('/reinstall/emulator', reinstallController.reinstallEmulator.bind(reinstallController))

export default router
