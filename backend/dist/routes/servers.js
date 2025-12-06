"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ServerController_1 = require("../controllers/ServerController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const serverController = new ServerController_1.ServerController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Listar servidores (admin e revendedores)
router.get('/', (0, auth_1.requireAnyPermission)('admin.servers.view', 'reseller.servers.view'), serverController.index.bind(serverController));
// Buscar servidor por ID
router.get('/:id', (0, auth_1.requireAnyPermission)('admin.servers.view', 'reseller.servers.view'), serverController.show.bind(serverController));
// Criar servidor (apenas admin)
router.post('/', auth_1.requireAdmin, serverController.create.bind(serverController));
// Atualizar servidor
router.put('/:id', (0, auth_1.requireAnyPermission)('admin.servers.edit', 'reseller.servers.edit'), serverController.update.bind(serverController));
// Suspender/reativar servidor
router.patch('/:id/status', (0, auth_1.requireAnyPermission)('admin.servers.edit', 'reseller.servers.edit'), serverController.updateStatus.bind(serverController));
// Trocar domínio do servidor
router.patch('/:id/domain', (0, auth_1.requireAnyPermission)('admin.servers.edit', 'reseller.servers.edit'), serverController.changeDomain.bind(serverController));
// Deletar servidor (apenas admin)
router.delete('/:id', auth_1.requireAdmin, serverController.destroy.bind(serverController));
// Verificar limites do revendedor
router.get('/limits/check', auth_1.authenticateToken, serverController.checkLimits.bind(serverController));
exports.default = router;
//# sourceMappingURL=servers.js.map