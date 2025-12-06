"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const PlanController_1 = require("../controllers/PlanController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const planController = new PlanController_1.PlanController();
// Todas as rotas requerem autenticação de admin
router.use(auth_1.authenticateToken);
router.use(auth_1.loadPermissions);
router.use((0, auth_1.requirePermission)('admin.plans.manage'));
// Rota para listar packages do HestiaCP (deve vir antes de /:id)
router.get('/hestia-packages', (0, auth_1.requirePermission)('admin.plans.manage'), async (req, res) => {
    try {
        const { HestiaCPService } = await Promise.resolve().then(() => __importStar(require('../services/HestiaCPService')));
        const hestiaService = new HestiaCPService();
        const rawPackages = await hestiaService.listPackages();
        // Filtrar apenas packages com SHELL = "bash" e extrair informações relevantes
        const filteredPackages = [];
        if (rawPackages && typeof rawPackages === 'object') {
            for (const [packageName, packageData] of Object.entries(rawPackages)) {
                if (packageData && typeof packageData === 'object' && packageData.SHELL === 'bash') {
                    filteredPackages.push({
                        name: packageName,
                        diskQuota: parseInt(packageData.DISK_QUOTA) || 0,
                        shell: packageData.SHELL
                    });
                }
            }
        }
        res.json({
            success: true,
            data: filteredPackages
        });
    }
    catch (error) {
        console.error('Erro ao listar packages Hestia:', error);
        // Fallback para packages padrão quando HestiaCP não estiver disponível
        res.json({
            success: true,
            data: [
                { name: 'habbo_1', diskQuota: 2048, shell: 'bash' },
                { name: 'habbo_2', diskQuota: 4096, shell: 'bash' },
                { name: 'habbo_3', diskQuota: 6144, shell: 'bash' },
                { name: 'habbo_4', diskQuota: 10240, shell: 'bash' },
                { name: 'habbo_5', diskQuota: 20480, shell: 'bash' }
            ]
        });
    }
});
// Rotas para planos de servidor
router.get('/', planController.index.bind(planController));
router.post('/', planController.create.bind(planController));
router.get('/:id', planController.show.bind(planController));
router.put('/:id', planController.update.bind(planController));
router.delete('/:id', planController.delete.bind(planController));
exports.default = router;
//# sourceMappingURL=plans.js.map