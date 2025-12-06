"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const PluginController_1 = require("../controllers/PluginController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const pluginController = new PluginController_1.PluginController();
// Todas as rotas requerem autenticação
router.use(auth_1.authenticateToken);
// Listar plugins
router.get('/', pluginController.index.bind(pluginController));
// Estatísticas dos plugins
router.get('/stats', pluginController.stats.bind(pluginController));
// Listar plugins disponíveis para instalação
router.get('/available', pluginController.listAvailable.bind(pluginController));
// Buscar plugin por ID
router.get('/:id', pluginController.show.bind(pluginController));
// Obter configuração do plugin
router.get('/:id/config', pluginController.getConfig.bind(pluginController));
// Criar plugin (admin only)
router.post('/', auth_1.requireAdmin, pluginController.create.bind(pluginController));
// Upload de plugin (admin only) - TEMPORARIAMENTE DESABILITADO
// router.post('/upload', requireAdmin, pluginController.upload.bind(pluginController))
// Atualizar plugin
router.put('/:id', pluginController.update.bind(pluginController));
// Atualizar configuração do plugin
router.put('/:id/config', pluginController.updateConfig.bind(pluginController));
// Habilitar plugin
router.post('/:id/enable', pluginController.enable.bind(pluginController));
// Desabilitar plugin
router.post('/:id/disable', pluginController.disable.bind(pluginController));
// Sincronizar plugins com servidor
router.post('/sync/:serverId', pluginController.sync.bind(pluginController));
// Deletar plugin (admin only)
router.delete('/:id', auth_1.requireAdmin, pluginController.destroy.bind(pluginController));
exports.default = router;
//# sourceMappingURL=plugins.js.map