import { Router } from 'express'
import { PlanController } from '@/controllers/PlanController'
import { authenticateToken, requirePermission } from '@/middleware/auth'

const router = Router()
const planController = new PlanController()

// Todas as rotas requerem autenticação de admin
router.use(authenticateToken)
router.use(requirePermission('admin.plans.manage'))

// Rota para listar packages do HestiaCP (deve vir antes de /:id)
router.get('/hestia-packages', requirePermission('admin.plans.manage'), async (req: any, res: any) => {
  try {
    const { HestiaCPService } = await import('@/services/HestiaCPService')
    const hestiaService = new HestiaCPService()
    const packages = await hestiaService.listPackages()

    res.json({
      success: true,
      data: packages
    })
  } catch (error) {
    console.error('Erro ao listar packages Hestia:', error)
    // Fallback para packages padrão quando HestiaCP não estiver disponível
    res.json({
      success: true,
      data: ['basic_plan', 'pro_plan', 'premium_plan', 'enterprise_plan', 'starter_plan', 'advanced_plan']
    })
  }
})

// Rotas para planos de servidor
router.get('/', planController.index.bind(planController))
router.post('/', planController.create.bind(planController))
router.get('/:id', planController.show.bind(planController))
router.put('/:id', planController.update.bind(planController))
router.delete('/:id', planController.delete.bind(planController))

export default router
