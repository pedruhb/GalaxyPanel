"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const FilterController_1 = require("../controllers/FilterController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const filterController = new FilterController_1.FilterController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Filtros de palavras
router.get('/', filterController.index.bind(filterController));
router.get('/:id', filterController.show.bind(filterController));
router.post('/', auth_1.requireAdmin, filterController.create.bind(filterController));
router.put('/:id', auth_1.requireAdmin, filterController.update.bind(filterController));
router.delete('/:id', auth_1.requireAdmin, filterController.destroy.bind(filterController));
// Verificação de texto
router.post('/check', filterController.checkText.bind(filterController));
// Import/Export
router.get('/export/all', auth_1.requireAdmin, filterController.export.bind(filterController));
router.post('/import', auth_1.requireAdmin, filterController.import.bind(filterController));
// Manutenção
router.post('/clean-old', auth_1.requireAdmin, filterController.cleanOld.bind(filterController));
// Estatísticas
router.get('/stats/overview', auth_1.requireAdmin, filterController.stats.bind(filterController));
exports.default = router;
//# sourceMappingURL=filters.js.map