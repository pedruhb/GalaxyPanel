import { Router } from 'express'
import { MobisController } from '../controllers/MobisController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()
const mobisController = new MobisController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Mobis (móveis)
router.get('/', mobisController.index.bind(mobisController))
router.get('/:id', mobisController.show.bind(mobisController))
router.post('/', requireAdmin, mobisController.create.bind(mobisController))
router.put('/:id', requireAdmin, mobisController.update.bind(mobisController))
router.delete('/:id', requireAdmin, mobisController.destroy.bind(mobisController))

// Buscar similares
router.get('/similar/:spriteId', mobisController.findSimilar.bind(mobisController))

// Import/Export
router.get('/export/all', requireAdmin, mobisController.export.bind(mobisController))
router.post('/import', requireAdmin, mobisController.import.bind(mobisController))

// Manutenção
router.post('/clean-unused', requireAdmin, mobisController.cleanUnused.bind(mobisController))

// Estatísticas
router.get('/stats/overview', requireAdmin, mobisController.stats.bind(mobisController))

export default router
