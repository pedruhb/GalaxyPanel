"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const EmulatorController_1 = require("../controllers/EmulatorController");
const router = (0, express_1.Router)();
const emulatorController = new EmulatorController_1.EmulatorController();
// Lista todas as instâncias
router.get('/', emulatorController.index.bind(emulatorController));
// Busca instância por servidor ID
router.get('/:serverId', emulatorController.show.bind(emulatorController));
// Cria nova instância
router.post('/', emulatorController.store.bind(emulatorController));
// Inicia emulador
router.post('/:serverId/start', emulatorController.start.bind(emulatorController));
// Para emulador
router.post('/:serverId/stop', emulatorController.stop.bind(emulatorController));
// Reinicia emulador
router.post('/:serverId/restart', emulatorController.restart.bind(emulatorController));
// Status do emulador
router.get('/:serverId/status', emulatorController.status.bind(emulatorController));
// Logs do emulador
router.get('/:serverId/logs', emulatorController.logs.bind(emulatorController));
// Envia comando para emulador
router.post('/:serverId/command', emulatorController.command.bind(emulatorController));
// Lista plugins
router.get('/:serverId/plugins', emulatorController.plugins.bind(emulatorController));
// Remove instância
router.delete('/:serverId', emulatorController.destroy.bind(emulatorController));
exports.default = router;
//# sourceMappingURL=emulator.js.map