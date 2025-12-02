import rateLimit from 'express-rate-limit'
import { Logger } from '../utils/logger'

// Rate limiter geral para todas as APIs
export const generalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 1000, // limite de 1000 requests por janela
  message: {
    success: false,
    message: 'Muitas solicitações. Tente novamente em 15 minutos.',
    error: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    Logger.warn(`Rate limit excedido: ${req.ip} - ${req.method} ${req.path}`)
    res.status(429).json({
      success: false,
      message: 'Muitas solicitações. Tente novamente em 15 minutos.',
      error: 'RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil(res.getHeader('Retry-After') as number / 1000) || 900
    })
  }
})

// Rate limiter mais restritivo para autenticação
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // limite de 5 tentativas de login por janela
  message: {
    success: false,
    message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
    error: 'AUTH_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    Logger.warn(`Rate limit de autenticação excedido: ${req.ip}`)
    res.status(429).json({
      success: false,
      message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
      error: 'AUTH_RATE_LIMIT_EXCEEDED',
      retryAfter: 900
    })
  }
})

// Rate limiter para criação de recursos
export const createRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 20, // limite de 20 criações por hora
  message: {
    success: false,
    message: 'Limite de criação excedido. Tente novamente em 1 hora.',
    error: 'CREATE_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    Logger.warn(`Rate limit de criação excedido: ${req.ip} - ${req.method} ${req.path}`)
    res.status(429).json({
      success: false,
      message: 'Limite de criação excedido. Tente novamente em 1 hora.',
      error: 'CREATE_RATE_LIMIT_EXCEEDED',
      retryAfter: 3600
    })
  }
})

// Rate limiter para operações pesadas
export const heavyOperationRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10, // limite de 10 operações pesadas por hora
  message: {
    success: false,
    message: 'Limite de operações pesadas excedido. Tente novamente em 1 hora.',
    error: 'HEAVY_OPERATION_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    Logger.warn(`Rate limit de operação pesada excedido: ${req.ip} - ${req.method} ${req.path}`)
    res.status(429).json({
      success: false,
      message: 'Limite de operações pesadas excedido. Tente novamente em 1 hora.',
      error: 'HEAVY_OPERATION_RATE_LIMIT_EXCEEDED',
      retryAfter: 3600
    })
  }
})

// Rate limiter específico para revendedores
export const resellerRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200, // limite de 200 requests por janela para revendedores
  message: {
    success: false,
    message: 'Muitas solicitações. Tente novamente em 15 minutos.',
    error: 'RESELLER_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    Logger.warn(`Rate limit de revendedor excedido: ${req.ip} - ${req.method} ${req.path}`)
    res.status(429).json({
      success: false,
      message: 'Muitas solicitações. Tente novamente em 15 minutos.',
      error: 'RESELLER_RATE_LIMIT_EXCEEDED',
      retryAfter: 900
    })
  }
})
