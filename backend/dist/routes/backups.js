"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const BackupController_1 = require("../controllers/BackupController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const backupController = new BackupController_1.BackupController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Listar backups (admin only)
router.get('/', auth_1.requireAdmin, backupController.index.bind(backupController));
// Estatísticas de backups (admin only)
router.get('/stats', auth_1.requireAdmin, backupController.stats.bind(backupController));
// Buscar backup por ID
router.get('/:id', backupController.show.bind(backupController));
// Verificar status de backup
router.get('/:id/status', backupController.checkStatus.bind(backupController));
// Download de backup (admin only)
router.get('/:id/download', auth_1.requireAdmin, backupController.download.bind(backupController));
// Criar backup (admin only)
router.post('/', auth_1.requireAdmin, backupController.create.bind(backupController));
// Restaurar backup (admin only)
router.post('/restore', auth_1.requireAdmin, backupController.restore.bind(backupController));
// Limpar backups antigos (admin only)
router.post('/clean', auth_1.requireAdmin, backupController.cleanOld.bind(backupController));
// Deletar backup (admin only)
router.delete('/:id', auth_1.requireAdmin, backupController.destroy.bind(backupController));
// Backups por servidor
router.get('/server/:serverId', backupController.getServerBackups.bind(backupController));
exports.default = router;
//# sourceMappingURL=backups.js.map