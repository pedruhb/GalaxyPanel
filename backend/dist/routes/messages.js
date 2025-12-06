"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const MessageController_1 = require("../controllers/MessageController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const messageController = new MessageController_1.MessageController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Listar mensagens (apenas admin)
router.get('/', auth_1.requireAdmin, messageController.index.bind(messageController));
// Criar mensagem (apenas admin)
router.post('/', auth_1.requireAdmin, messageController.create.bind(messageController));
// Atualizar mensagem (apenas admin)
router.put('/:id', auth_1.requireAdmin, messageController.update.bind(messageController));
// Ativar/desativar mensagem (apenas admin)
router.patch('/:id/toggle', auth_1.requireAdmin, messageController.toggleActive.bind(messageController));
// Excluir mensagem (apenas admin)
router.delete('/:id', auth_1.requireAdmin, messageController.delete.bind(messageController));
exports.default = router;
//# sourceMappingURL=messages.js.map