import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import { config, databaseConfig } from './config'
import Database from './config/database'
import routes from './routes'
import { Logger } from './utils/logger'

// Middlewares de segurança e performance
import {
  generalRateLimit,
  authRateLimit,
  createRateLimit,
  heavyOperationRateLimit,
  resellerRateLimit
} from './middleware/rateLimiter'
import {
  requestLogger,
  inputSanitizer,
  securityHeaders,
  compressionCheck,
  attackDetection,
  requestTimeout,
  errorLogger
} from './middleware/requestLogger'

// Serviços de monitoramento
import { MonitoringService } from './services/MonitoringService'

class App {
  public app: express.Application
  private monitoringService: MonitoringService
  private cachedMetrics: any = null
  private lastMetricsTime: number = 0

  constructor() {
    this.app = express()
    this.monitoringService = new MonitoringService()

    this.initializeMiddlewares()
    this.initializeRoutes()
    this.initializeErrorHandling()
    this.initializeMonitoring()
  }

  private initializeMiddlewares(): void {
    // Segurança básica
    this.app.use(helmet({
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
    }))

    // CORS
    this.app.use(cors({
      origin: config.corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    }))

    // Compressão
    this.app.use(compression({
      level: 6,
      threshold: 1024,
      filter: (req, res) => {
        if (req.headers['x-no-compression']) {
          return false
        }
        return compression.filter(req, res)
      }
    }))

    // Body parsing
    this.app.use(express.json({
      limit: '10mb',
      strict: true,
      verify: (req, res, buf) => {
        // Verificar tamanho do body
        if (buf.length > 10 * 1024 * 1024) { // 10MB
          throw new Error('Request entity too large')
        }
      }
    }))
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }))

    // Rate limiting geral
    this.app.use('/api', generalRateLimit)

    // Rate limiting específico para autenticação
    this.app.use('/api/auth/login', authRateLimit)
    this.app.use('/api/resellers/login', authRateLimit)

    // Rate limiting para criação de recursos
    this.app.use('/api/admin/servers', createRateLimit)
    this.app.use('/api/resellers/accounts', createRateLimit)

    // Rate limiting para operações pesadas
    this.app.use('/api/admin/backups', heavyOperationRateLimit)
    this.app.use('/api/mobis/import', heavyOperationRateLimit)
    this.app.use('/api/filters/import', heavyOperationRateLimit)

    // Rate limiting para revendedores
    this.app.use('/api/resellers', resellerRateLimit)

    // Middlewares de segurança e logging
    this.app.use(securityHeaders)
    this.app.use(attackDetection)
    this.app.use(inputSanitizer)
    this.app.use(requestLogger)
    this.app.use(requestTimeout(30000)) // 30 segundos timeout
  }

  private initializeRoutes(): void {
    // Health check (sem autenticação)
    this.app.get('/health', async (req, res) => {
      try {
        const healthCheck = await this.monitoringService.healthCheck()
        res.status(healthCheck.status === 'healthy' ? 200 : 503).json({
          status: healthCheck.status,
          timestamp: new Date().toISOString(),
          version: '2.0.0',
          checks: healthCheck.checks
        })
      } catch (error) {
        res.status(503).json({
          status: 'critical',
          timestamp: new Date().toISOString(),
          error: 'Health check failed'
        })
      }
    })

    // Métricas (protegidas)
    this.app.get('/metrics', async (req, res) => {
      try {
        // Cache metrics for 30 seconds to avoid excessive health checks
        const now = Date.now()
        if (!this.lastMetricsTime || (now - this.lastMetricsTime) > 30000) {
          this.cachedMetrics = {
            system: await this.monitoringService.getSystemMetrics(),
            application: await this.monitoringService.getApplicationMetrics(),
            timestamp: new Date().toISOString()
          }
          this.lastMetricsTime = now
          Logger.debug('Metrics refreshed and cached')
        } else {
          Logger.debug('Returning cached metrics')
        }

        res.json(this.cachedMetrics)
      } catch (error) {
        res.status(500).json({
          error: 'Failed to retrieve metrics',
          timestamp: new Date().toISOString()
        })
      }
    })

    // API routes
    this.app.use('/api', routes)

    // 404 handler
    this.app.use('*', (req, res) => {
      res.status(404).json({
        success: false,
        message: 'Endpoint não encontrado',
        path: req.originalUrl,
        method: req.method,
        timestamp: new Date().toISOString()
      })
    })
  }

  private initializeErrorHandling(): void {
    // Error logging middleware
    this.app.use(errorLogger)

    // Global error handler
    this.app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
      const statusCode = error.statusCode || error.status || 500
      const isOperational = error.isOperational !== undefined ? error.isOperational : statusCode < 500

      // Log do erro
      Logger.error('Unhandled error:', {
        error: error.message,
        stack: error.stack,
        url: req.url,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        body: req.method !== 'GET' ? req.body : undefined,
        statusCode,
        isOperational
      })

      // Resposta de erro
      res.status(statusCode).json({
        success: false,
        message: isOperational ? error.message : 'Erro interno do servidor',
        ...(config.NODE_ENV === 'development' && {
          stack: error.stack,
          details: error
        }),
        timestamp: new Date().toISOString(),
        requestId: req.headers['x-request-id'] || 'unknown'
      })
    })
  }

  private initializeMonitoring(): void {
    // Salvar métricas periodicamente
    if (config.monitoring?.enabled) {
      const interval = (config.monitoring.metricsInterval || 60) * 1000 // minutos para ms

      setInterval(async () => {
        try {
          await this.monitoringService.saveMetrics()
        } catch (error) {
          Logger.error('Erro ao salvar métricas:', error)
        }
      }, interval)

      Logger.info(`Monitoramento habilitado - Intervalo: ${interval / 1000}s`)
    }

    // Backup automático removido - usar sistema de backup do HestiaCP
    // O HestiaCP já possui seu próprio sistema de backup automático configurável
    Logger.info('Sistema de backup usando API do HestiaCP')
  }

  public async listen(port: number): Promise<void> {
    try {
      // Conectar ao banco
      await Database.getInstance().connect(databaseConfig)

      // Iniciar servidor
      this.app.listen(port, () => {
        Logger.info(`🚀 GalaxyPanel v2.0 rodando na porta ${port}`)
        Logger.info(`📊 Health check: http://localhost:${port}/health`)
        Logger.info(`📈 Métricas: http://localhost:${port}/metrics`)
        Logger.info(`🌍 Ambiente: ${config.NODE_ENV || 'development'}`)
        Logger.info(`🔒 CORS Origins: ${config.corsOrigins.join(', ')}`)
      })
    } catch (error) {
      Logger.error('Erro ao iniciar servidor:', error)
      process.exit(1)
    }
  }

  public getApp(): express.Application {
    return this.app
  }
}

export default App
