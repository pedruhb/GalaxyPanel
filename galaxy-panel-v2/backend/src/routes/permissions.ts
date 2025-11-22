import { Router } from 'express'
import { PermissionController } from '@/controllers/PermissionController'
import { authenticateToken, requireAdmin } from '@/middleware/auth'

const router = Router()
const permissionController = new PermissionController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Listar todas as permissões disponíveis
router.get('/', permissionController.index.bind(permissionController))

// Buscar permissões de um plano
router.get('/:planId', permissionController.show.bind(permissionController))

// Atualizar permissões de um plano (admin only)
router.put('/:planId', requireAdmin, permissionController.update.bind(permissionController))

// Criar permissões padrão para um plano (admin only)
router.post('/:planId', requireAdmin, permissionController.create.bind(permissionController))

// Copiar permissões entre planos (admin only)
router.post('/:fromPlanId/copy/:toPlanId', requireAdmin, permissionController.copy.bind(permissionController))

// Resetar permissões de um plano (admin only)
router.post('/:planId/reset', requireAdmin, permissionController.reset.bind(permissionController))

// Exportar permissões de um plano
router.get('/:planId/export', permissionController.export.bind(permissionController))

// Importar permissões para um plano (admin only)
router.post('/:planId/import', requireAdmin, permissionController.import.bind(permissionController))

// Contar planos com uma permissão específica
router.get('/count/:permission', permissionController.countByPermission.bind(permissionController))

export default router
