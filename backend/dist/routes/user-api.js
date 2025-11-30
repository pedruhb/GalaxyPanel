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
 * /user-api/api-key:
 *   get:
 *     summary: Obter API key principal do usuário
 *     tags: [User API - API Keys]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: API key principal
 *       401:
 *         description: API key inválida
 */
router.get('/api-key', authenticateApiKey, userApiController.getApiKey.bind(userApiController));
/**
 * @swagger
 * /user-api/api-key/regenerate:
 *   post:
 *     summary: Regenerar API key principal
 *     tags: [User API - API Keys]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: API key regenerada
 *       401:
 *         description: API key inválida
 */
router.post('/api-key/regenerate', authenticateApiKey, userApiController.regenerateApiKey.bind(userApiController));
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
 * /user-api/change-password:
 *   post:
 *     summary: Alterar senha do usuário
 *     tags: [User API - Password]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 description: Senha atual do usuário
 *               newPassword:
 *                 type: string
 *                 description: Nova senha do usuário
 *     responses:
 *       200:
 *         description: Senha alterada com sucesso
 *       400:
 *         description: Dados inválidos ou senha atual incorreta
 *       401:
 *         description: API key inválida
 */
router.post('/change-password', authenticateApiKey, userApiController.changePassword.bind(userApiController));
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
// ============ BACKUPS MANAGEMENT ============
/**
 * @swagger
 * /user-api/backups:
 *   get:
 *     summary: Listar backups do servidor do usuário
 *     tags: [User API - Backups]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 50
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *     responses:
 *       200:
 *         description: Lista de backups
 */
router.get('/backups', logApiRequest, authenticateApiKey, userApiController.listBackups.bind(userApiController));
/**
 * @swagger
 * /user-api/backups:
 *   post:
 *     summary: Criar backup do servidor do usuário
 *     tags: [User API - Backups]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               description:
 *                 type: string
 *                 description: Descrição opcional do backup
 *     responses:
 *       201:
 *         description: Backup iniciado
 *       404:
 *         description: Servidor não encontrado
 */
router.post('/backups', logApiRequest, authenticateApiKey, userApiController.createBackup.bind(userApiController));
/**
 * @swagger
 * /user-api/backups/{id}/status:
 *   get:
 *     summary: Verificar status de backup
 *     tags: [User API - Backups]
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
 *         description: Status do backup
 *       404:
 *         description: Backup não encontrado
 */
router.get('/backups/:id/status', logApiRequest, authenticateApiKey, userApiController.checkBackupStatus.bind(userApiController));
/**
 * @swagger
 * /user-api/backups/restore:
 *   post:
 *     summary: Restaurar backup do servidor do usuário
 *     tags: [User API - Backups]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - backup_id
 *             properties:
 *               backup_id:
 *                 type: integer
 *                 description: ID do backup a ser restaurado
 *               description:
 *                 type: string
 *                 description: Descrição opcional da restauração
 *     responses:
 *       200:
 *         description: Restauração iniciada
 *       400:
 *         description: Dados inválidos
 *       404:
 *         description: Backup não encontrado
 */
router.post('/backups/restore', logApiRequest, authenticateApiKey, userApiController.restoreBackup.bind(userApiController));
// ============ HOTEL LOGS MANAGEMENT ============
/**
 * @swagger
 * /user-api/logs:
 *   get:
 *     summary: Listar todos os logs do servidor do usuário
 *     tags: [User API - Hotel Logs]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [chat, command, login, purchase, staff]
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [chat, console, login, purchase, staff]
 *       - in: query
 *         name: user_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: username
 *         schema:
 *           type: string
 *       - in: query
 *         name: date_from
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: date_to
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *           maximum: 100
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *     responses:
 *       200:
 *         description: Lista de logs
 */
router.get('/logs', logApiRequest, authenticateApiKey, userApiController.listAllLogs.bind(userApiController));
/**
 * @swagger
 * /user-api/logs/chat:
 *   get:
 *     summary: Listar logs de chat do servidor do usuário
 *     tags: [User API - Hotel Logs]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Logs de chat
 */
router.get('/logs/chat', logApiRequest, authenticateApiKey, userApiController.listChatLogs.bind(userApiController));
/**
 * @swagger
 * /user-api/logs/console:
 *   get:
 *     summary: Listar logs do console do servidor do usuário
 *     tags: [User API - Hotel Logs]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Logs do console
 */
router.get('/logs/console', logApiRequest, authenticateApiKey, userApiController.listConsoleLogs.bind(userApiController));
/**
 * @swagger
 * /user-api/logs/login:
 *   get:
 *     summary: Listar logs de login do servidor do usuário
 *     tags: [User API - Hotel Logs]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Logs de login
 */
