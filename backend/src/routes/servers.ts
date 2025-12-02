import { Router } from 'express'
import { ServerController } from '../controllers/ServerController'
import { authenticateToken, requireAdmin, requireAnyPermission } from '../middleware/auth'

const router = Router()
const serverController = new ServerController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Listar servidores (admin e revendedores)
router.get('/',
  requireAnyPermission('admin.servers.view', 'reseller.servers.view'),
  serverController.index.bind(serverController)
)

// Buscar servidor por ID
router.get('/:id',
  requireAnyPermission('admin.servers.view', 'reseller.servers.view'),
  serverController.show.bind(serverController)
)

// Criar servidor (apenas admin)
router.post('/',
  requireAdmin,
  serverController.create.bind(serverController)
)

// Atualizar servidor
router.put('/:id',
  requireAnyPermission('admin.servers.edit', 'reseller.servers.edit'),
  serverController.update.bind(serverController)
)

// Suspender/reativar servidor
router.patch('/:id/status',
  requireAnyPermission('admin.servers.edit', 'reseller.servers.edit'),
  serverController.updateStatus.bind(serverController)
)

// Trocar domínio do servidor
router.patch('/:id/domain',
  requireAnyPermission('admin.servers.edit', 'reseller.servers.edit'),
  serverController.changeDomain.bind(serverController)
)

// Deletar servidor (apenas admin)
router.delete('/:id',
  requireAdmin,
  serverController.destroy.bind(serverController)
)

// Verificar limites do revendedor
router.get('/limits/check',
  authenticateToken,
  serverController.checkLimits.bind(serverController)
)

export default router
