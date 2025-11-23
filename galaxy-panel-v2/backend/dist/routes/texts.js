"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const TextController_1 = require("@/controllers/TextController");
const auth_1 = require("@/middleware/auth");
const router = (0, express_1.Router)();
const textController = new TextController_1.TextController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Textos do emulador
router.get('/', textController.index.bind(textController));
router.get('/:key', textController.show.bind(textController));
router.put('/:key', auth_1.requireAdmin, textController.update.bind(textController));
// Por categoria
router.get('/category/:category', textController.getByCategory.bind(textController));
// Import/Export
router.get('/export/all', auth_1.requireAdmin, textController.export.bind(textController));
router.post('/import', auth_1.requireAdmin, textController.import.bind(textController));
router.post('/reset', auth_1.requireAdmin, textController.reset.bind(textController));
// Utilitários
router.post('/validate', textController.validate.bind(textController));
// Manutenção e integridade
router.get('/integrity/check', auth_1.requireAdmin, textController.checkIntegrity.bind(textController));
router.post('/integrity/clean', auth_1.requireAdmin, textController.cleanCorrupted.bind(textController));
// Estatísticas
router.get('/stats/overview', auth_1.requireAdmin, textController.stats.bind(textController));
exports.default = router;
//# sourceMappingURL=texts.js.map