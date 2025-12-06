"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const MobisController_1 = require("../controllers/MobisController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const mobisController = new MobisController_1.MobisController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Mobis (móveis)
router.get('/', mobisController.index.bind(mobisController));
router.get('/:id', mobisController.show.bind(mobisController));
router.post('/', auth_1.requireAdmin, mobisController.create.bind(mobisController));
router.put('/:id', auth_1.requireAdmin, mobisController.update.bind(mobisController));
router.delete('/:id', auth_1.requireAdmin, mobisController.destroy.bind(mobisController));
// Buscar similares
router.get('/similar/:spriteId', mobisController.findSimilar.bind(mobisController));
// Import/Export
router.get('/export/all', auth_1.requireAdmin, mobisController.export.bind(mobisController));
router.post('/import', auth_1.requireAdmin, mobisController.import.bind(mobisController));
// Manutenção
router.post('/clean-unused', auth_1.requireAdmin, mobisController.cleanUnused.bind(mobisController));
// Estatísticas
router.get('/stats/overview', auth_1.requireAdmin, mobisController.stats.bind(mobisController));
exports.default = router;
//# sourceMappingURL=mobis.js.map