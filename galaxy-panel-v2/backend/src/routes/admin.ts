import { Router } from 'express'
import { ServerController } from '@/controllers/ServerController'
import { AuthController } from '@/controllers/AuthController'
import { EmulatorController } from '@/controllers/EmulatorController'
import { BackupController } from '@/controllers/BackupController'
import { PermissionController } from '@/controllers/PermissionController'
import { authenticateToken, requirePermission } from '@/middleware/auth'

const router = Router()
const serverController = new ServerController()
const authController = new AuthController()
const emulatorController = new EmulatorController()
const backupController = new BackupController()
const permissionController = new PermissionController()

// Login de administrador (não requer autenticação)
router.post('/login', authController.login.bind(authController))

// Todas as outras rotas requerem autenticação
router.use(authenticateToken)

// ===== GERENCIAMENTO DE SERVIDORES =====
router.post('/servers/:server_id/impersonate',
  requirePermission('admin.impersonate'),
  serverController.impersonateUser.bind(serverController)
)

// ===== GERENCIAMENTO DE EMULADOR =====
router.get('/emulator', emulatorController.index.bind(emulatorController))
router.post('/emulator', emulatorController.store.bind(emulatorController))
router.get('/emulator/:serverId', emulatorController.show.bind(emulatorController))
router.post('/emulator/:serverId/start', emulatorController.start.bind(emulatorController))
router.post('/emulator/:serverId/stop', emulatorController.stop.bind(emulatorController))
router.post('/emulator/:serverId/restart', emulatorController.restart.bind(emulatorController))
router.get('/emulator/:serverId/status', emulatorController.status.bind(emulatorController))
router.get('/emulator/:serverId/logs', emulatorController.logs.bind(emulatorController))
router.post('/emulator/:serverId/command', emulatorController.command.bind(emulatorController))
router.get('/emulator/:serverId/plugins', emulatorController.plugins.bind(emulatorController))
router.delete('/emulator/:serverId', emulatorController.destroy.bind(emulatorController))

// ===== GERENCIAMENTO DE BACKUPS =====
router.get('/backups', backupController.index.bind(backupController))
router.post('/backups', backupController.store.bind(backupController))
router.get('/backups/:id/download', backupController.download.bind(backupController))
router.post('/backups/:id/restore', backupController.restore.bind(backupController))
router.delete('/backups/:id', backupController.destroy.bind(backupController))
router.get('/backups/settings', backupController.getSettings.bind(backupController))
router.put('/backups/settings', backupController.updateSettings.bind(backupController))

// ===== GERENCIAMENTO DE PERMISSÕES =====
router.get('/permissions', permissionController.index.bind(permissionController))
router.get('/permissions/:planId', permissionController.show.bind(permissionController))
router.put('/permissions/:planId', permissionController.update.bind(permissionController))
router.post('/permissions/:planId', permissionController.create.bind(permissionController))
router.post('/permissions/:fromPlanId/copy/:toPlanId', permissionController.copy.bind(permissionController))
router.post('/permissions/:planId/reset', permissionController.reset.bind(permissionController))
router.get('/permissions/:planId/export', permissionController.export.bind(permissionController))
router.post('/permissions/:planId/import', permissionController.import.bind(permissionController))
router.get('/permissions/count/:permission', permissionController.countByPermission.bind(permissionController))

export default router
