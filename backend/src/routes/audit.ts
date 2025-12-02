import { Router } from 'express'
import { auditController } from '../controllers/AuditController'
import { authenticateToken, requirePermission } from '../middleware/auth'

const router = Router()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Listar entradas de auditoria
router.get('/',
  requirePermission('audit.view'),
  auditController.index.bind(auditController)
)

// Obter estatísticas de auditoria
router.get('/stats',
  requirePermission('audit.view'),
  auditController.stats.bind(auditController)
)

// Gerar relatório de auditoria
router.get('/report',
  requirePermission('audit.view'),
  auditController.report.bind(auditController)
)

// Exportar dados de auditoria
router.get('/export',
  requirePermission('audit.export'),
  auditController.export.bind(auditController)
)

// Iniciar personificação (login como outro usuário)
router.post('/impersonate/start',
  requirePermission('audit.impersonate'),
  auditController.startImpersonation.bind(auditController)
)

// Finalizar personificação
router.post('/impersonate/end',
  requirePermission('audit.impersonate'),
  auditController.endImpersonation.bind(auditController)
)

// Listar sessões ativas de personificação
router.get('/impersonate/sessions',
  requirePermission('audit.impersonate'),
  auditController.getImpersonationSessions.bind(auditController)
)

// Limpar entradas antigas (admin only)
router.post('/cleanup',
  requirePermission('audit.admin'),
  auditController.cleanup.bind(auditController)
)

export default router
