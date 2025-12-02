import { Router } from 'express'
import { DatabaseController } from '../controllers/DatabaseController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()
const databaseController = new DatabaseController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Releases de banco de dados
router.get('/', databaseController.index.bind(databaseController))
router.get('/latest-active', databaseController.getLatestActive.bind(databaseController))
router.get('/:id', databaseController.show.bind(databaseController))
router.post('/', requireAdmin, databaseController.uploadFile(), databaseController.create.bind(databaseController))
router.put('/:id', requireAdmin, databaseController.update.bind(databaseController))
router.delete('/:id', requireAdmin, databaseController.destroy.bind(databaseController))

// Download de arquivo
router.get('/:id/download', requireAdmin, databaseController.download.bind(databaseController))

// Execução de SQL
router.post('/execute-active/:serverId', requireAdmin, databaseController.executeActiveOnServer.bind(databaseController))
router.post('/:id/execute/:serverId', requireAdmin, databaseController.executeOnServer.bind(databaseController))

// Estatísticas
router.get('/stats/overview', requireAdmin, databaseController.stats.bind(databaseController))

export default router
