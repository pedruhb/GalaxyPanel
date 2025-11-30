#!/usr/bin/env node

import 'dotenv/config'
import App from './app'
import { config } from './config'
import { Logger } from './utils/logger'

// Capturar exceções não tratadas
process.on('uncaughtException', (error) => {
  Logger.error('Exceção não tratada:', error)
  process.exit(1)
})

process.on('unhandledRejection', (reason, promise) => {
  Logger.error('Promise rejeitada não tratada:', reason)
  process.exit(1)
})

// Capturar sinais de interrupção
process.on('SIGINT', () => {
  Logger.info('Recebido SIGINT, encerrando graciosamente...')
  process.exit(0)
})

process.on('SIGTERM', () => {
  Logger.info('Recebido SIGTERM, encerrando graciosamente...')
  process.exit(0)
})

// Inicializar aplicação
const app = new App()
const port = config.port || 3000

// Iniciar servidor
app.listen(port).catch((error) => {
  Logger.error('Erro fatal ao iniciar aplicação:', error)
  process.exit(1)
})

export default app