router.get('/logs/login', logApiRequest, authenticateApiKey, userApiController.listLoginLogs.bind(userApiController));
/**
 * @swagger
 * /user-api/logs/purchase:
 *   get:
 *     summary: Listar logs de compras do servidor do usuário
 *     tags: [User API - Hotel Logs]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Logs de compras
 */
router.get('/logs/purchase', logApiRequest, authenticateApiKey, userApiController.listPurchaseLogs.bind(userApiController));
/**
 * @swagger
 * /user-api/logs/staff:
 *   get:
 *     summary: Listar logs de staff do servidor do usuário
 *     tags: [User API - Hotel Logs]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Logs de staff
 */
router.get('/logs/staff', logApiRequest, authenticateApiKey, userApiController.listStaffLogs.bind(userApiController));
/**
 * @swagger
 * /user-api/logs/stats:
 *   get:
 *     summary: Obter estatísticas dos logs do servidor do usuário
 *     tags: [User API - Hotel Logs]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas dos logs
 */
router.get('/logs/stats', logApiRequest, authenticateApiKey, userApiController.getHotelLogStats.bind(userApiController));
// ============ HOTEL DASHBOARD ============
/**
 * @swagger
 * /user-api/dashboard:
 *   get:
 *     summary: Obter dados completos do dashboard do hotel
 *     tags: [User API - Dashboard]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Dados completos do dashboard
 */
router.get('/dashboard', logApiRequest, authenticateApiKey, userApiController.getDashboardData.bind(userApiController));
/**
 * @swagger
 * /user-api/dashboard/stats:
 *   get:
 *     summary: Obter estatísticas do hotel
 *     tags: [User API - Dashboard]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas do hotel
 */
router.get('/dashboard/stats', logApiRequest, authenticateApiKey, userApiController.getHotelStats.bind(userApiController));
/**
 * @swagger
 * /user-api/dashboard/activity:
 *   get:
 *     summary: Obter dados de atividade de usuários
 *     tags: [User API - Dashboard]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 30
 *     responses:
 *       200:
 *         description: Dados de atividade
 */
router.get('/dashboard/activity', logApiRequest, authenticateApiKey, userApiController.getUserActivityData.bind(userApiController));
/**
 * @swagger
 * /user-api/dashboard/revenue:
 *   get:
 *     summary: Obter dados de receita
 *     tags: [User API - Dashboard]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 30
 *     responses:
 *       200:
 *         description: Dados de receita
 */
router.get('/dashboard/revenue', logApiRequest, authenticateApiKey, userApiController.getRevenueData.bind(userApiController));
/**
 * @swagger
 * /user-api/dashboard/top-users:
 *   get:
 *     summary: Obter top usuários por créditos
 *     tags: [User API - Dashboard]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Top usuários
 */
router.get('/dashboard/top-users', logApiRequest, authenticateApiKey, userApiController.getTopUsers.bind(userApiController));
/**
 * @swagger
 * /user-api/dashboard/messages:
 *   get:
 *     summary: Obter mensagens recentes do chat
 *     tags: [User API - Dashboard]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Mensagens recentes
 */
router.get('/dashboard/messages', logApiRequest, authenticateApiKey, userApiController.getRecentMessages.bind(userApiController));
// ============ HOTEL USER MANAGEMENT ============
/**
 * @swagger
 * /user-api/users:
 *   get:
 *     summary: Listar usuários do servidor do usuário
 *     tags: [User API - Hotel Users]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: online
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: username
 *         schema:
 *           type: string
 *       - in: query
 *         name: rank
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *     responses:
 *       200:
 *         description: Lista de usuários
 */
router.get('/users', logApiRequest, authenticateApiKey, userApiController.listHotelUsers.bind(userApiController));
/**
 * @swagger
 * /user-api/users/{userId}:
 *   get:
 *     summary: Buscar um usuário específico do hotel
 *     tags: [User API - Hotel Users]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Dados do usuário
 *   put:
 *     summary: Atualizar um usuário do hotel
 *     tags: [User API - Hotel Users]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               mail:
 *                 type: string
 *               motto:
 *                 type: string
 *               rank:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Usuário atualizado
 */
router.get('/users/:userId', logApiRequest, authenticateApiKey, userApiController.getHotelUser.bind(userApiController));
router.put('/users/:userId', logApiRequest, authenticateApiKey, userApiController.updateHotelUser.bind(userApiController));
/**
 * @swagger
 * /user-api/users/permissions:
 *   get:
 *     summary: Listar permissões disponíveis no hotel
 *     tags: [User API - Hotel Users]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Lista de permissões
 */
router.get('/users/permissions', logApiRequest, authenticateApiKey, userApiController.listHotelPermissions.bind(userApiController));
// ============ SERVER INFORMATION ============
/**
 * @swagger
 * /user-api/server-info:
 *   get:
 *     summary: Obter informações do servidor do usuário
 *     tags: [User API - Server Info]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Informações do servidor
 */
