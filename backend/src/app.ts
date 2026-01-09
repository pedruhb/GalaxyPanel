import express from 'express'
import cors, { CorsOptions } from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import path from 'path'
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

    // Configurar trust proxy para funcionar com proxy reverso (Nginx)
    // Valor padrão: 1 (confia no primeiro proxy)
    // Pode ser configurado via TRUST_PROXY_LEVEL (0 = desabilitado, 1+ = nível de confiança)
    const trustProxyLevel = parseInt(process.env.TRUST_PROXY_LEVEL || '1', 10)
    if (trustProxyLevel > 0) {
      this.app.set('trust proxy', trustProxyLevel)
    }

    this.monitoringService = new MonitoringService()

    this.initializeMiddlewares()
    this.initializeRoutes()
    this.initializeErrorHandling()
    this.initializeMonitoring()
  }

  private initializeMiddlewares(): void {
    // Servir arquivos estáticos de uploads ANTES do Helmet para evitar bloqueios
    const uploadsPath = path.join(process.cwd(), 'uploads')
    this.app.use('/uploads', (req, res, next) => {
      // Adicionar headers CORS para arquivos estáticos
      const origin = req.headers.origin
      if (origin && origin.includes('galaxyservers.com.br')) {
        res.header('Access-Control-Allow-Origin', origin)
      } else {
        res.header('Access-Control-Allow-Origin', '*')
      }
      res.header('Access-Control-Allow-Methods', 'GET, OPTIONS')
      res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept')
      res.header('Cross-Origin-Resource-Policy', 'cross-origin')

      if (req.method === 'OPTIONS') {
        return res.sendStatus(200)
      }
      next()
    }, express.static(uploadsPath, {
      maxAge: '1d', // Cache por 1 dia
      etag: true,
      lastModified: true,
      setHeaders: (res, filePath) => {
        // Headers adicionais para imagens
        if (filePath.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)) {
          const ext = filePath.split('.').pop()?.toLowerCase()
          const mimeTypes: { [key: string]: string } = {
            'jpg': 'image/jpeg',
            'jpeg': 'image/jpeg',
            'png': 'image/png',
            'gif': 'image/gif',
            'webp': 'image/webp',
            'svg': 'image/svg+xml'
          }
          res.setHeader('Content-Type', mimeTypes[ext || ''] || 'image/png')
          res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
        }
      }
    }))
    Logger.info(`📁 Servindo arquivos estáticos de: ${uploadsPath}`)

    // Servir arquivos estáticos do frontend (APÓS uploads para evitar conflitos)
    const frontendPath = path.join(process.cwd(), 'frontend', 'dist')
    this.app.use(express.static(frontendPath, {
      maxAge: '1h', // Cache por 1 hora para arquivos do frontend
      etag: true,
      lastModified: true,
      setHeaders: (res, filePath) => {
        // Headers específicos para arquivos JavaScript
        if (filePath.endsWith('.js')) {
          res.setHeader('Content-Type', 'application/javascript')
          res.setHeader('Cache-Control', 'public, max-age=3600') // 1 hora
        } else if (filePath.endsWith('.css')) {
          res.setHeader('Content-Type', 'text/css')
          res.setHeader('Cache-Control', 'public, max-age=3600') // 1 hora
        } else if (filePath.match(/\.(png|jpg|jpeg|gif|webp|svg|ico)$/i)) {
          res.setHeader('Cache-Control', 'public, max-age=86400') // 1 dia para imagens
        }
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
      }
    }))
    Logger.info(`🎨 Servindo arquivos do frontend de: ${frontendPath}`)

    // CORS configurado ANTES do helmet para evitar bloqueios
    const corsOptions: CorsOptions = {
      origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
        // Permite qualquer origem de galaxyservers.com.br
        if (!origin || origin.includes('galaxyservers.com.br')) {
          callback(null, true)
        } else {
          // Em desenvolvimento, permite todas as origens
          if (process.env.NODE_ENV === 'development') {
            callback(null, true)
          } else {
            callback(null, true) // Permite todas para produção também (pode ajustar se necessário)
          }
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
      allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization', 'X-Requested-With'],
      exposedHeaders: ['Content-Range', 'X-Content-Range'],
      optionsSuccessStatus: 200, // Alguns navegadores antigos (IE11) podem precisar disso
      preflightContinue: false,
      maxAge: 86400 // 24 horas
    }
    this.app.use(cors(corsOptions))
    Logger.info(`🌐 CORS configurado com pacote cors`)

    // Segurança básica
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "https:", "http:", "blob:"],
          fontSrc: ["'self'"],
          connectSrc: ["'self'", "https://api.galaxyservers.com.br", "https://panel.galaxyservers.com.br"]
        }
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
      crossOriginOpenerPolicy: false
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

    // Body parsing - limites aumentados para suportar uploads grandes de CMS (até 500MB)
    this.app.use(express.json({
      limit: '500mb', // Aumentado para suportar uploads grandes de CMS
      strict: true,
      verify: (req, res, buf) => {
        // Verificar tamanho do body - aumentado para 500MB
        if (buf.length > 500 * 1024 * 1024) { // 500MB
          throw new Error('Request entity too large')
        }
      }
    }))
    this.app.use(express.urlencoded({ extended: true, limit: '500mb' })) // Aumentado para suportar uploads grandes

    // Rate limiting geral
    this.app.use('/', generalRateLimit)

    // Rate limiting específico para autenticação
    this.app.use('/auth/login', authRateLimit)
    this.app.use('/resellers/login', authRateLimit)
    this.app.use('/admin/login', authRateLimit)

    // Rate limiting para criação de recursos
    this.app.use('/admin/servers', createRateLimit)
    this.app.use('/resellers/accounts', createRateLimit)

    // Rate limiting para operações pesadas
    this.app.use('/admin/backups', heavyOperationRateLimit)
    this.app.use('/mobis/import', heavyOperationRateLimit)
    this.app.use('/filters/import', heavyOperationRateLimit)

    // Rate limiting para revendedores
    this.app.use('/resellers', resellerRateLimit)

    // Middlewares de segurança e logging
    this.app.use(securityHeaders)
    this.app.use(attackDetection)
    this.app.use(inputSanitizer)
    this.app.use(requestLogger)
    // Timeout aumentado para operações pesadas como criação de servidor (5 minutos)
    this.app.use(requestTimeout(300000)) // 5 minutos timeout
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
        })
      } catch (error) {
        res.status(500).json({
          error: 'Metrics temporarily disabled',
          timestamp: new Date().toISOString()
        })
      }
    })


    // API routes
    this.app.use('/', routes)

    // Catch-all handler para servir o frontend (deve ser o último)
    this.app.get('*', (req, res) => {
      // Se não for uma rota da API, servir o index.html do frontend
      const indexPath = path.join(process.cwd(), 'frontend', 'dist', 'index.html')

      // Verificar se o arquivo existe
      if (require('fs').existsSync(indexPath)) {
        res.sendFile(indexPath)
      } else {
        // Se o frontend não foi buildado, retornar 404
        res.status(404).json({
          success: false,
          message: 'Frontend não encontrado. Execute: npm run build:frontend',
          path: req.originalUrl,
          method: req.method,
          timestamp: new Date().toISOString()
        })
      }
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
