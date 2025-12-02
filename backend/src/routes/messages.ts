import { Router } from 'express'
import { MessageController } from '../controllers/MessageController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()
const messageController = new MessageController()

// Todas as rotas requerem autenticação
router.use(authenticateToken)

// Listar mensagens (apenas admin)
router.get('/', requireAdmin, messageController.index.bind(messageController))

// Criar mensagem (apenas admin)
router.post('/', requireAdmin, messageController.create.bind(messageController))

// Atualizar mensagem (apenas admin)
router.put('/:id', requireAdmin, messageController.update.bind(messageController))

// Ativar/desativar mensagem (apenas admin)
router.patch('/:id/toggle', requireAdmin, messageController.toggleActive.bind(messageController))

// Excluir mensagem (apenas admin)
router.delete('/:id', requireAdmin, messageController.delete.bind(messageController))

export default router
