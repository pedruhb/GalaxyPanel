import { Router } from 'express'
import { ResellerController } from '@/controllers/ResellerController'
import { authenticateToken, requireAdmin } from '@/middleware/auth'

const router = Router()
const resellerController = new ResellerController()

// ===== PLANOS (APENAS ADMIN) =====
router.get('/plans', requireAdmin, resellerController.getPlans.bind(resellerController))
router.get('/plans/:id', requireAdmin, resellerController.getPlan.bind(resellerController))
router.post('/plans', requireAdmin, resellerController.createPlan.bind(resellerController))
router.put('/plans/:id', requireAdmin, resellerController.updatePlan.bind(resellerController))
router.delete('/plans/:id', requireAdmin, resellerController.deletePlan.bind(resellerController))

// ===== CONTAS (APENAS ADMIN) =====
router.get('/accounts', requireAdmin, resellerController.getAccounts.bind(resellerController))
router.get('/accounts/:id', requireAdmin, resellerController.getAccount.bind(resellerController))
router.post('/accounts', requireAdmin, resellerController.createAccount.bind(resellerController))
router.put('/accounts/:id', requireAdmin, resellerController.updateAccount.bind(resellerController))
router.delete('/accounts/:id', requireAdmin, resellerController.deleteAccount.bind(resellerController))

// ===== DASHBOARD REVENDEDOR (AUTENTICADO) =====
router.get('/dashboard', authenticateToken, resellerController.getDashboard.bind(resellerController))

// ===== UTILITÁRIOS =====
router.get('/limits/:reseller_id', requireAdmin, resellerController.checkLimits.bind(resellerController))

// ===== ESTATÍSTICAS =====
router.get('/stats', requireAdmin, resellerController.getStats.bind(resellerController))

// ===== AUTENTICAÇÃO REVENDEDOR =====
router.post('/login', resellerController.login.bind(resellerController))

export default router
