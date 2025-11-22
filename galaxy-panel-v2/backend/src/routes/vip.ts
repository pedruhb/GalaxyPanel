import { Router } from 'express'
import { VIPController } from '@/controllers/VIPController'
import { authenticateToken, requireAdmin } from '@/middleware/auth'

const router = Router()
const vipController = new VIPController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Planos VIP
router.get('/plans', vipController.indexPlans.bind(vipController))
router.get('/plans/:id', vipController.showPlan.bind(vipController))
router.post('/plans', requireAdmin, vipController.createPlan.bind(vipController))
router.put('/plans/:id', requireAdmin, vipController.updatePlan.bind(vipController))
router.delete('/plans/:id', requireAdmin, vipController.deletePlan.bind(vipController))

// Usuários VIP
router.get('/users', vipController.indexUsers.bind(vipController))
router.get('/users/:id', vipController.showUser.bind(vipController))
router.post('/users', requireAdmin, vipController.addVIPUser.bind(vipController))
router.delete('/users/:id', requireAdmin, vipController.removeVIPUser.bind(vipController))

// Verificar status VIP
router.get('/status/:userId', vipController.checkVIPStatus.bind(vipController))

// Renovar assinatura
router.post('/users/:id/renew', requireAdmin, vipController.renewVIPUser.bind(vipController))

// Obter benefícios do usuário
router.get('/benefits/:userId', vipController.getUserBenefits.bind(vipController))

// Processar renovações automáticas (admin only)
router.post('/auto-renew', requireAdmin, vipController.processAutoRenewals.bind(vipController))

// Estatísticas
router.get('/stats', requireAdmin, vipController.stats.bind(vipController))

export default router
