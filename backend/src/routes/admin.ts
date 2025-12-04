import { Router, Request, Response } from 'express'
import { ServerController } from '@/controllers/ServerController'
import { AuthController } from '@/controllers/AuthController'
import { EmulatorController } from '@/controllers/EmulatorController'
import { BackupController } from '@/controllers/BackupController'
import { AdminStatsController } from '@/controllers/AdminStatsController'
import { AdminApiKeyController } from '@/controllers/AdminApiKeyController'
import { ResellerController } from '@/controllers/ResellerController'
import { authenticateToken, requirePermission, requireAdmin } from '@/middleware/auth'
import { AuthRequest } from '@/types'

const router = Router()

// Helper function to convert Request to AuthRequest
function asAuthRequest(req: Request): AuthRequest {
  return req as unknown as AuthRequest
}
const serverController = new ServerController()
const authController = new AuthController()
const emulatorController = new EmulatorController()
const backupController = new BackupController()
const adminStatsController = new AdminStatsController()
const adminApiKeyController = new AdminApiKeyController()
const resellerController = new ResellerController()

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

// ===== ESTATÍSTICAS E DASHBOARD =====
router.get('/stats', requireAdmin, adminStatsController.stats.bind(adminStatsController))
router.get('/recent-hotels', requireAdmin, adminStatsController.recentHotels.bind(adminStatsController))
router.get('/recent-logs', requireAdmin, adminStatsController.recentLogs.bind(adminStatsController))

// ===== GERENCIAMENTO DE API KEYS =====
router.get('/api-keys', requireAdmin, adminApiKeyController.index.bind(adminApiKeyController))
router.post('/api-keys', requireAdmin, adminApiKeyController.store.bind(adminApiKeyController))
router.post('/api-keys/regenerate', requireAdmin, adminApiKeyController.regenerate.bind(adminApiKeyController))

// ===== GERENCIAMENTO DE PLANOS DE REVENDEDORES =====
router.get('/resellers/plans', requireAdmin, resellerController.getAllPlans.bind(resellerController))
router.post('/resellers/plans', requireAdmin, resellerController.createPlan.bind(resellerController))
router.put('/resellers/plans/:id', requireAdmin, resellerController.updatePlan.bind(resellerController))
router.delete('/resellers/plans/:id', requireAdmin, resellerController.deletePlan.bind(resellerController))

// ===== GERENCIAMENTO DE CONTAS DE REVENDEDORES =====
router.get('/resellers/accounts', requireAdmin, resellerController.getAccounts.bind(resellerController))
router.post('/resellers/accounts', requireAdmin, resellerController.createAccount.bind(resellerController))
router.put('/resellers/accounts/:id', requireAdmin, resellerController.updateAccount.bind(resellerController))
router.delete('/resellers/accounts/:id', requireAdmin, resellerController.deleteAccount.bind(resellerController))

export default router
