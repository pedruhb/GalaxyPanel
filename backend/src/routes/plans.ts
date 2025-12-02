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

// Rotas para planos de servidor
router.get('/', planController.index.bind(planController))
router.post('/', planController.create.bind(planController))
router.get('/:id', planController.show.bind(planController))
router.put('/:id', planController.update.bind(planController))
router.delete('/:id', planController.delete.bind(planController))

export default router
