"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const UserController_1 = require("@/controllers/UserController");
const auth_1 = require("@/middleware/auth");
const router = (0, express_1.Router)();
const userController = new UserController_1.UserController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Listar usuários (admin only)
router.get('/', auth_1.requireAdmin, userController.index.bind(userController));
// Estatísticas dos usuários (admin only)
router.get('/stats', auth_1.requireAdmin, userController.statistics.bind(userController));
// Perfil do usuário atual
router.get('/profile', userController.profile.bind(userController));
// Permissões do usuário atual
router.get('/permissions', userController.permissions.bind(userController));
// Buscar usuário por ID (admin only)
router.get('/:id', auth_1.requireAdmin, userController.show.bind(userController));
// Criar usuário (admin only)
router.post('/', auth_1.requireAdmin, userController.store.bind(userController));
// Atualizar usuário
router.put('/:id', userController.update.bind(userController));
// Alterar senha
router.put('/:id/password', userController.changePassword.bind(userController));
// Remover usuário (admin only)
router.delete('/:id', auth_1.requireAdmin, userController.destroy.bind(userController));
exports.default = router;
//# sourceMappingURL=users.js.map