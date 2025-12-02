import { Router } from 'express'
import { BackupController } from '../controllers/BackupController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()
const backupController = new BackupController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Listar backups (admin only)
router.get('/', requireAdmin, backupController.index.bind(backupController))

// Estatísticas de backups (admin only)
router.get('/stats', requireAdmin, backupController.stats.bind(backupController))

// Buscar backup por ID
router.get('/:id', backupController.show.bind(backupController))

// Verificar status de backup
router.get('/:id/status', backupController.checkStatus.bind(backupController))

// Download de backup (admin only)
router.get('/:id/download', requireAdmin, backupController.download.bind(backupController))

// Criar backup (admin only)
router.post('/', requireAdmin, backupController.create.bind(backupController))

// Restaurar backup (admin only)
router.post('/restore', requireAdmin, backupController.restore.bind(backupController))

// Limpar backups antigos (admin only)
router.post('/clean', requireAdmin, backupController.cleanOld.bind(backupController))

// Deletar backup (admin only)
router.delete('/:id', requireAdmin, backupController.destroy.bind(backupController))

// Backups por servidor
router.get('/server/:serverId', backupController.getServerBackups.bind(backupController))

export default router
