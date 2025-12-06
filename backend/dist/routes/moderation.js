"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ModerationController_1 = require("../controllers/ModerationController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const moderationController = new ModerationController_1.ModerationController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Bans
router.get('/bans', moderationController.getBans.bind(moderationController));
router.post('/bans', moderationController.createBan.bind(moderationController));
router.post('/bans/:id/revoke', moderationController.revokeBan.bind(moderationController));
router.get('/bans/check', moderationController.checkBan.bind(moderationController));
// Mutes
router.get('/mutes', moderationController.getMutes.bind(moderationController));
router.post('/mutes', moderationController.createMute.bind(moderationController));
router.post('/mutes/:id/revoke', moderationController.revokeMute.bind(moderationController));
router.get('/mutes/check/:user_id', moderationController.checkMute.bind(moderationController));
// Kicks
router.get('/kicks', moderationController.getKicks.bind(moderationController));
router.post('/kicks', moderationController.createKick.bind(moderationController));
// Estatísticas e manutenção
router.get('/stats', moderationController.getStats.bind(moderationController));
router.post('/clean-expired', moderationController.cleanExpired.bind(moderationController));
exports.default = router;
//# sourceMappingURL=moderation.js.map