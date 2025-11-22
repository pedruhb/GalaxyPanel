import { Router } from 'express'
import { FilterController } from '@/controllers/FilterController'
import { authenticateToken, requireAdmin } from '@/middleware/auth'

const router = Router()
const filterController = new FilterController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Filtros de palavras
router.get('/', filterController.index.bind(filterController))
router.get('/:id', filterController.show.bind(filterController))
router.post('/', requireAdmin, filterController.create.bind(filterController))
router.put('/:id', requireAdmin, filterController.update.bind(filterController))
router.delete('/:id', requireAdmin, filterController.destroy.bind(filterController))

// Verificação de texto
router.post('/check', filterController.checkText.bind(filterController))

// Import/Export
router.get('/export/all', requireAdmin, filterController.export.bind(filterController))
router.post('/import', requireAdmin, filterController.import.bind(filterController))

// Manutenção
router.post('/clean-old', requireAdmin, filterController.cleanOld.bind(filterController))

// Estatísticas
router.get('/stats/overview', requireAdmin, filterController.stats.bind(filterController))

export default router
