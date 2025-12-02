import { Router } from 'express'
import { UserManagementController } from '../controllers/UserManagementController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()
const userController = new UserManagementController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Usuários
router.get('/users', userController.listUsers.bind(userController))
router.get('/users/search/:identifier', userController.findUser.bind(userController))
router.put('/users/:userId', requireAdmin, userController.updateUser.bind(userController))

// Inventário
router.get('/users/:userId/inventory', userController.getUserInventory.bind(userController))
router.post('/users/:userId/inventory/give', requireAdmin, userController.giveItem.bind(userController))
router.post('/users/:userId/inventory/remove', requireAdmin, userController.removeItem.bind(userController))

// Staff
router.get('/staff', userController.getStaff.bind(userController))

// Quartos
router.get('/rooms', userController.getRooms.bind(userController))
router.put('/rooms/:roomId', requireAdmin, userController.updateRoom.bind(userController))

// Ações em quartos
router.post('/rooms/:roomId/kick/:userId', requireAdmin, userController.kickUserFromRoom.bind(userController))
router.post('/rooms/:roomId/ban/:userId', requireAdmin, userController.banUserFromRoom.bind(userController))

// Estatísticas
router.get('/stats/users', requireAdmin, userController.getUserStats.bind(userController))

export default router
