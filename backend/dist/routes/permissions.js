"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const PermissionController_1 = require("../controllers/PermissionController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const permissionController = new PermissionController_1.PermissionController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Listar todas as permissões disponíveis
router.get('/', permissionController.index.bind(permissionController));
// Buscar permissões de um plano
router.get('/:planId', permissionController.show.bind(permissionController));
// Atualizar permissões de um plano (admin only)
router.put('/:planId', auth_1.requireAdmin, permissionController.update.bind(permissionController));
// Criar permissões padrão para um plano (admin only)
router.post('/:planId', auth_1.requireAdmin, permissionController.create.bind(permissionController));
// Copiar permissões entre planos (admin only)
router.post('/:fromPlanId/copy/:toPlanId', auth_1.requireAdmin, permissionController.copy.bind(permissionController));
// Resetar permissões de um plano (admin only)
router.post('/:planId/reset', auth_1.requireAdmin, permissionController.reset.bind(permissionController));
// Exportar permissões de um plano
router.get('/:planId/export', permissionController.export.bind(permissionController));
// Importar permissões para um plano (admin only)
router.post('/:planId/import', auth_1.requireAdmin, permissionController.import.bind(permissionController));
// Contar planos com uma permissão específica
router.get('/count/:permission', permissionController.countByPermission.bind(permissionController));
exports.default = router;
//# sourceMappingURL=permissions.js.map