import { Router } from 'express'
import { RaresController } from '@/controllers/RaresController'
import { authenticateToken, requireAdmin } from '@/middleware/auth'

const router = Router()
const raresController = new RaresController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Itens raros
router.get('/', raresController.index.bind(raresController))
router.get('/:id', raresController.show.bind(raresController))
router.post('/', requireAdmin, raresController.create.bind(raresController))
router.put('/:id', requireAdmin, raresController.update.bind(raresController))
router.delete('/:id', requireAdmin, raresController.destroy.bind(raresController))

// Upload de imagem
router.post('/:id/image', requireAdmin, raresController.uploadImage.bind(raresController))

// Buscar por tipo
router.get('/type/:type', raresController.getByType.bind(raresController))

// Buscar por raridade
router.get('/rarity/:rarityLevel', raresController.getByRarity.bind(raresController))

// Histórico de vendas
router.get('/:id/sales', raresController.getSaleHistory.bind(raresController))

// Vendas
router.get('/sales/list', raresController.sales.bind(raresController))
router.post('/sales', requireAdmin, raresController.createSale.bind(raresController))

// Estatísticas
router.get('/stats/overview', requireAdmin, raresController.stats.bind(raresController))

export default router
