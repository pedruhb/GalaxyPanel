"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const LogController_1 = require("../controllers/LogController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const logController = new LogController_1.LogController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Listar logs (admin only)
router.get('/', auth_1.requireAdmin, logController.index.bind(logController));
// Listar logs de admin
router.get('/admin', auth_1.requireAdmin, logController.adminLogs.bind(logController));
// Estatísticas de logs (admin only)
router.get('/stats', auth_1.requireAdmin, logController.stats.bind(logController));
// Exportar logs (admin only)
router.get('/export', auth_1.requireAdmin, logController.export.bind(logController));
// Criar log manualmente (admin only)
router.post('/', auth_1.requireAdmin, logController.create.bind(logController));
// Criar log de admin
router.post('/admin', logController.createAdminLog.bind(logController));
// Limpar logs antigos (admin only)
router.post('/clean', auth_1.requireAdmin, logController.cleanOldLogs.bind(logController));
// Logs por servidor
router.get('/server/:serverId', logController.getServerLogs.bind(logController));
// Logs por usuário
router.get('/user/:userId', logController.getUserLogs.bind(logController));
// Logs de conversa
router.get('/conversation', logController.getConversationLogs.bind(logController));
// Logs de console
router.get('/console', logController.getConsoleLogs.bind(logController));
exports.default = router;
//# sourceMappingURL=logs.js.map