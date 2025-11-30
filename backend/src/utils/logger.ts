import winston from 'winston'
import DailyRotateFile from 'winston-daily-rotate-file'
import path from 'path'
import os from 'os'

// Definir níveis de log expandidos
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
  trace: 5,
  performance: 6,
}

// Definir cores para os níveis
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'cyan',
  trace: 'gray',
  performance: 'blue',
}

// Adicionar cores ao winston
winston.addColors(colors)

// Criar diretório de logs se não existir
const logsDir = path.join(process.cwd(), 'logs')
require('fs').mkdirSync(logsDir, { recursive: true })

// Formato estruturado para arquivos (JSON)
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf((info) => {
    const logEntry = {
      timestamp: info.timestamp,
      level: info.level,
      message: info.message,
      service: info.service || 'unknown',
      method: info.method || 'unknown',
      userId: info.userId,
      requestId: info.requestId,
      sessionId: info.sessionId,
      ip: info.ip,
      userAgent: info.userAgent,
      duration: info.duration,
      statusCode: info.statusCode,
      error: info.error ? {
        name: (info.error as any).name,
        message: (info.error as any).message,
        stack: (info.error as any).stack,
        code: (info.error as any).code,
      } : undefined,
      metadata: info.metadata || {},
      process: {
        pid: process.pid,
        memory: process.memoryUsage(),
        uptime: process.uptime(),
      },
      system: {
        platform: os.platform(),
        arch: os.arch(),
        version: os.version(),
        cpus: os.cpus().length,
        totalMemory: os.totalmem(),
        freeMemory: os.freemem(),
        loadAverage: os.loadavg(),
      },
    }
    return JSON.stringify(logEntry, null, 0)
  })
)

// Formato legível para console
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
  winston.format.colorize({ all: true }),
  winston.format.errors({ stack: true }),
  winston.format.printf((info) => {
    let output = `${info.timestamp} ${info.level}: ${info.message}`

    if (info.service) output += ` [${info.service}]`
    if (info.method) output += ` ${info.method}`
    if (info.userId) output += ` user:${info.userId}`
    if (info.requestId) output += ` req:${info.requestId}`
    if (info.duration) output += ` ${info.duration}ms`
    if (info.statusCode) output += ` status:${info.statusCode}`
    if (info.error && info.error instanceof Error) output += `\n  Error: ${info.error.message}`

    return output
  })
)

// Configuração de rotação de arquivos
const createRotateTransport = (filename: string, level?: string) => {
  return new DailyRotateFile({
    filename: path.join(logsDir, `${filename}-%DATE%.log`),
    datePattern: 'YYYY-MM-DD',
    maxSize: '20m',
    maxFiles: '14d',
    level: level,
    format: fileFormat,
  })
}

// Definir transportes
const transports = [
  // Console com formato legível
  new winston.transports.Console({
    level: process.env.CONSOLE_LOG_LEVEL || 'debug',
    format: consoleFormat,
  }),

  // Arquivo principal com rotação
  createRotateTransport('all', process.env.LOG_LEVEL || 'info'),

  // Arquivo de erros
  createRotateTransport('error', 'error'),

  // Arquivo HTTP
  createRotateTransport('http', 'http'),

  // Arquivo de debug detalhado
  createRotateTransport('debug', 'debug'),

  // Arquivo de performance
  createRotateTransport('performance', 'performance'),

  // Arquivo de trace (mais detalhado)
  createRotateTransport('trace', 'trace'),
]

// Criar logger principal
const Logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  levels,
  format: fileFormat,
  transports,
  exitOnError: false,
})

// Classe Logger aprimorada
class EnhancedLogger {
  private logger: winston.Logger
  private context: any = {}

  constructor(logger: winston.Logger) {
    this.logger = logger
  }

  // Métodos básicos com contexto
  error(message: string, meta?: any) {
    this.logger.error(message, { ...this.context, ...meta })
  }

  warn(message: string, meta?: any) {
    this.logger.warn(message, { ...this.context, ...meta })
  }

  info(message: string, meta?: any) {
    this.logger.info(message, { ...this.context, ...meta })
  }

