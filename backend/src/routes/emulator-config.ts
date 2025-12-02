import { Router } from 'express'
import { EmulatorConfigController } from '../controllers/EmulatorConfigController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()
const configController = new EmulatorConfigController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Configurações do emulador
router.get('/', configController.index.bind(configController))
router.get('/:key', configController.show.bind(configController))
router.put('/:key', requireAdmin, configController.update.bind(configController))
router.post('/', requireAdmin, configController.create.bind(configController))
router.delete('/:key', requireAdmin, configController.destroy.bind(configController))

// Atualização em lote
router.put('/bulk/update', requireAdmin, configController.bulkUpdate.bind(configController))

// Por categoria
router.get('/categories/all', configController.getByCategory.bind(configController))
router.get('/categories/:category', configController.getCategory.bind(configController))

// Import/Export
router.get('/export/all', requireAdmin, configController.export.bind(configController))
router.post('/import', requireAdmin, configController.import.bind(configController))
router.post('/reset', requireAdmin, configController.reset.bind(configController))

// Utilitários
router.post('/validate', configController.validate.bind(configController))

// Estatísticas
router.get('/stats/overview', requireAdmin, configController.stats.bind(configController))

export default router
