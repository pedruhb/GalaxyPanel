"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const AuditController_1 = require("../controllers/AuditController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Todas as rotas requerem autenticação e carregamento de permissões
router.use(auth_1.authenticateToken);
router.use(auth_1.loadPermissions);
// Listar entradas de auditoria
router.get('/', (0, auth_1.requirePermission)('audit.view'), AuditController_1.auditController.index.bind(AuditController_1.auditController));
// Obter estatísticas de auditoria
router.get('/stats', (0, auth_1.requirePermission)('audit.view'), AuditController_1.auditController.stats.bind(AuditController_1.auditController));
// Gerar relatório de auditoria
router.get('/report', (0, auth_1.requirePermission)('audit.view'), AuditController_1.auditController.report.bind(AuditController_1.auditController));
// Exportar dados de auditoria
router.get('/export', (0, auth_1.requirePermission)('audit.export'), AuditController_1.auditController.export.bind(AuditController_1.auditController));
// Iniciar personificação (login como outro usuário)
router.post('/impersonate/start', (0, auth_1.requirePermission)('audit.impersonate'), AuditController_1.auditController.startImpersonation.bind(AuditController_1.auditController));
// Finalizar personificação
router.post('/impersonate/end', (0, auth_1.requirePermission)('audit.impersonate'), AuditController_1.auditController.endImpersonation.bind(AuditController_1.auditController));
// Listar sessões ativas de personificação
router.get('/impersonate/sessions', (0, auth_1.requirePermission)('audit.impersonate'), AuditController_1.auditController.getImpersonationSessions.bind(AuditController_1.auditController));
// Limpar entradas antigas (admin only)
router.post('/cleanup', (0, auth_1.requirePermission)('audit.admin'), AuditController_1.auditController.cleanup.bind(AuditController_1.auditController));
exports.default = router;
//# sourceMappingURL=audit.js.map