router.get('/server-info', logApiRequest, authenticateApiKey, userApiController.getServerInfo.bind(userApiController));
router.get('/database-access', logApiRequest, authenticateApiKey, userApiController.getDatabaseAccess.bind(userApiController));
// ============ SERVERS MANAGEMENT ============
/**
 * @swagger
 * /user-api/servers:
 *   get:
 *     summary: Listar servidores
 *     tags: [User API - Servers]
 *     security:
 *       - ApiKeyAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 100
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ativo, suspenso]
 *       - in: query
 *         name: owner
 *         schema:
 *           type: string
 *           enum: [admin, reseller]
 *     responses:
 *       200:
 *         description: Lista de servidores
 */
router.get('/servers', logApiRequest, authenticateApiKey, userApiController.listServers.bind(userApiController));
/**
 * @swagger
 * /user-api/servers:
 *   post:
 *     summary: Criar novo servidor
 *     tags: [User API - Servers]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - usuario
 *               - senha
 *               - email
 *               - nome
 *               - url
 *               - plano_id
 *             properties:
 *               usuario:
 *                 type: string
 *               senha:
 *                 type: string
 *               email:
 *                 type: string
 *               nome:
 *                 type: string
 *               url:
 *                 type: string
 *               plano_id:
 *                 type: integer
 *               dono_tipo:
 *                 type: string
 *                 enum: [admin, reseller]
 *               reseller_id:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Servidor criado
 */
router.post('/servers', logApiRequest, authenticateApiKey, userApiController.createServer.bind(userApiController));
/**
 * @swagger
 * /user-api/servers/{id}:
 *   get:
 *     summary: Obter detalhes do servidor
 *     tags: [User API - Servers]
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
 *         description: Detalhes do servidor
 */
router.get('/servers/:id', logApiRequest, authenticateApiKey, userApiController.getServer.bind(userApiController));
/**
 * @swagger
 * /user-api/servers/{id}/suspend:
 *   put:
 *     summary: Suspender servidor
 *     tags: [User API - Servers]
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
 *         description: Servidor suspenso
 */
router.put('/servers/:id/suspend', logApiRequest, authenticateApiKey, userApiController.suspendServer.bind(userApiController));
/**
 * @swagger
 * /user-api/servers/{id}/activate:
 *   put:
 *     summary: Ativar servidor
 *     tags: [User API - Servers]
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
 *         description: Servidor ativado
 */
router.put('/servers/:id/activate', logApiRequest, authenticateApiKey, userApiController.activateServer.bind(userApiController));
/**
 * @swagger
 * /user-api/servers/{id}:
 *   delete:
 *     summary: Remover servidor
 *     tags: [User API - Servers]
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
 *         description: Servidor removido
 */
router.delete('/servers/:id', logApiRequest, authenticateApiKey, userApiController.deleteServer.bind(userApiController));
// ============ RESELLERS MANAGEMENT ============
/**
 * @swagger
 * /user-api/resellers:
 *   get:
 *     summary: Listar revendedores
 *     tags: [User API - Resellers]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Lista de revendedores
 */
router.get('/resellers', logApiRequest, authenticateApiKey, userApiController.listResellers.bind(userApiController));
// ============ PLANS MANAGEMENT ============
/**
 * @swagger
 * /user-api/plans:
 *   get:
 *     summary: Listar planos disponíveis
 *     tags: [User API - Plans]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Lista de planos
 */
router.get('/plans', logApiRequest, authenticateApiKey, userApiController.listPlans.bind(userApiController));
// ============ MESSAGES MANAGEMENT ============
/**
 * @swagger
 * /user-api/messages:
 *   post:
 *     summary: Enviar mensagem
 *     tags: [User API - Messages]
 *     security:
 *       - ApiKeyAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - content
 *               - type
 *               - target
 *             properties:
 *               title:
 *                 type: string
 *               content:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [info, warning, success, danger]
 *               target:
 *                 type: string
 *                 enum: [servers, resellers, all]
 *     responses:
 *       201:
 *         description: Mensagem enviada
 */
router.post('/messages', logApiRequest, authenticateApiKey, userApiController.sendMessage.bind(userApiController));
// ============ STATISTICS ============
/**
 * @swagger
 * /user-api/stats:
 *   get:
 *     summary: Obter estatísticas do sistema
 *     tags: [User API - Statistics]
 *     security:
 *       - ApiKeyAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas do sistema
 */
router.get('/stats', logApiRequest, authenticateApiKey, userApiController.getStats.bind(userApiController));
exports.default = router;
//# sourceMappingURL=user-api.js.map