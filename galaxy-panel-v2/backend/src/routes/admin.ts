import { Router } from 'express'
import { ServerController } from '@/controllers/ServerController'
import { authenticateToken, requirePermission } from '@/middleware/auth'

const router = Router()
const serverController = new ServerController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Iniciar personificação de usuário do servidor
router.post('/servers/:server_id/impersonate',
  requirePermission('admin.impersonate'),
  serverController.impersonateUser.bind(serverController)
)

export default router
