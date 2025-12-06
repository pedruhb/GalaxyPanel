"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const CatalogController_1 = require("../controllers/CatalogController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const catalogController = new CatalogController_1.CatalogController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Páginas do catálogo
router.get('/pages', catalogController.indexPages.bind(catalogController));
router.get('/pages/:id', catalogController.showPage.bind(catalogController));
router.post('/pages', auth_1.requireAdmin, catalogController.createPage.bind(catalogController));
router.put('/pages/:id', auth_1.requireAdmin, catalogController.updatePage.bind(catalogController));
router.delete('/pages/:id', auth_1.requireAdmin, catalogController.deletePage.bind(catalogController));
// Upload de ícone para página
router.post('/pages/:pageId/icon', auth_1.requireAdmin, catalogController.uploadIcon.bind(catalogController));
// Itens do catálogo
router.get('/items', catalogController.indexItems.bind(catalogController));
router.get('/items/:id', catalogController.showItem.bind(catalogController));
router.post('/items', auth_1.requireAdmin, catalogController.createItem.bind(catalogController));
router.put('/items/:id', auth_1.requireAdmin, catalogController.updateItem.bind(catalogController));
router.delete('/items/:id', auth_1.requireAdmin, catalogController.deleteItem.bind(catalogController));
// Buscar itens por página
router.get('/pages/:pageId/items', catalogController.getItemsByPage.bind(catalogController));
// Reordenar
router.post('/pages/reorder', auth_1.requireAdmin, catalogController.reorderPages.bind(catalogController));
router.post('/items/reorder', auth_1.requireAdmin, catalogController.reorderItems.bind(catalogController));
// Estatísticas
router.get('/stats', auth_1.requireAdmin, catalogController.stats.bind(catalogController));
exports.default = router;
//# sourceMappingURL=catalog.js.map