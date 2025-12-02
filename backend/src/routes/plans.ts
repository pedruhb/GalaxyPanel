import { Router } from 'express'
import { PlanController } from '../controllers/PlanController'
import { authenticateToken, requirePermission } from '../middleware/auth'

const router = Router()
const planController = new PlanController()

// Todas as rotas requerem autenticação de admin
router.use(authenticateToken)
router.use(requirePermission('admin.plans.manage'))

// Rotas para planos de servidor
router.get('/', planController.index.bind(planController))
router.post('/', planController.create.bind(planController))
router.get('/:id', planController.show.bind(planController))
router.put('/:id', planController.update.bind(planController))
router.delete('/:id', planController.delete.bind(planController))

export default router
