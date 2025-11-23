"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = __importDefault(require("./auth"));
const admin_1 = __importDefault(require("./admin"));
const servers_1 = __importDefault(require("./servers"));
const audit_1 = __importDefault(require("./audit"));
const cms_1 = __importDefault(require("./cms"));
const emulator_1 = __importDefault(require("./emulator"));
const users_1 = __importDefault(require("./users"));
const permissions_1 = __importDefault(require("./permissions"));
const logs_1 = __importDefault(require("./logs"));
const backups_1 = __importDefault(require("./backups"));
const plugins_1 = __importDefault(require("./plugins"));
const catalog_1 = __importDefault(require("./catalog"));
const badges_1 = __importDefault(require("./badges"));
const file_manager_1 = __importDefault(require("./file-manager"));
const texts_1 = __importDefault(require("./texts"));
const emulator_config_1 = __importDefault(require("./emulator-config"));
const filters_1 = __importDefault(require("./filters"));
const moderation_1 = __importDefault(require("./moderation"));
const user_management_1 = __importDefault(require("./user-management"));
const mobis_1 = __importDefault(require("./mobis"));
const resellers_1 = __importDefault(require("./resellers"));
const user_api_1 = __importDefault(require("./user-api"));
const router = (0, express_1.Router)();
// API versioning
router.use('/auth', auth_1.default);
router.use('/admin', admin_1.default);
router.use('/servers', servers_1.default);
router.use('/audit', audit_1.default);
router.use('/cms', cms_1.default);
router.use('/emulator', emulator_1.default);
router.use('/users', users_1.default);
router.use('/permissions', permissions_1.default);
router.use('/logs', logs_1.default);
router.use('/backups', backups_1.default);
router.use('/plugins', plugins_1.default);
router.use('/catalog', catalog_1.default);
router.use('/badges', badges_1.default);
router.use('/file-manager', file_manager_1.default);
router.use('/texts', texts_1.default);
router.use('/emulator-config', emulator_config_1.default);
router.use('/filters', filters_1.default);
router.use('/moderation', moderation_1.default);
router.use('/user-management', user_management_1.default);
router.use('/mobis', mobis_1.default);
router.use('/resellers', resellers_1.default);
router.use('/user-api', user_api_1.default);
// Health check
router.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        version: '2.0.0'
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map