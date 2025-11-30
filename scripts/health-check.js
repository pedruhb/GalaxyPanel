#!/usr/bin/env node

/**
 * GalaxyPanel v2 - Health Check Script
 * Verifica se todos os serviços estão funcionando corretamente
 */

const http = require('http')
const https = require('https')
const { execSync } = require('child_process')

// Configurações
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8080'
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000'
const API_HEALTH_URL = `${BACKEND_URL}/health`
const TIMEOUT = 5000 // 5 segundos

// Cores para output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
}

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function checkHttp(url, name) {
  return new Promise((resolve) => {
    const client = url.startsWith('https') ? https : http

    const req = client.get(url, { timeout: TIMEOUT }, (res) => {
      let data = ''

      res.on('data', (chunk) => {
        data += chunk
      })

      res.on('end', () => {
        try {
          const response = JSON.parse(data)
          resolve({
            name,
            status: res.statusCode === 200 ? 'ok' : 'warning',
            code: res.statusCode,
            response: response
          })
        } catch (error) {
          resolve({
            name,
            status: 'error',
            code: res.statusCode,
            error: 'Invalid JSON response'
          })
        }
      })
    })

    req.on('error', (error) => {
      resolve({
        name,
        status: 'error',
        error: error.message
      })
    })

    req.on('timeout', () => {
      req.destroy()
      resolve({
        name,
        status: 'error',
        error: 'Timeout'
      })
    })
  })
}

function checkService(command, name) {
  try {
    execSync(command, { timeout: 2000, stdio: 'pipe' })
    return { name, status: 'ok' }
  } catch (error) {
    return { name, status: 'error', error: error.message }
  }
}

async function runHealthCheck() {
  log('\n🚀 GalaxyPanel v2 - Health Check', 'bold')
  log('=====================================\n')

  const checks = []
  let allOk = true

  // Verificar serviços HTTP
  log('🌐 Verificando serviços web...', 'blue')

  const frontendCheck = await checkHttp(FRONTEND_URL, 'Frontend')
  checks.push(frontendCheck)

  const backendCheck = await checkHttp(API_HEALTH_URL, 'Backend API')
  checks.push(backendCheck)

  // Verificar serviços do sistema
  log('\n🔧 Verificando serviços do sistema...', 'blue')

  const mysqlCheck = checkService('mysqladmin ping -h localhost', 'MySQL')
  checks.push(mysqlCheck)

  const redisCheck = checkService('redis-cli ping', 'Redis')
  checks.push(redisCheck)

  // Verificar Docker (se estiver usando)
  try {
    execSync('docker ps', { stdio: 'pipe' })
    const dockerCheck = checkService('docker ps', 'Docker')
    checks.push(dockerCheck)
  } catch (error) {
    // Docker não está disponível ou não está sendo usado
  }

  // Verificar PM2 (se estiver usando)
  try {
    execSync('pm2 jlist', { stdio: 'pipe' })
    const pm2Check = checkService('pm2 jlist', 'PM2')
    checks.push(pm2Check)
  } catch (error) {
    // PM2 não está disponível ou não está sendo usado
  }

  // Resultados
  log('\n📊 Resultados:', 'bold')

  checks.forEach(check => {
    const status = check.status === 'ok' ? '✅' : check.status === 'warning' ? '⚠️ ' : '❌'
    const color = check.status === 'ok' ? 'green' : check.status === 'warning' ? 'yellow' : 'red'

    let message = `${status} ${check.name}: ${check.status.toUpperCase()}`

    if (check.code) {
      message += ` (${check.code})`
    }

    if (check.error) {
      message += ` - ${check.error}`
    }

    log(message, color)

    if (check.status !== 'ok') {
      allOk = false
    }
  })

  // Status geral
  log('\n' + '='.repeat(40), 'bold')

  if (allOk) {
    log('🎉 Sistema saudável! Todos os serviços estão funcionando.', 'green')
    process.exit(0)
  } else {
    log('⚠️  Alguns serviços estão com problemas. Verifique os logs.', 'yellow')

    // Sugestões de correção
    log('\n🔧 Sugestões de correção:', 'blue')

    const failedChecks = checks.filter(c => c.status !== 'ok')

    failedChecks.forEach(check => {
      switch (check.name) {
        case 'Frontend':
          log('  • Execute: npm run build:frontend', 'yellow')
          log('  • Verifique: http://localhost:8080', 'yellow')
          break
        case 'Backend API':
          log('  • Execute: npm run dev:backend', 'yellow')
          log('  • Verifique: http://localhost:3000/health', 'yellow')
          break
        case 'MySQL':
          log('  • Execute: sudo systemctl start mysql', 'yellow')
          log('  • Ou: docker-compose up -d mysql', 'yellow')
          break
        case 'Redis':
          log('  • Execute: sudo systemctl start redis', 'yellow')
          log('  • Ou: docker-compose up -d redis', 'yellow')
          break
        case 'Docker':
          log('  • Execute: sudo systemctl start docker', 'yellow')
          break
        case 'PM2':
          log('  • Execute: npm run pm2:start', 'yellow')
          break
      }
    })

    process.exit(1)
  }
}

// Executar health check
runHealthCheck().catch(error => {
  log(`\n❌ Erro fatal no health check: ${error.message}`, 'red')
  process.exit(1)
})
