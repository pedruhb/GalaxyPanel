#!/usr/bin/env node

const express = require('express')
const path = require('path')
const { createServer } = require('http')
const { parse } = require('url')

// Configurações
const PORT = process.env.PORT || 8080
const BACKEND_PORT = process.env.BACKEND_PORT || 3000
const FRONTEND_DIST = path.join(__dirname, '../frontend/dist')

// Criar servidor Express
const app = express()
const server = createServer(app)

// Middleware de logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString()
  console.log(`[${timestamp}] ${req.method} ${req.url}`)
  next()
})

// Servir arquivos estáticos do frontend
app.use(express.static(FRONTEND_DIST, {
  maxAge: '1d', // Cache de 1 dia para arquivos estáticos
  etag: true,
  lastModified: true
}))

// Proxy para API do backend
app.use('/api', (req, res) => {
  const http = require('http')
  const url = require('url')

  // Configurar proxy para o backend
  const options = {
    hostname: 'localhost',
    port: BACKEND_PORT,
    path: req.url,
    method: req.method,
    headers: {
      ...req.headers,
      host: `localhost:${BACKEND_PORT}`
    }
  }

  const proxyReq = http.request(options, (proxyRes) => {
    // Copiar headers da resposta
    Object.keys(proxyRes.headers).forEach(key => {
      res.setHeader(key, proxyRes.headers[key])
    })

    // Definir status code
    res.statusCode = proxyRes.statusCode

    // Pipe da resposta
    proxyRes.pipe(res)
  })

  proxyReq.on('error', (err) => {
    console.error('Erro no proxy:', err)
    res.status(500).json({
      error: 'Erro interno do servidor',
      message: 'Não foi possível conectar ao backend'
    })
  })

  // Pipe do body da requisição
  req.pipe(proxyReq)
})

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    environment: process.env.NODE_ENV || 'production',
    frontend: {
      dist: FRONTEND_DIST,
      exists: require('fs').existsSync(FRONTEND_DIST)
    },
    backend: {
      port: BACKEND_PORT,
      url: `http://localhost:${BACKEND_PORT}`
    }
  })
})

// Fallback para SPA - serve index.html para qualquer rota não-API
app.get('*', (req, res) => {
  const indexPath = path.join(FRONTEND_DIST, 'index.html')

  // Verificar se o arquivo existe
  if (require('fs').existsSync(indexPath)) {
    res.sendFile(indexPath)
  } else {
    res.status(404).send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>GalaxyPanel - Manutenção</title>
        <style>
          body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
          .error { color: #dc3545; }
          .info { color: #17a2b8; }
        </style>
      </head>
      <body>
        <h1 class="error">GalaxyPanel v2</h1>
        <h2>Frontend não encontrado</h2>
        <p class="info">Execute <code>npm run build:frontend</code> para construir o frontend.</p>
        <p>Ou execute <code>npm run dev:full</code> para desenvolvimento.</p>
      </body>
      </html>
    `)
  }
})

// Tratamento de erros
process.on('uncaughtException', (err) => {
  console.error('Exceção não tratada:', err)
  process.exit(1)
})

process.on('unhandledRejection', (reason, promise) => {
  console.error('Promise rejeitada não tratada:', reason)
  process.exit(1)
})

// Sinais de shutdown gracioso
process.on('SIGTERM', () => {
  console.log('Recebido SIGTERM, encerrando graciosamente...')
  server.close(() => {
    console.log('Servidor encerrado')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  console.log('Recebido SIGINT, encerrando graciosamente...')
  server.close(() => {
    console.log('Servidor encerrado')
    process.exit(0)
  })
})

// Iniciar servidor
server.listen(PORT, () => {
  console.log('🚀 ======================================')
  console.log('🌟  GalaxyPanel v2 - Servidor de Produção')
  console.log('🚀 ======================================')
  console.log(`📡 Servidor rodando na porta: ${PORT}`)
  console.log(`🌐 Frontend: http://localhost:${PORT}`)
  console.log(`🔧 Backend API: http://localhost:${BACKEND_PORT}`)
  console.log(`💚 Health Check: http://localhost:${PORT}/health`)
  console.log('🚀 ======================================')
  console.log('')
  console.log('📋 Comandos úteis:')
  console.log('  npm run docker:logs    - Ver logs do Docker')
  console.log('  npm run pm2:restart    - Reiniciar com PM2')
  console.log('  npm run migrate        - Executar migrações')
  console.log('🚀 ======================================')
})
