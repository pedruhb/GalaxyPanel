import { Router } from 'express'
import { TextController } from '../controllers/TextController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()
const textController = new TextController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Textos do emulador
router.get('/', textController.index.bind(textController))
router.get('/:key', textController.show.bind(textController))
router.put('/:key', requireAdmin, textController.update.bind(textController))

// Por categoria
router.get('/category/:category', textController.getByCategory.bind(textController))

// Import/Export
router.get('/export/all', requireAdmin, textController.export.bind(textController))
router.post('/import', requireAdmin, textController.import.bind(textController))
router.post('/reset', requireAdmin, textController.reset.bind(textController))

// Utilitários
router.post('/validate', textController.validate.bind(textController))

// Manutenção e integridade
router.get('/integrity/check', requireAdmin, textController.checkIntegrity.bind(textController))
router.post('/integrity/clean', requireAdmin, textController.cleanCorrupted.bind(textController))

// Estatísticas
router.get('/stats/overview', requireAdmin, textController.stats.bind(textController))

export default router
