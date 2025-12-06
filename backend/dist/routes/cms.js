"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const CMSController_1 = require("../controllers/CMSController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const cmsController = new CMSController_1.CMSController();
// Todas as rotas CMS requerem autenticação
router.use(auth_1.authenticateToken);
router.use(auth_1.loadPermissions);
// Lista todas as CMS
router.get('/', cmsController.index.bind(cmsController));
// Busca CMS por tipo e plano
router.get('/search', cmsController.findByTypeAndPlan.bind(cmsController));
// Busca CMS por ID
router.get('/:id', cmsController.show.bind(cmsController));
// Download de arquivo CMS
router.get('/:id/download', cmsController.download.bind(cmsController));
// Cria nova CMS
router.post('/', cmsController.uploadFile(), cmsController.store.bind(cmsController));
// Atualiza CMS
router.put('/:id', cmsController.uploadFile(), cmsController.update.bind(cmsController));
// Remove CMS
router.delete('/:id', cmsController.destroy.bind(cmsController));
// Define CMS como padrão
router.patch('/:id/default', cmsController.setDefault.bind(cmsController));
exports.default = router;
//# sourceMappingURL=cms.js.map