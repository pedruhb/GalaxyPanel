"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const DatabaseController_1 = require("../controllers/DatabaseController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const databaseController = new DatabaseController_1.DatabaseController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Releases de banco de dados
router.get('/', databaseController.index.bind(databaseController));
router.get('/latest-active', databaseController.getLatestActive.bind(databaseController));
router.get('/:id', databaseController.show.bind(databaseController));
router.post('/', auth_1.requireAdmin, databaseController.uploadFile(), databaseController.create.bind(databaseController));
router.put('/:id', auth_1.requireAdmin, databaseController.update.bind(databaseController));
router.delete('/:id', auth_1.requireAdmin, databaseController.destroy.bind(databaseController));
// Download de arquivo
router.get('/:id/download', auth_1.requireAdmin, databaseController.download.bind(databaseController));
// Execução de SQL
router.post('/execute-active/:serverId', auth_1.requireAdmin, databaseController.executeActiveOnServer.bind(databaseController));
router.post('/:id/execute/:serverId', auth_1.requireAdmin, databaseController.executeOnServer.bind(databaseController));
// Estatísticas
router.get('/stats/overview', auth_1.requireAdmin, databaseController.stats.bind(databaseController));
exports.default = router;
//# sourceMappingURL=database.js.map