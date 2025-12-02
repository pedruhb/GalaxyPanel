import { Request, Response, NextFunction } from 'express'
import { MonitoringService } from '../services/MonitoringService'
import Logger from '../utils/logger'
import { v4 as uuidv4 } from 'uuid'

const monitoringService = new MonitoringService()

/**
 * Middleware para logging avançado de requisições HTTP
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now()
  const requestId = uuidv4()

  // Adicionar request ID para rastreamento completo
  ;(req as any).requestId = requestId

  // Log da requisição de entrada
  Logger.request(req)

  // Capturar resposta quando ela terminar
  res.on('finish', () => {
    const duration = Date.now() - startTime
    const isError = res.statusCode >= 400

    // Registrar métricas no MonitoringService
    monitoringService.recordRequest(
      req.method,
      req.route?.path || req.path,
      duration,
      isError
    )

    // Log detalhado da resposta usando o novo logger
    Logger.response(req, res, duration)

    // Logs adicionais para debugging
    if (duration > 10000) { // Muito lento (>10s)
      Logger.performance(`Critical slow request: ${req.method} ${req.path}`, {
        method: req.method,
        path: req.path,
        duration,
        statusCode: res.statusCode,
        userId: (req as any).user?.id,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        memoryUsage: process.memoryUsage(),
        requestId,
      })
    } else if (duration > 5000) { // Lento (>5s)
      Logger.performance(`Slow request: ${req.method} ${req.path}`, {
        method: req.method,
        path: req.path,
        duration,
        statusCode: res.statusCode,
        userId: (req as any).user?.id,
        requestId,
      })
    }

    // Log detalhado de erros
    if (res.statusCode >= 500) {
      Logger.error(`Server error ${res.statusCode}: ${req.method} ${req.path}`, {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        duration,
        userId: (req as any).user?.id,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        headers: req.headers,
        query: req.query,
        body: req.method !== 'GET' ? req.body : undefined,
        stack: new Error().stack, // Capturar stack trace do contexto atual
        requestId,
      })
    } else if (res.statusCode >= 400) {
      Logger.warn(`Client error ${res.statusCode}: ${req.method} ${req.path}`, {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        duration,
        userId: (req as any).user?.id,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        error: (req as any).error,
        requestId,
      })
    }

    // Log de debug para todas as requisições em modo debug
    Logger.trace(`Request completed: ${req.method} ${req.path}`, {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration,
      userId: (req as any).user?.id,
      ip: req.ip,
      contentLength: res.get('Content-Length'),
      contentType: res.get('Content-Type'),
      requestId,
    })
  })

  // Capturar erros não tratados na resposta
  res.on('error', (error) => {
    Logger.error(`Response error: ${req.method} ${req.path}`, {
        error: {
          message: (error as any).message,
          stack: (error as any).stack,
          code: (error as any).code,
        },
      method: req.method,
      path: req.path,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: (req as any).user?.id,
      requestId,
      duration: Date.now() - startTime,
    })
  })

  // Adicionar logger ao contexto da requisição para uso em outros middlewares
  ;(req as any).logger = Logger.child({
    requestId,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userId: (req as any).user?.id,
  })

  next()
}

/**
 * Middleware para sanitização automática de entrada
 */
export const inputSanitizer = (req: Request, res: Response, next: NextFunction): void => {
  // Sanitizar query parameters
  if (req.query) {
    Object.keys(req.query).forEach(key => {
      if (typeof req.query[key] === 'string') {
        // Remover caracteres de controle e normalizar
        req.query[key] = (req.query[key] as string)
          .replace(/[\x00-\x1F\x7F-\x9F]/g, '') // Remove control chars
          .trim()
      }
    })
  }

  // Sanitizar body (apenas para content-type JSON)
  if (req.body && req.is('application/json')) {
    const sanitizeValue = (value: any): any => {
      if (typeof value === 'string') {
        return value
          .replace(/[\x00-\x1F\x7F-\x9F]/g, '') // Remove control chars
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove scripts
          .trim()
      } else if (typeof value === 'object' && value !== null) {
        if (Array.isArray(value)) {
          return value.map(sanitizeValue)
        } else {
          const sanitized: any = {}
          Object.keys(value).forEach(key => {
            // Verificar se a chave contém apenas caracteres seguros
            if (/^[a-zA-Z0-9_.-]+$/.test(key)) {
              sanitized[key] = sanitizeValue(value[key])
            } else {
              Logger.warn(`Unsafe key detected and removed: ${key}`)
            }
          })
          return sanitized
        }
      }
      return value
    }

    req.body = sanitizeValue(req.body)
  }

  next()
}

/**
 * Middleware para validação de headers de segurança
 */
export const securityHeaders = (req: Request, res: Response, next: NextFunction): void => {
  // Adicionar headers de segurança
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('X-XSS-Protection', '1; mode=block')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()')

  // Content Security Policy (ajuste conforme necessário)
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https:; " +
    "font-src 'self'; " +
    "connect-src 'self'"

  )

  next()
}

/**
 * Middleware para compressão automática
 */
export const compressionCheck = (req: Request, res: Response, next: NextFunction): void => {
  // Verificar se cliente suporta compressão
  const acceptEncoding = req.get('Accept-Encoding') || ''
  const supportsGzip = acceptEncoding.includes('gzip')
  const supportsDeflate = acceptEncoding.includes('deflate')

  if (supportsGzip || supportsDeflate) {
    res.setHeader('Content-Encoding', supportsGzip ? 'gzip' : 'deflate')
  }

  next()
}

/**
 * Middleware para detecção de ataques comuns
 */
export const attackDetection = (req: Request, res: Response, next: NextFunction): void => {
  const suspiciousPatterns = [
    /\.\./,  // Path traversal
    /<script/i,  // XSS attempts
    /union.*select/i,  // SQL injection attempts
    /eval\(/i,  // Code injection
    /base64_decode/i,  // Encoding attacks
    /\b(or|and)\b.*(=|>|<)/i  // SQL logic attacks
  ]

  const checkString = `${req.url} ${JSON.stringify(req.query)} ${JSON.stringify(req.body)}`

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(checkString)) {
      Logger.warn(`Suspicious request detected: ${req.method} ${req.url}`, {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        pattern: pattern.toString()
      })

      return res.status(403).json({
        success: false,
        message: 'Request blocked for security reasons',
        error: 'SUSPICIOUS_REQUEST'
      })
    }
  }

  next()
}

/**
 * Middleware para timeout de requisições
 */
export const requestTimeout = (timeoutMs: number = 30000) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const timeout = setTimeout(() => {
      if (!res.headersSent) {
        Logger.warn(`Request timeout: ${req.method} ${req.path}`, {
          ip: req.ip,
          timeout: timeoutMs
        })

        res.status(408).json({
          success: false,
          message: 'Request timeout',
          error: 'REQUEST_TIMEOUT'
        })
      }
    }, timeoutMs)

    res.on('finish', () => {
      clearTimeout(timeout)
    })

    next()
    return
  }
}

/**
 * Middleware para logging de erros 5xx
 */
export const errorLogger = (error: any, req: Request, res: Response, next: NextFunction): void => {
  if (error) {
    Logger.error('Unhandled error:', {
      error: error.message,
      stack: error.stack,
      url: req.url,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      body: req.method !== 'GET' ? req.body : undefined,
      query: req.query,
      params: req.params
    })
  }

  next(error)
}
