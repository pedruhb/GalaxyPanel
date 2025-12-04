import { Router } from 'express'
import { CMSController } from '@/controllers/CMSController'
import { authenticateToken, requirePermission } from '@/middleware/auth'

const router = Router()
const cmsController = new CMSController()

// Todas as rotas CMS requerem autenticação
router.use(authenticateToken)

// Lista todas as CMS
router.get('/', cmsController.index.bind(cmsController))

// Busca CMS por tipo e plano
router.get('/search', cmsController.findByTypeAndPlan.bind(cmsController))

// Busca CMS por ID
router.get('/:id', cmsController.show.bind(cmsController))

// Download de arquivo CMS
router.get('/:id/download', cmsController.download.bind(cmsController))

// Cria nova CMS
router.post('/', cmsController.uploadFile(), cmsController.store.bind(cmsController))

// Atualiza CMS
router.put('/:id', cmsController.uploadFile(), cmsController.update.bind(cmsController))

// Remove CMS
router.delete('/:id', cmsController.destroy.bind(cmsController))

// Define CMS como padrão
router.patch('/:id/default', cmsController.setDefault.bind(cmsController))

export default router
