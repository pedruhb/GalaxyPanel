import { Router } from 'express'
import { CatalogController } from '@/controllers/CatalogController'
import { authenticateToken, requireAdmin } from '@/middleware/auth'

const router = Router()
const catalogController = new CatalogController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Páginas do catálogo
router.get('/pages', catalogController.indexPages.bind(catalogController))
router.get('/pages/:id', catalogController.showPage.bind(catalogController))
router.post('/pages', requireAdmin, catalogController.createPage.bind(catalogController))
router.put('/pages/:id', requireAdmin, catalogController.updatePage.bind(catalogController))
router.delete('/pages/:id', requireAdmin, catalogController.deletePage.bind(catalogController))

// Upload de ícone para página
router.post('/pages/:pageId/icon', requireAdmin, catalogController.uploadIcon.bind(catalogController))

// Itens do catálogo
router.get('/items', catalogController.indexItems.bind(catalogController))
router.get('/items/:id', catalogController.showItem.bind(catalogController))
router.post('/items', requireAdmin, catalogController.createItem.bind(catalogController))
router.put('/items/:id', requireAdmin, catalogController.updateItem.bind(catalogController))
router.delete('/items/:id', requireAdmin, catalogController.deleteItem.bind(catalogController))

// Buscar itens por página
router.get('/pages/:pageId/items', catalogController.getItemsByPage.bind(catalogController))

// Reordenar
router.post('/pages/reorder', requireAdmin, catalogController.reorderPages.bind(catalogController))
router.post('/items/reorder', requireAdmin, catalogController.reorderItems.bind(catalogController))

// Estatísticas
router.get('/stats', requireAdmin, catalogController.stats.bind(catalogController))

export default router
