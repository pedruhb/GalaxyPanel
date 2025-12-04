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
const database_1 = __importDefault(require("./database"));
const emulator_1 = __importDefault(require("./emulator"));
const users_1 = __importDefault(require("./users"));
const logs_1 = __importDefault(require("./logs"));
const backups_1 = __importDefault(require("./backups"));
const plugins_1 = __importDefault(require("./plugins"));
const badges_1 = __importDefault(require("./badges"));
const file_manager_1 = __importDefault(require("./file-manager"));
const texts_1 = __importDefault(require("./texts"));
const emulator_config_1 = __importDefault(require("./emulator-config"));
const user_management_1 = __importDefault(require("./user-management"));
const mobis_1 = __importDefault(require("./mobis"));
const resellers_1 = __importDefault(require("./resellers"));
const user_api_1 = __importDefault(require("./user-api"));
const whmcs_1 = __importDefault(require("./whmcs"));
const plans_1 = __importDefault(require("./plans"));
const messages_1 = __importDefault(require("./messages"));
const reinstall_1 = __importDefault(require("./reinstall"));
const router = (0, express_1.Router)();
// Root endpoint - Landing page for browser access
router.get('/', (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Galaxy Panel API</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #333;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .container {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-radius: 20px;
            padding: 3rem;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            text-align: center;
            max-width: 600px;
            width: 90%;
        }

        .logo {
            font-size: 3rem;
            margin-bottom: 1rem;
            background: linear-gradient(45deg, #667eea, #764ba2);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }

        .subtitle {
            font-size: 1.2rem;
            color: #666;
            margin-bottom: 2rem;
        }

        .api-badge {
            display: inline-block;
            background: linear-gradient(45deg, #ff6b6b, #ee5a24);
            color: white;
            padding: 0.5rem 1rem;
            border-radius: 25px;
            font-weight: 600;
            margin-bottom: 2rem;
        }

        .description {
            font-size: 1.1rem;
            line-height: 1.6;
            margin-bottom: 2rem;
            color: #555;
        }

        .endpoints {
            background: #f8f9fa;
            border-radius: 10px;
            padding: 1.5rem;
            margin: 2rem 0;
            text-align: left;
        }

        .endpoints h3 {
            color: #333;
            margin-bottom: 1rem;
            font-size: 1.2rem;
        }

        .endpoint {
            background: white;
            padding: 0.75rem;
            margin: 0.5rem 0;
            border-radius: 5px;
            border-left: 4px solid #667eea;
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
            font-size: 0.9rem;
        }

        .method {
            display: inline-block;
            padding: 0.2rem 0.5rem;
            border-radius: 3px;
            color: white;
            font-weight: bold;
            margin-right: 0.5rem;
        }

        .method.get { background: #28a745; }
        .method.post { background: #007bff; }
        .method.put { background: #ffc107; color: #000; }
        .method.delete { background: #dc3545; }

        .contact {
            margin-top: 2rem;
            padding-top: 2rem;
            border-top: 1px solid #eee;
            color: #666;
        }

        .contact a {
            color: #667eea;
            text-decoration: none;
        }

        .contact a:hover {
            text-decoration: underline;
        }

        @media (max-width: 768px) {
            .container {
                padding: 2rem;
                margin: 1rem;
            }

            .logo {
                font-size: 2.5rem;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="logo">🚀 Galaxy Panel API</div>
        <div class="subtitle">Sistema de Gerenciamento de Servidores Habbo</div>
        <div class="api-badge">API v2.0.0</div>

        <div class="description">
            <p>Esta é a API REST do Galaxy Panel, desenvolvida para gerenciar servidores Habbo de forma eficiente e segura.</p>
            <p>Para usar a API, você precisa de autenticação e deve fazer requisições para os endpoints específicos.</p>
        </div>

        <div class="endpoints">
            <h3>📋 Endpoints Principais</h3>
            <div class="endpoint">
                <span class="method get">GET</span>/health - Verificar status da API
            </div>
            <div class="endpoint">
                <span class="method get">GET</span>/version - Informações da versão
            </div>
            <div class="endpoint">
                <span class="method post">POST</span>/auth/login - Autenticação
            </div>
            <div class="endpoint">
                <span class="method get">GET</span>/admin/stats - Estatísticas (Admin)
            </div>
            <div class="endpoint">
                <span class="method get">GET</span>/servers - Lista de servidores
            </div>
        </div>

        <div class="contact">
            <p>Para documentação completa e suporte:</p>
            <p>📧 <a href="mailto:suporte@galaxyservers.com.br">suporte@galaxyservers.com.br</a></p>
            <p>🌐 <a href="https://galaxyservers.com.br" target="_blank">galaxyservers.com.br</a></p>
        </div>
    </div>
</body>
</html>
  `);
});
// API versioning
router.use('/auth', auth_1.default);
router.use('/admin', admin_1.default);
router.use('/servers', servers_1.default);
router.use('/audit', audit_1.default);
router.use('/cms', cms_1.default);
router.use('/database', database_1.default);
router.use('/emulator', emulator_1.default);
router.use('/users', users_1.default);
router.use('/logs', logs_1.default);
router.use('/backups', backups_1.default);
router.use('/plugins', plugins_1.default);
router.use('/badges', badges_1.default);
router.use('/file-manager', file_manager_1.default);
router.use('/texts', texts_1.default);
router.use('/emulator-config', emulator_config_1.default);
router.use('/user-management', user_management_1.default);
router.use('/mobis', mobis_1.default);
router.use('/resellers', resellers_1.default);
router.use('/user-api', user_api_1.default);
router.use('/whmcs', whmcs_1.default);
router.use('/plans', plans_1.default);
router.use('/messages', messages_1.default);
router.use('/reinstall', reinstall_1.default);
// Version endpoint
router.get('/version', (req, res) => {
    res.json({
        version: '2.0.0',
        name: 'Galaxy Panel API',
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString()
    });
});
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