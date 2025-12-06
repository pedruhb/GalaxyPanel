"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const UserManagementController_1 = require("../controllers/UserManagementController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const userController = new UserManagementController_1.UserManagementController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Usuários
router.get('/users', userController.listUsers.bind(userController));
router.get('/users/search/:identifier', userController.findUser.bind(userController));
router.put('/users/:userId', auth_1.requireAdmin, userController.updateUser.bind(userController));
// Inventário
router.get('/users/:userId/inventory', userController.getUserInventory.bind(userController));
router.post('/users/:userId/inventory/give', auth_1.requireAdmin, userController.giveItem.bind(userController));
router.post('/users/:userId/inventory/remove', auth_1.requireAdmin, userController.removeItem.bind(userController));
// Staff
router.get('/staff', userController.getStaff.bind(userController));
// Quartos
router.get('/rooms', userController.getRooms.bind(userController));
router.put('/rooms/:roomId', auth_1.requireAdmin, userController.updateRoom.bind(userController));
// Ações em quartos
router.post('/rooms/:roomId/kick/:userId', auth_1.requireAdmin, userController.kickUserFromRoom.bind(userController));
router.post('/rooms/:roomId/ban/:userId', auth_1.requireAdmin, userController.banUserFromRoom.bind(userController));
// Estatísticas
router.get('/stats/users', auth_1.requireAdmin, userController.getUserStats.bind(userController));
exports.default = router;
//# sourceMappingURL=user-management.js.map