  http(message: string, meta?: any) {
    this.logger.http(message, { ...this.context, ...meta })
  }

  debug(message: string, meta?: any) {
    this.logger.debug(message, { ...this.context, ...meta })
  }

  trace(message: string, meta?: any) {
    this.logger.log('trace', message, { ...this.context, ...meta })
  }

  performance(message: string, meta?: any) {
    this.logger.log('performance', message, { ...this.context, ...meta })
  }

  // Métodos especializados
  request(req: any, res?: any, duration?: number) {
    const meta = {
      method: req.method,
      url: req.url,
      ip: req.ip || req.connection?.remoteAddress,
      userAgent: req.get?.('User-Agent'),
      userId: req.user?.id,
      sessionId: req.session?.id,
      requestId: req.requestId || this.generateRequestId(),
      statusCode: res?.statusCode,
      duration,
      headers: req.headers,
      query: req.query,
      body: req.method !== 'GET' ? this.sanitizeBody(req.body) : undefined,
    }

    if (res?.statusCode >= 400) {
      this.logger.warn(`HTTP ${req.method} ${req.url}`, meta)
    } else {
      this.logger.http(`HTTP ${req.method} ${req.url}`, meta)
    }
  }

  response(req: any, res: any, duration: number, data?: any) {
    const meta = {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration,
      responseSize: data ? JSON.stringify(data).length : 0,
      userId: req.user?.id,
      requestId: req.requestId,
      data: process.env.LOG_RESPONSE_DATA === 'true' ? data : undefined,
    }

    this.logger.http(`Response ${res.statusCode}`, meta)
  }

  database(operation: string, table: string, duration: number, error?: any) {
    const meta = {
      operation,
      table,
      duration,
      error: error ? {
        message: error.message,
        code: error.code,
        sql: error.sql,
      } : undefined,
    }

    if (error) {
      this.logger.error(`DB ${operation} ${table}`, meta)
    } else {
      this.logger.debug(`DB ${operation} ${table}`, meta)
    }
  }

  serviceCall(service: string, method: string, duration: number, error?: any) {
    const meta = {
      service,
      method,
      duration,
        error: error ? {
          message: (error as any).message,
          type: (error as any).type,
          code: (error as any).code,
        } : undefined,
    }

    if (error) {
      this.logger.error(`Service ${service}.${method}`, meta)
    } else {
      this.logger.debug(`Service ${service}.${method}`, meta)
    }
  }

  circuitBreaker(service: string, state: string, failures: number) {
    this.logger.warn(`Circuit Breaker ${service}: ${state}`, {
      service,
      state,
      failures,
      threshold: this.context.circuitBreaker?.failureThreshold,
    })
  }

  cache(operation: string, key: string, hit: boolean, duration?: number) {
    const meta = {
      operation,
      key,
      hit,
      duration,
    }

    this.logger.debug(`Cache ${operation}`, meta)
  }

  // Métodos de contexto
  setContext(context: any) {
    this.context = { ...this.context, ...context }
    return this
  }

  setService(service: string) {
    this.context.service = service
    return this
  }

  setUser(userId: any) {
    this.context.userId = userId
    return this
  }

  setRequest(requestId: string) {
    this.context.requestId = requestId
    return this
  }

  child(context: any = {}) {
    const childLogger = new EnhancedLogger(this.logger)
    childLogger.context = { ...this.context, ...context }
    return childLogger
  }

  // Utilitários
  private generateRequestId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  }

  private sanitizeBody(body: any): any {
    if (!body) return body

    const sanitized = { ...body }

    // Remover campos sensíveis
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'credit_card']
    sensitiveFields.forEach(field => {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]'
      }
    })

    // Limitar tamanho se for muito grande
    const bodyStr = JSON.stringify(sanitized)
    if (bodyStr.length > 10000) {
      return { ...sanitized, _truncated: true, _originalSize: bodyStr.length }
    }

    return sanitized
  }
}

// Criar instância aprimorada
const enhancedLogger = new EnhancedLogger(Logger)

// Exportar ambos para compatibilidade
export { Logger, EnhancedLogger, enhancedLogger as defaultLogger }
export default enhancedLogger
