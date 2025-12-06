"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const BadgeController_1 = require("../controllers/BadgeController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const badgeController = new BadgeController_1.BadgeController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Emblemas disponíveis (visualização pública)
router.get('/', badgeController.index.bind(badgeController));
router.get('/:id', badgeController.show.bind(badgeController));
// Emblemas do usuário atual
router.get('/user/me', badgeController.getUserBadges.bind(badgeController));
// Emblemas de um usuário específico (para admins verem)
router.get('/user/:userId', badgeController.getUserBadges.bind(badgeController));
exports.default = router;
//# sourceMappingURL=badges.js.map