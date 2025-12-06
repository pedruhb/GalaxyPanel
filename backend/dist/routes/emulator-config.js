"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const EmulatorConfigController_1 = require("../controllers/EmulatorConfigController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const configController = new EmulatorConfigController_1.EmulatorConfigController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Configurações do emulador
router.get('/', configController.index.bind(configController));
router.get('/:key', configController.show.bind(configController));
router.put('/:key', auth_1.requireAdmin, configController.update.bind(configController));
router.post('/', auth_1.requireAdmin, configController.create.bind(configController));
router.delete('/:key', auth_1.requireAdmin, configController.destroy.bind(configController));
// Atualização em lote
router.put('/bulk/update', auth_1.requireAdmin, configController.bulkUpdate.bind(configController));
// Por categoria
router.get('/categories/all', configController.getByCategory.bind(configController));
router.get('/categories/:category', configController.getCategory.bind(configController));
// Import/Export
router.get('/export/all', auth_1.requireAdmin, configController.export.bind(configController));
router.post('/import', auth_1.requireAdmin, configController.import.bind(configController));
router.post('/reset', auth_1.requireAdmin, configController.reset.bind(configController));
// Utilitários
router.post('/validate', configController.validate.bind(configController));
// Estatísticas
router.get('/stats/overview', auth_1.requireAdmin, configController.stats.bind(configController));
exports.default = router;
//# sourceMappingURL=emulator-config.js.map