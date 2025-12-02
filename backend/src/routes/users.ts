import { Router } from 'express'
import { UserController } from '../controllers/UserController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()
const userController = new UserController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Listar usuários (admin only)
router.get('/', requireAdmin, userController.index.bind(userController))

// Estatísticas dos usuários (admin only)
router.get('/stats', requireAdmin, userController.statistics.bind(userController))

// Perfil do usuário atual
router.get('/profile', userController.profile.bind(userController))

// Permissões do usuário atual
router.get('/permissions', userController.permissions.bind(userController))

// Buscar usuário por ID (admin only)
router.get('/:id', requireAdmin, userController.show.bind(userController))

// Criar usuário (admin only)
router.post('/', requireAdmin, userController.store.bind(userController))

// Atualizar usuário
router.put('/:id', userController.update.bind(userController))

// Alterar senha
router.put('/:id/password', userController.changePassword.bind(userController))

// Remover usuário (admin only)
router.delete('/:id', requireAdmin, userController.destroy.bind(userController))

export default router
