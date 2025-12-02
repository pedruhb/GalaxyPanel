import { Router } from 'express'
import { LogController } from '../controllers/LogController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()
const logController = new LogController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Listar logs (admin only)
router.get('/', requireAdmin, logController.index.bind(logController))

// Listar logs de admin
router.get('/admin', requireAdmin, logController.adminLogs.bind(logController))

// Estatísticas de logs (admin only)
router.get('/stats', requireAdmin, logController.stats.bind(logController))

// Exportar logs (admin only)
router.get('/export', requireAdmin, logController.export.bind(logController))

// Criar log manualmente (admin only)
router.post('/', requireAdmin, logController.create.bind(logController))

// Criar log de admin
router.post('/admin', logController.createAdminLog.bind(logController))

// Limpar logs antigos (admin only)
router.post('/clean', requireAdmin, logController.cleanOldLogs.bind(logController))

// Logs por servidor
router.get('/server/:serverId', logController.getServerLogs.bind(logController))

// Logs por usuário
router.get('/user/:userId', logController.getUserLogs.bind(logController))

// Logs de conversa
router.get('/conversation', logController.getConversationLogs.bind(logController))

// Logs de console
router.get('/console', logController.getConsoleLogs.bind(logController))

export default router
