"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const AuthController_1 = require("../controllers/AuthController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const authController = new AuthController_1.AuthController();
// Login geral (cliente)
router.post('/login', authController.login.bind(authController));
// Login específico para admin
router.post('/admin/login', authController.adminLogin.bind(authController));
// Login específico para revendedor
router.post('/reseller/login', authController.resellerLogin.bind(authController));
// Refresh token
router.post('/refresh', authController.refreshToken.bind(authController));
// Verificar token (requer autenticação)
router.get('/verify', auth_1.authenticateToken, authController.verifyToken.bind(authController));
// Logout (requer autenticação)
router.post('/logout', auth_1.authenticateToken, authController.logout.bind(authController));
// Recuperação de senha
router.post('/forgot-password', authController.forgotPassword.bind(authController));
router.post('/reset-password', authController.resetPassword.bind(authController));
exports.default = router;
//# sourceMappingURL=auth.js.map