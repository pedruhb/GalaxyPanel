"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const UserApiController_1 = require("../controllers/UserApiController");
const UserApiController_2 = require("../controllers/UserApiController");
const router = (0, express_1.Router)();
const userApiController = new UserApiController_1.UserApiController();
// Middleware de autenticação da API key
const authenticateApiKey = UserApiController_2.UserApiController.authenticateApiKey;
const logApiRequest = UserApiController_2.UserApiController.logApiRequest;
// ============ API KEYS MANAGEMENT ============
/**
 * @swagger
 * /user-api/keys:
 *   get:
 *     summary: Listar API keys do usuário
 *     tags: [User API - API Keys]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Lista de API keys
 *       401:
 *         description: API key inválida
 */
router.get('/keys', authenticateApiKey, userApiController.listApiKeys.bind(userApiController));
/**
 * @swagger
 * /user-api/keys:
 *   post:
 *     summary: Criar nova API key
 *     tags: [User API - API Keys]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Nome da API key
 *               permissions:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Permissões da API key
 *               expires_at:
 *                 type: string
 *                 format: date-time
 *                 description: Data de expiração
 *     responses:
 *       201:
 *         description: API key criada
 *       400:
 *         description: Dados inválidos
 */
router.post('/keys', authenticateApiKey, userApiController.createApiKey.bind(userApiController));
/**
 * @swagger
 * /user-api/keys/{id}:
 *   put:
 *     summary: Atualizar API key
 *     tags: [User API - API Keys]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               permissions:
 *                 type: array
 *                 items:
 *                   type: string
 *               is_active:
 *                 type: boolean
 *               expires_at:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: API key atualizada
 *       404:
 *         description: API key não encontrada
 */
router.put('/keys/:id', authenticateApiKey, userApiController.updateApiKey.bind(userApiController));
/**
 * @swagger
 * /user-api/keys/{id}:
 *   delete:
 *     summary: Deletar API key
 *     tags: [User API - API Keys]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: API key deletada
 *       404:
 *         description: API key não encontrada
 */
router.delete('/keys/:id', authenticateApiKey, userApiController.deleteApiKey.bind(userApiController));
/**
 * @swagger
 * /user-api/stats:
 *   get:
 *     summary: Obter estatísticas da API
 *     tags: [User API - API Keys]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas da API
 */
router.get('/stats', authenticateApiKey, userApiController.getApiStats.bind(userApiController));
// ============ EMULATOR MANAGEMENT ============
/**
 * @swagger
 * /user-api/emulator/status:
 *   get:
 *     summary: Obter status do emulador
 *     tags: [User API - Emulator]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Status do emulador
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 server_id:
 *                   type: integer
 *                 server_name:
 *                   type: string
 *                 status:
 *                   type: string
 *                   enum: [online, offline]
 *                 pid:
 *                   type: integer
 *                 uptime:
 *                   type: string
 *                 memory_usage:
 *                   type: number
 *                 cpu_usage:
 *                   type: number
 *       404:
 *         description: Servidor não encontrado
 */
router.get('/emulator/status', logApiRequest, authenticateApiKey, userApiController.getEmulatorStatus.bind(userApiController));
/**
 * @swagger
 * /user-api/emulator/start:
 *   post:
 *     summary: Iniciar emulador
 *     tags: [User API - Emulator]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Emulador iniciado
 *       409:
 *         description: Emulador já está rodando
 */
router.post('/emulator/start', logApiRequest, authenticateApiKey, userApiController.startEmulator.bind(userApiController));
/**
 * @swagger
 * /user-api/emulator/stop:
 *   post:
 *     summary: Parar emulador
 *     tags: [User API - Emulator]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Emulador parado
 */
router.post('/emulator/stop', logApiRequest, authenticateApiKey, userApiController.stopEmulator.bind(userApiController));
/**
 * @swagger
 * /user-api/emulator/restart:
 *   post:
 *     summary: Reiniciar emulador
 *     tags: [User API - Emulator]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Emulador reiniciado
 */
router.post('/emulator/restart', logApiRequest, authenticateApiKey, userApiController.restartEmulator.bind(userApiController));
// ============ BADGES MANAGEMENT ============
/**
 * @swagger
 * /user-api/badges:
 *   get:
 *     summary: Listar badges do usuário
 *     tags: [User API - Badges]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Lista de badges
 */
router.get('/badges', authenticateApiKey, userApiController.listBadges.bind(userApiController));
/**
 * @swagger
 * /user-api/badges:
 *   post:
 *     summary: Upload de badge
 *     tags: [User API - Badges]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *               - code
 *               - name
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Arquivo do badge (PNG/GIF)
 *               code:
 *                 type: string
 *                 description: Código do badge
 *               name:
 *                 type: string
 *                 description: Nome do badge
 *               description:
 *                 type: string
 *                 description: Descrição do badge
 *     responses:
 *       201:
 *         description: Badge enviado
 *       400:
 *         description: Dados inválidos
 *       409:
 *         description: Badge já existe
 */
router.post('/badges', logApiRequest, authenticateApiKey, UserApiController_1.badgeUpload.single('file'), userApiController.uploadBadge.bind(userApiController));
/**
 * @swagger
 * /user-api/badges/{code}:
 *   delete:
 *     summary: Deletar badge
 *     tags: [User API - Badges]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *         description: Código do badge
 *     responses:
 *       200:
 *         description: Badge deletado
 *       404:
 *         description: Badge não encontrado
 */
router.delete('/badges/:code', logApiRequest, authenticateApiKey, userApiController.deleteBadge.bind(userApiController));
exports.default = router;
//# sourceMappingURL=user-api.js.map