import { Router } from 'express'
import { CMSController } from '@/controllers/CMSController'

const router = Router()
const cmsController = new CMSController()

// Lista todas as CMS
router.get('/', cmsController.index.bind(cmsController))

// Busca CMS por tipo e plano
router.get('/search', cmsController.findByTypeAndPlan.bind(cmsController))

// Busca CMS por ID
router.get('/:id', cmsController.show.bind(cmsController))

// Cria nova CMS
router.post('/', cmsController.uploadFile(), cmsController.store.bind(cmsController))

// Atualiza CMS
router.put('/:id', cmsController.uploadFile(), cmsController.update.bind(cmsController))

// Remove CMS
router.delete('/:id', cmsController.destroy.bind(cmsController))

export default router
