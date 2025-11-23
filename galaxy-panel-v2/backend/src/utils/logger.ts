import winston from 'winston'
import path from 'path'

// Definir níveis de log
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
}

// Definir cores para os níveis
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
}

// Adicionar cores ao winston
winston.addColors(colors)

// Definir formato do log
const format = winston.format.combine(
  // Adicionar timestamp
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  // Adicionar cores
  winston.format.colorize({ all: true }),
  // Definir formato
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`,
  ),
)

// Definir transportes (destinos) dos logs
const transports = [
  // Console log para desenvolvimento
  new winston.transports.Console(),

  // Arquivo para todos os logs
  new winston.transports.File({
    filename: path.join(process.cwd(), 'logs', 'all.log'),
  }),

  // Arquivo separado para erros
  new winston.transports.File({
    filename: path.join(process.cwd(), 'logs', 'error.log'),
    level: 'error',
  }),

  // Arquivo para logs HTTP
  new winston.transports.File({
    filename: path.join(process.cwd(), 'logs', 'http.log'),
    level: 'http',
  }),
]

// Criar logger
const Logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  levels,
  format,
  transports,
})

export { Logger }
export default Logger
