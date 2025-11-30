"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const BadgeController_1 = require("@/controllers/BadgeController");
const auth_1 = require("@/middleware/auth");
const router = (0, express_1.Router)();
const badgeController = new BadgeController_1.BadgeController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Emblemas
router.get('/', badgeController.index.bind(badgeController));
router.get('/:id', badgeController.show.bind(badgeController));
router.post('/', auth_1.requireAdmin, badgeController.create.bind(badgeController));
router.put('/:id', auth_1.requireAdmin, badgeController.update.bind(badgeController));
router.delete('/:id', auth_1.requireAdmin, badgeController.destroy.bind(badgeController));
// Upload de imagem para emblema
router.post('/:id/image', auth_1.requireAdmin, badgeController.uploadImage.bind(badgeController));
// Atribuir/remover emblemas de usuários
router.post('/assign', auth_1.requireAdmin, badgeController.assignToUser.bind(badgeController));
router.delete('/user/:userId/badge/:badgeCode', auth_1.requireAdmin, badgeController.removeFromUser.bind(badgeController));
// Emblemas de um usuário
router.get('/user/:userId', badgeController.getUserBadges.bind(badgeController));
// Manutenção
router.post('/clean-expired', auth_1.requireAdmin, badgeController.cleanExpired.bind(badgeController));
// Importar do emulador
router.post('/import/:serverId', auth_1.requireAdmin, badgeController.importFromEmulator.bind(badgeController));
// Estatísticas
router.get('/stats/overview', auth_1.requireAdmin, badgeController.stats.bind(badgeController));
// Atribuir/remover emblemas de usuários
router.post('/assign', auth_1.requireAdmin, badgeController.assignToUser.bind(badgeController));
router.delete('/user/:userId/badge/:badgeCode', auth_1.requireAdmin, badgeController.removeFromUser.bind(badgeController));
// Emblemas de um usuário
router.get('/user/:userId', badgeController.getUserBadges.bind(badgeController));
// Manutenção
router.post('/clean-expired', auth_1.requireAdmin, badgeController.cleanExpired.bind(badgeController));
// Importar do emulador
router.post('/import/:serverId', auth_1.requireAdmin, badgeController.importFromEmulator.bind(badgeController));
// Estatísticas
router.get('/stats/overview', auth_1.requireAdmin, badgeController.stats.bind(badgeController));
exports.default = router;
//# sourceMappingURL=badges.js.map