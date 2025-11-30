"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const PlanController_1 = require("@/controllers/PlanController");
const auth_1 = require("@/middleware/auth");
const router = (0, express_1.Router)();
const planController = new PlanController_1.PlanController();
// Todas as rotas requerem autenticação de admin
router.use(auth_1.authenticateToken);
router.use((0, auth_1.requirePermission)('admin.plans.manage'));
// Rotas para planos de servidor
router.get('/', planController.index.bind(planController));
router.post('/', planController.create.bind(planController));
router.get('/:id', planController.show.bind(planController));
router.put('/:id', planController.update.bind(planController));
router.delete('/:id', planController.delete.bind(planController));
exports.default = router;
//# sourceMappingURL=plans.js.map