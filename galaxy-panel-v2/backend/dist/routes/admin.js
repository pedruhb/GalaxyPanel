"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ServerController_1 = require("@/controllers/ServerController");
const auth_1 = require("@/middleware/auth");
const router = (0, express_1.Router)();
const serverController = new ServerController_1.ServerController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Iniciar personificação de usuário do servidor
router.post('/servers/:server_id/impersonate', (0, auth_1.requirePermission)('admin.impersonate'), serverController.impersonateUser.bind(serverController));
exports.default = router;
//# sourceMappingURL=admin.js.map