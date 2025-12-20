import { Router, Request, Response } from 'express'
import { ServerController } from '@/controllers/ServerController'
import { AuthController } from '@/controllers/AuthController'
import { EmulatorController } from '@/controllers/EmulatorController'
import { BackupController } from '@/controllers/BackupController'
import { AdminStatsController } from '@/controllers/AdminStatsController'
import { AdminApiKeyController } from '@/controllers/AdminApiKeyController'
import { ResellerController } from '@/controllers/ResellerController'
import { CMSController } from '@/controllers/CMSController'
import { PlanController } from '@/controllers/PlanController'
import { DatabaseController } from '@/controllers/DatabaseController'
import { auditController } from '@/controllers/AuditController'
import { PluginController } from '@/controllers/PluginController'
import { BadgeController } from '@/controllers/BadgeController'
import { TextController } from '@/controllers/TextController'
import { createRateLimit, heavyOperationRateLimit } from '@/middleware/rateLimiter'
import { EmulatorConfigController } from '@/controllers/EmulatorConfigController'
import { MessageController } from '@/controllers/MessageController'
import { UserApiController } from '@/controllers/UserApiController'
import { LogController } from '@/controllers/LogController'
import { authenticateToken, loadPermissions, requirePermission, requireAdminSession } from '@/middleware/auth'
import { AuthRequest } from '@/types'

// ===== ROUTER PRINCIPAL =====
const router = Router()

// Helper function to convert Request to AuthRequest
function asAuthRequest(req: Request): AuthRequest {
  return req as unknown as AuthRequest
}

// ===== CONTROLLERS =====
const serverController = new ServerController()
const authController = new AuthController()
const emulatorController = new EmulatorController()
const backupController = new BackupController()
const adminStatsController = new AdminStatsController()
const adminApiKeyController = new AdminApiKeyController()
const resellerController = new ResellerController()
const cmsController = new CMSController()
const planController = new PlanController()
const databaseController = new DatabaseController()
const pluginController = new PluginController()
const badgeController = new BadgeController()
const textController = new TextController()
const configController = new EmulatorConfigController()
const messageController = new MessageController()
const userApiController = new UserApiController()
const logController = new LogController()

// ===== SEM MIDDLEWARES GLOBAIS =====
// Autenticação será aplicada individualmente em cada rota que precisar

// ===== ROTAS =====

// Login de administrador (pública - sem middlewares)
router.post('/login', authController.adminLogin.bind(authController))

