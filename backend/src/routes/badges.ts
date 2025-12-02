import { Router } from 'express'
import { BadgeController } from '../controllers/BadgeController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()
const badgeController = new BadgeController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Emblemas
router.get('/', badgeController.index.bind(badgeController))
router.get('/:id', badgeController.show.bind(badgeController))
router.post('/', requireAdmin, badgeController.create.bind(badgeController))
router.put('/:id', requireAdmin, badgeController.update.bind(badgeController))
router.delete('/:id', requireAdmin, badgeController.destroy.bind(badgeController))

// Upload de imagem para emblema
router.post('/:id/image', requireAdmin, badgeController.uploadImage.bind(badgeController))

// Atribuir/remover emblemas de usuários
router.post('/assign', requireAdmin, badgeController.assignToUser.bind(badgeController))
router.delete('/user/:userId/badge/:badgeCode', requireAdmin, badgeController.removeFromUser.bind(badgeController))

// Emblemas de um usuário
router.get('/user/:userId', badgeController.getUserBadges.bind(badgeController))

// Manutenção
router.post('/clean-expired', requireAdmin, badgeController.cleanExpired.bind(badgeController))

// Importar do emulador
router.post('/import/:serverId', requireAdmin, badgeController.importFromEmulator.bind(badgeController))

// Estatísticas
router.get('/stats/overview', requireAdmin, badgeController.stats.bind(badgeController))

// Atribuir/remover emblemas de usuários
router.post('/assign', requireAdmin, badgeController.assignToUser.bind(badgeController))
router.delete('/user/:userId/badge/:badgeCode', requireAdmin, badgeController.removeFromUser.bind(badgeController))

// Emblemas de um usuário
router.get('/user/:userId', badgeController.getUserBadges.bind(badgeController))

// Manutenção
router.post('/clean-expired', requireAdmin, badgeController.cleanExpired.bind(badgeController))

// Importar do emulador
router.post('/import/:serverId', requireAdmin, badgeController.importFromEmulator.bind(badgeController))

// Estatísticas
router.get('/stats/overview', requireAdmin, badgeController.stats.bind(badgeController))

export default router
