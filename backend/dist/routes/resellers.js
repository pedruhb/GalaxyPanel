"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ResellerController_1 = require("../controllers/ResellerController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const resellerController = new ResellerController_1.ResellerController();
// Todas as rotas de revendedor requerem autenticação e sessão de revendedor
router.use(auth_1.authenticateToken);
router.use(auth_1.loadPermissions);
// ===== PLANOS (LISTAGEM PARA REVENDEDORES) =====
router.get('/plans', auth_1.requireResellerSession, resellerController.getPlans.bind(resellerController));
router.get('/plans/:id', auth_1.requireResellerSession, resellerController.getPlan.bind(resellerController));
// ===== CONTAS (APENAS ADMIN) =====
router.get('/accounts', auth_1.requireAdmin, resellerController.getAccounts.bind(resellerController));
router.get('/accounts/:id', auth_1.requireAdmin, resellerController.getAccount.bind(resellerController));
router.post('/accounts', auth_1.requireAdmin, resellerController.createAccount.bind(resellerController));
router.put('/accounts/:id', auth_1.requireAdmin, resellerController.updateAccount.bind(resellerController));
router.delete('/accounts/:id', auth_1.requireAdmin, resellerController.deleteAccount.bind(resellerController));
// ===== DASHBOARD REVENDEDOR =====
router.get('/dashboard', auth_1.requireResellerSession, resellerController.getDashboard.bind(resellerController));
// ===== UTILITÁRIOS =====
router.get('/limits/:reseller_id', auth_1.requireAdmin, resellerController.checkLimits.bind(resellerController));
// ===== ESTATÍSTICAS =====
router.get('/stats', auth_1.requireAdmin, resellerController.getStats.bind(resellerController));
exports.default = router;
//# sourceMappingURL=resellers.js.map