// ===== GERENCIAMENTO DE SERVIDORES =====
router.get('/servers', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.servers.view'), userApiController.listServers.bind(userApiController))
// Rota de criação de servidor com timeout estendido (5 minutos)
router.post('/servers', 
  authenticateToken, 
  loadPermissions, 
  requireAdminSession, 
  requirePermission('admin.servers.create'),
  (req, res, next) => {
    // Estender timeout para criação de servidor (5 minutos)
    req.setTimeout(300000, () => {
      if (!res.headersSent) {
        res.status(408).json({
          success: false,
          message: 'Request timeout - criação de servidor demorou mais de 5 minutos'
        })
      }
    })
    next()
  },
  serverController.store.bind(serverController)
)
router.get('/servers/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.servers.view'), userApiController.getServer.bind(userApiController))
router.put('/servers/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.servers.edit'), serverController.update.bind(serverController))
router.delete('/servers/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.servers.delete'), userApiController.deleteServer.bind(userApiController))
router.post('/servers/:id/start', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.servers.control'), serverController.updateStatus.bind(serverController))
router.post('/servers/:id/stop', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.servers.control'), serverController.updateStatus.bind(serverController))
router.post('/servers/:id/restart', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.servers.control'), serverController.updateStatus.bind(serverController))
router.get('/servers/:id/status', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.servers.view'), userApiController.getEmulatorStatus.bind(userApiController))
router.get('/servers/:id/logs', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.servers.view'), logController.getServerLogs.bind(logController))

router.post('/servers/:server_id/impersonate', authenticateToken, loadPermissions, requireAdminSession,
  requirePermission('admin.impersonate'),
  serverController.impersonateUser.bind(serverController)
)

// ===== GERENCIAMENTO DE EMULADOR =====
router.get('/emulator', authenticateToken, loadPermissions, requireAdminSession, emulatorController.index.bind(emulatorController))
router.post('/emulator', authenticateToken, loadPermissions, requireAdminSession, emulatorController.store.bind(emulatorController))
router.get('/emulator/:serverId', authenticateToken, loadPermissions, requireAdminSession, emulatorController.show.bind(emulatorController))
router.post('/emulator/:serverId/start', authenticateToken, loadPermissions, requireAdminSession, emulatorController.start.bind(emulatorController))
router.post('/emulator/:serverId/stop', authenticateToken, loadPermissions, requireAdminSession, emulatorController.stop.bind(emulatorController))
router.post('/emulator/:serverId/restart', authenticateToken, loadPermissions, requireAdminSession, emulatorController.restart.bind(emulatorController))
router.get('/emulator/:serverId/status', authenticateToken, loadPermissions, requireAdminSession, emulatorController.status.bind(emulatorController))
router.get('/emulator/:serverId/logs', authenticateToken, loadPermissions, requireAdminSession, emulatorController.logs.bind(emulatorController))
router.post('/emulator/:serverId/command', authenticateToken, loadPermissions, requireAdminSession, emulatorController.command.bind(emulatorController))
router.get('/emulator/:serverId/plugins', authenticateToken, loadPermissions, requireAdminSession, emulatorController.plugins.bind(emulatorController))
router.delete('/emulator/:serverId', authenticateToken, loadPermissions, requireAdminSession, emulatorController.destroy.bind(emulatorController))

// ===== GERENCIAMENTO DE BACKUPS =====
router.get('/backups', backupController.index.bind(backupController))
router.post('/backups', backupController.store.bind(backupController))
router.get('/backups/:id/download', backupController.download.bind(backupController))
router.post('/backups/:id/restore', backupController.restore.bind(backupController))
router.delete('/backups/:id', backupController.destroy.bind(backupController))
router.get('/backups/settings', backupController.getSettings.bind(backupController))
router.put('/backups/settings', backupController.updateSettings.bind(backupController))

// ===== ESTATÍSTICAS E DASHBOARD =====
router.get('/stats', authenticateToken, loadPermissions, requireAdminSession, adminStatsController.stats.bind(adminStatsController))
router.get('/recent-hotels', authenticateToken, loadPermissions, requireAdminSession, adminStatsController.recentHotels.bind(adminStatsController))
router.get('/recent-logs', authenticateToken, loadPermissions, requireAdminSession, adminStatsController.recentLogs.bind(adminStatsController))

// ===== GERENCIAMENTO DE API KEYS =====
router.get('/api-keys', authenticateToken, loadPermissions, requireAdminSession, adminApiKeyController.index.bind(adminApiKeyController))
router.post('/api-keys', authenticateToken, loadPermissions, requireAdminSession, adminApiKeyController.store.bind(adminApiKeyController))
router.post('/api-keys/regenerate', authenticateToken, loadPermissions, requireAdminSession, adminApiKeyController.regenerate.bind(adminApiKeyController))

// ===== GERENCIAMENTO DE PLANOS DE REVENDEDORES =====
router.get('/resellers/plans', authenticateToken, loadPermissions, requireAdminSession, resellerController.getAllPlans.bind(resellerController))
router.post('/resellers/plans', authenticateToken, loadPermissions, requireAdminSession, resellerController.createPlan.bind(resellerController))
router.put('/resellers/plans/:id', authenticateToken, loadPermissions, requireAdminSession, resellerController.updatePlan.bind(resellerController))
router.delete('/resellers/plans/:id', authenticateToken, loadPermissions, requireAdminSession, resellerController.deletePlan.bind(resellerController))

// ===== GERENCIAMENTO DE CONTAS DE REVENDEDORES =====
router.get('/resellers/accounts', authenticateToken, loadPermissions, requireAdminSession, resellerController.getAccounts.bind(resellerController))
router.post('/resellers/accounts', authenticateToken, loadPermissions, requireAdminSession, resellerController.createAccount.bind(resellerController))
router.put('/resellers/accounts/:id', authenticateToken, loadPermissions, requireAdminSession, resellerController.updateAccount.bind(resellerController))
router.delete('/resellers/accounts/:id', authenticateToken, loadPermissions, requireAdminSession, resellerController.deleteAccount.bind(resellerController))

// ===== GERENCIAMENTO DE CMS =====
router.get('/cms', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.cms.view'), cmsController.index.bind(cmsController))
router.get('/cms/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.cms.view'), cmsController.show.bind(cmsController))
router.get('/cms/:id/download', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.cms.download'), heavyOperationRateLimit, cmsController.download.bind(cmsController))
router.post('/cms', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.cms.create'), createRateLimit, cmsController.uploadFile(), cmsController.store.bind(cmsController))
router.put('/cms/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.cms.edit'), createRateLimit, cmsController.uploadFile(), cmsController.update.bind(cmsController))
router.delete('/cms/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.cms.delete'), heavyOperationRateLimit, cmsController.destroy.bind(cmsController))
router.patch('/cms/:id/default', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.cms.edit'), cmsController.setDefault.bind(cmsController))
router.patch('/cms/:id/status', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.cms.edit'), cmsController.toggleStatus.bind(cmsController))

// ===== GERENCIAMENTO DE PLANOS =====
router.get('/plans', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.plans.manage'), planController.index.bind(planController))
router.get('/plans/hestia-packages', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.plans.manage'), async (req: any, res: any) => {
  try {
    const { HestiaCPService } = await import('@/services/HestiaCPService')
    const hestiaService = new HestiaCPService()
    const rawPackages = await hestiaService.listPackages()

    // Filtrar apenas packages com SHELL = "bash" e extrair informações relevantes
    const filteredPackages: any[] = []

    if (rawPackages && typeof rawPackages === 'object') {
      for (const [packageName, packageData] of Object.entries(rawPackages)) {
        if (packageData && typeof packageData === 'object' && (packageData as any).SHELL === 'bash') {
          filteredPackages.push({
            name: packageName,
            diskQuota: parseInt((packageData as any).DISK_QUOTA) || 0,
            shell: (packageData as any).SHELL
          })
        }
      }
    }

    res.json({
      success: true,
      data: filteredPackages
    })
  } catch (error) {
    console.error('Erro ao listar packages Hestia:', error)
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
    })
  }
})
router.post('/plans', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.plans.manage'), planController.create.bind(planController))
router.get('/plans/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.plans.manage'), planController.show.bind(planController))
router.put('/plans/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.plans.manage'), planController.update.bind(planController))
router.delete('/plans/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.plans.manage'), planController.delete.bind(planController))

// ===== GERENCIAMENTO DE RELEASES DE DATABASE =====
router.get('/database', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.database.view'), databaseController.index.bind(databaseController))
router.get('/database/latest-active', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.database.view'), databaseController.getLatestActive.bind(databaseController))
router.get('/database/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.database.view'), databaseController.show.bind(databaseController))
router.post('/database', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.database.create'), databaseController.uploadFile(), databaseController.create.bind(databaseController))
router.put('/database/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.database.edit'), databaseController.uploadFileOptional(), databaseController.update.bind(databaseController))
router.delete('/database/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.database.delete'), databaseController.destroy.bind(databaseController))
router.get('/database/:id/download', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.database.download'), databaseController.download.bind(databaseController))
router.post('/database/execute-active/:serverId', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.database.execute'), databaseController.executeActiveOnServer.bind(databaseController))
router.post('/database/:id/execute/:serverId', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.database.execute'), databaseController.executeOnServer.bind(databaseController))
router.get('/database/stats/overview', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.database.view'), databaseController.stats.bind(databaseController))

// ===== AUDITORIA E LOGS =====
router.get('/audit', authenticateToken, loadPermissions, requireAdminSession, requirePermission('audit.view'), auditController.index.bind(auditController))
router.get('/audit/stats', authenticateToken, loadPermissions, requireAdminSession, requirePermission('audit.view'), auditController.stats.bind(auditController))
router.get('/audit/report', authenticateToken, loadPermissions, requireAdminSession, requirePermission('audit.view'), auditController.report.bind(auditController))
router.get('/audit/export', authenticateToken, loadPermissions, requireAdminSession, requirePermission('audit.export'), auditController.export.bind(auditController))
router.post('/audit/impersonate/start', authenticateToken, loadPermissions, requireAdminSession, requirePermission('audit.impersonate'), auditController.startImpersonation.bind(auditController))
router.post('/audit/impersonate/end', authenticateToken, loadPermissions, requireAdminSession, requirePermission('audit.impersonate'), auditController.endImpersonation.bind(auditController))
router.get('/audit/impersonate/sessions', authenticateToken, loadPermissions, requireAdminSession, requirePermission('audit.impersonate'), auditController.getImpersonationSessions.bind(auditController))
router.post('/audit/cleanup', authenticateToken, loadPermissions, requireAdminSession, requirePermission('audit.admin'), auditController.cleanup.bind(auditController))



// ===== MENSAGENS DO SISTEMA =====
router.get('/messages', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.messages.view'), messageController.index.bind(messageController))
router.post('/messages', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.messages.create'), messageController.create.bind(messageController))
router.put('/messages/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.messages.edit'), messageController.update.bind(messageController))
router.patch('/messages/:id/toggle', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.messages.edit'), messageController.toggleActive.bind(messageController))
router.delete('/messages/:id', authenticateToken, loadPermissions, requireAdminSession, requirePermission('admin.messages.delete'), messageController.delete.bind(messageController))

export default router
