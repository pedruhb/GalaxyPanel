import { Router } from 'express'
import { ResellerController } from '@/controllers/ResellerController'
import { authenticateToken, loadPermissions, requireResellerSession, requireAdmin } from '@/middleware/auth'

const router = Router()
const resellerController = new ResellerController()

// Todas as rotas de revendedor requerem autenticação e sessão de revendedor
router.use(authenticateToken)
router.use(loadPermissions)

// ===== PLANOS (LISTAGEM PARA REVENDEDORES) =====
router.get('/plans', requireResellerSession, resellerController.getPlans.bind(resellerController))
router.get('/plans/:id', requireResellerSession, resellerController.getPlan.bind(resellerController))

// ===== CONTAS (APENAS ADMIN) =====
router.get('/accounts', requireAdmin, resellerController.getAccounts.bind(resellerController))
router.get('/accounts/:id', requireAdmin, resellerController.getAccount.bind(resellerController))
router.post('/accounts', requireAdmin, resellerController.createAccount.bind(resellerController))
router.put('/accounts/:id', requireAdmin, resellerController.updateAccount.bind(resellerController))
router.delete('/accounts/:id', requireAdmin, resellerController.deleteAccount.bind(resellerController))

// ===== DASHBOARD REVENDEDOR =====
router.get('/dashboard', requireResellerSession, resellerController.getDashboard.bind(resellerController))

// ===== UTILITÁRIOS =====
router.get('/limits/:reseller_id', requireAdmin, resellerController.checkLimits.bind(resellerController))

// ===== ESTATÍSTICAS =====
router.get('/stats', requireAdmin, resellerController.getStats.bind(resellerController))

export default router
