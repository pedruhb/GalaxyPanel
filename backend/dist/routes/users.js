"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const UserController_1 = require("../controllers/UserController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const userController = new UserController_1.UserController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Perfil do usuário atual
router.get('/profile', userController.profile.bind(userController));
// Permissões do usuário atual
router.get('/permissions', userController.permissions.bind(userController));
// Atualizar próprio perfil
router.put('/profile', userController.update.bind(userController));
// Alterar própria senha
router.put('/password', userController.changePassword.bind(userController));
exports.default = router;
//# sourceMappingURL=users.js.map