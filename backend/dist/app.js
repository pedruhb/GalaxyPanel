"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const compression_1 = __importDefault(require("compression"));
const config_1 = require("./config");
const database_1 = __importDefault(require("./config/database"));
const routes_1 = __importDefault(require("./routes"));
const logger_1 = require("./utils/logger");
// Middlewares de segurança e performance
const rateLimiter_1 = require("./middleware/rateLimiter");
const requestLogger_1 = require("./middleware/requestLogger");
// Serviços de monitoramento
const MonitoringService_1 = require("./services/MonitoringService");
class App {
    constructor() {
        this.cachedMetrics = null;
        this.lastMetricsTime = 0;
        this.app = (0, express_1.default)();
        // Configurar trust proxy para funcionar com proxy reverso (Nginx)
        // Valor padrão: 1 (confia no primeiro proxy)
        // Pode ser configurado via TRUST_PROXY_LEVEL (0 = desabilitado, 1+ = nível de confiança)
        const trustProxyLevel = parseInt(process.env.TRUST_PROXY_LEVEL || '1', 10);
        if (trustProxyLevel > 0) {
            this.app.set('trust proxy', trustProxyLevel);
        }
        this.monitoringService = new MonitoringService_1.MonitoringService();
        this.initializeMiddlewares();
        this.initializeRoutes();
        this.initializeErrorHandling();
        this.initializeMonitoring();
    }
    initializeMiddlewares() {
        // Segurança básica
        this.app.use((0, helmet_1.default)({
            contentSecurityPolicy: {
                directives: {
                    defaultSrc: ["'self'"],
                    styleSrc: ["'self'", "'unsafe-inline'"],
                    scriptSrc: ["'self'", "'unsafe-inline'"],
                    imgSrc: ["'self'", "data:", "https:"],
                    fontSrc: ["'self'"],
                    connectSrc: ["'self'"]
                }
            },
            crossOriginEmbedderPolicy: false
        }));
        // CORS específico para galaxyservers.com.br e subdomínios
        this.app.use((req, res, next) => {
            const origin = req.headers.origin;
            // Permite qualquer origem de galaxyservers.com.br
            if (origin && origin.includes('galaxyservers.com.br')) {
                res.header('Access-Control-Allow-Origin', origin);
            }
            else {
                res.header('Access-Control-Allow-Origin', '*');
            }
            res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
            res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Requested-With');
            res.header('Access-Control-Allow-Credentials', 'true');
            // Handle preflight OPTIONS requests
            if (req.method === 'OPTIONS') {
                res.sendStatus(200);
                return;
            }
            next();
        });
        logger_1.Logger.info(`🌐 CORS configurado para galaxyservers.com.br e subdomínios`);
        // Compressão
        this.app.use((0, compression_1.default)({
            level: 6,
            threshold: 1024,
            filter: (req, res) => {
                if (req.headers['x-no-compression']) {
                    return false;
                }
                return compression_1.default.filter(req, res);
            }
        }));
        // Body parsing
        this.app.use(express_1.default.json({
            limit: '10mb',
            strict: true,
            verify: (req, res, buf) => {
                // Verificar tamanho do body
                if (buf.length > 10 * 1024 * 1024) { // 10MB
                    throw new Error('Request entity too large');
                }
            }
        }));
        this.app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
        // Rate limiting geral
        this.app.use('/', rateLimiter_1.generalRateLimit);
        // Rate limiting específico para autenticação
        this.app.use('/auth/login', rateLimiter_1.authRateLimit);
        this.app.use('/resellers/login', rateLimiter_1.authRateLimit);
        // REMOVIDO: this.app.use('/admin/login', authRateLimit) - causando conflito
        // Rate limiting para criação de recursos
        this.app.use('/admin/servers', rateLimiter_1.createRateLimit);
        this.app.use('/resellers/accounts', rateLimiter_1.createRateLimit);
        // Rate limiting para operações pesadas
        this.app.use('/admin/backups', rateLimiter_1.heavyOperationRateLimit);
        this.app.use('/mobis/import', rateLimiter_1.heavyOperationRateLimit);
        this.app.use('/filters/import', rateLimiter_1.heavyOperationRateLimit);
        // Rate limiting para revendedores
        this.app.use('/resellers', rateLimiter_1.resellerRateLimit);
        // Middlewares de segurança e logging
        this.app.use(requestLogger_1.securityHeaders);
        this.app.use(requestLogger_1.attackDetection);
        this.app.use(requestLogger_1.inputSanitizer);
        this.app.use(requestLogger_1.requestLogger);
        this.app.use((0, requestLogger_1.requestTimeout)(30000)); // 30 segundos timeout
    }
    initializeRoutes() {
        // Health check (sem autenticação)
        this.app.get('/health', async (req, res) => {
            try {
                const healthCheck = await this.monitoringService.healthCheck();
                res.status(healthCheck.status === 'healthy' ? 200 : 503).json({
                    status: healthCheck.status,
                    timestamp: new Date().toISOString(),
                    version: '2.0.0',
                    checks: healthCheck.checks
                });
            }
            catch (error) {
                res.status(503).json({
                    status: 'critical',
                    timestamp: new Date().toISOString(),
                    error: 'Health check failed'
                });
            }
        });
        // Métricas (protegidas) - DISABLED TEMPORARILY
        this.app.get('/metrics', async (req, res) => {
            try {
                // Temporarily disabled to prevent excessive health checks
                res.json({
                    system: {
                        cpu: { usage: 0, cores: 0, model: 'Disabled' },
                        memory: { total: 0, used: 0, free: 0, usage_percent: 0 },
                        disk: { total: 0, used: 0, free: 0, usage_percent: 0 },
                        network: { interfaces: [], connections: 0 },
                        process: { pid: process.pid, uptime: 0, memory_usage: 0 }
                    },
                    application: {
                        requests: { total: 0, errors: 0, avg_response_time: 0 },
                        database: { connections: { active: 0, idle: 0, total: 0 } },
                        cache: { hits: 0, misses: 0, hit_rate: 0, keys_count: 0 },
                        users: { active_sessions: 0, total_users: 0, online_users: 0 }
                    },
                    timestamp: new Date().toISOString(),
                    status: 'disabled'
                });
            }
            catch (error) {
                res.status(500).json({
                    error: 'Metrics temporarily disabled',
                    timestamp: new Date().toISOString()
                });
            }
        });
        // API routes
        this.app.use('/', routes_1.default);
        // 404 handler
        this.app.use('*', (req, res) => {
            res.status(404).json({
                success: false,
                message: 'Endpoint não encontrado',
                path: req.originalUrl,
                method: req.method,
                timestamp: new Date().toISOString()
            });
        });
    }
    initializeErrorHandling() {
        // Error logging middleware
        this.app.use(requestLogger_1.errorLogger);
        // Global error handler
        this.app.use((error, req, res, next) => {
            const statusCode = error.statusCode || error.status || 500;
            const isOperational = error.isOperational !== undefined ? error.isOperational : statusCode < 500;
            // Log do erro
            logger_1.Logger.error('Unhandled error:', {
                error: error.message,
                stack: error.stack,
                url: req.url,
                method: req.method,
                ip: req.ip,
                userAgent: req.get('User-Agent'),
                body: req.method !== 'GET' ? req.body : undefined,
                statusCode,
                isOperational
            });
            // Resposta de erro
            res.status(statusCode).json({
                success: false,
                message: isOperational ? error.message : 'Erro interno do servidor',
                ...(config_1.config.NODE_ENV === 'development' && {
                    stack: error.stack,
                    details: error
                }),
                timestamp: new Date().toISOString(),
                requestId: req.headers['x-request-id'] || 'unknown'
            });
        });
    }
    initializeMonitoring() {
        // Salvar métricas periodicamente
        if (config_1.config.monitoring?.enabled) {
            const interval = (config_1.config.monitoring.metricsInterval || 60) * 1000; // minutos para ms
            setInterval(async () => {
                try {
                    await this.monitoringService.saveMetrics();
                }
                catch (error) {
                    logger_1.Logger.error('Erro ao salvar métricas:', error);
                }
            }, interval);
            logger_1.Logger.info(`Monitoramento habilitado - Intervalo: ${interval / 1000}s`);
        }
        // Backup automático removido - usar sistema de backup do HestiaCP
        // O HestiaCP já possui seu próprio sistema de backup automático configurável
        logger_1.Logger.info('Sistema de backup usando API do HestiaCP');
    }
    async listen(port) {
        try {
            // Conectar ao banco
            await database_1.default.getInstance().connect(config_1.databaseConfig);
            // Iniciar servidor
            this.app.listen(port, () => {
                logger_1.Logger.info(`🚀 GalaxyPanel v2.0 rodando na porta ${port}`);
                logger_1.Logger.info(`📊 Health check: http://localhost:${port}/health`);
                logger_1.Logger.info(`📈 Métricas: http://localhost:${port}/metrics`);
                logger_1.Logger.info(`🌍 Ambiente: ${config_1.config.NODE_ENV || 'development'}`);
            });
        }
        catch (error) {
            logger_1.Logger.error('Erro ao iniciar servidor:', error);
            process.exit(1);
        }
    }
    getApp() {
        return this.app;
    }
}
exports.default = App;
//# sourceMappingURL=app.js.map