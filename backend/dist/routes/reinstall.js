"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ReinstallController_1 = require("../controllers/ReinstallController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const reinstallController = new ReinstallController_1.ReinstallController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Reinicialização de CMS
router.post('/cms', reinstallController.reinstallCMS.bind(reinstallController));
// Reinicialização de banco de dados
router.post('/database', reinstallController.reinstallDatabase.bind(reinstallController));
// Reinicialização de emulador
router.post('/emulator', reinstallController.reinstallEmulator.bind(reinstallController));
// Listar versões disponíveis
router.get('/cms/versions', reinstallController.listAvailableCMS.bind(reinstallController));
router.get('/emulator/versions', reinstallController.listAvailableEmulators.bind(reinstallController));
exports.default = router;
//# sourceMappingURL=reinstall.js.map