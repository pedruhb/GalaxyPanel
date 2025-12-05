#!/usr/bin/env node

const { execSync, spawn } = require('child_process')
const fs = require('fs')
const path = require('path')

console.log('🚀 GalaxyPanel v2 - Configuração de Desenvolvimento')
console.log('================================================\n')

// Verificar se Node.js está instalado
try {
  const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim()
  console.log(`✅ Node.js: ${nodeVersion}`)
} catch (error) {
  console.error('❌ Node.js não encontrado. Instale o Node.js 18+ primeiro.')
  process.exit(1)
}

// Verificar se npm está instalado
try {
  const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim()
  console.log(`✅ npm: ${npmVersion}`)
} catch (error) {
  console.error('❌ npm não encontrado.')
  process.exit(1)
}

// Verificar se estamos no diretório correto
if (!fs.existsSync('package.json') || !fs.existsSync('backend') || !fs.existsSync('frontend')) {
  console.error('❌ Execute este script na raiz do projeto GalaxyPanel v2')
  process.exit(1)
}

console.log('\n📦 Instalando dependências...\n')

// Instalar dependências do projeto raiz
console.log('📦 Instalando dependências do projeto...')
try {
  execSync('npm install', { stdio: 'inherit' })
  console.log('✅ Dependências do projeto instaladas')
} catch (error) {
  console.error('❌ Erro ao instalar dependências do projeto')
  process.exit(1)
}

// Instalar dependências do backend
console.log('\n📦 Instalando dependências do backend...')
try {
  execSync('npm run install:backend', { stdio: 'inherit' })
  console.log('✅ Dependências do backend instaladas')
} catch (error) {
  console.error('❌ Erro ao instalar dependências do backend')
  process.exit(1)
}

// Instalar dependências do frontend
console.log('\n📦 Instalando dependências do frontend...')
try {
  execSync('npm run install:frontend', { stdio: 'inherit' })
  console.log('✅ Dependências do frontend instaladas')
} catch (error) {
  console.error('❌ Erro ao instalar dependências do frontend')
  process.exit(1)
}

// Verificar arquivos de configuração
console.log('\n🔧 Verificando configurações...\n')

const backendEnvPath = 'backend/.env'
const frontendEnvPath = 'frontend/.env'

if (!fs.existsSync(backendEnvPath)) {
  console.log('📝 Criando .env do backend...')
  const backendEnvExample = fs.readFileSync('backend/env.example', 'utf8')

  // Substituir valores padrão para desenvolvimento
  let backendEnv = backendEnvExample
    .replace('DB_ROOT_USER=galaxy_root', 'DB_ROOT_USER=root')
    .replace('DB_ROOT_PASSWORD=your_secure_root_password', 'DB_ROOT_PASSWORD=')
    .replace('DB_PANEL_DATABASE=galaxy_panel', 'DB_PANEL_DATABASE=galaxypanel')
    .replace('JWT_SECRET=your-super-secret-jwt-key-change-this-in-production', `JWT_SECRET=${generateSecret()}`)
    .replace('JWT_RESET_SECRET=your-reset-secret-key-change-this-in-production', `JWT_RESET_SECRET=${generateSecret()}`)
    .replace('NODE_ENV=development', 'NODE_ENV=development')
    .replace('PORT=3000', 'PORT=3000')
    .replace('HOST=localhost', 'HOST=localhost')

  fs.writeFileSync(backendEnvPath, backendEnv)
  console.log('✅ Arquivo .env do backend criado')
} else {
  console.log('✅ Arquivo .env do backend já existe')
}

if (!fs.existsSync(frontendEnvPath)) {
  console.log('📝 Criando .env do frontend...')
  const frontendEnvExample = fs.readFileSync('frontend/env.example', 'utf8')
  fs.writeFileSync(frontendEnvPath, frontendEnvExample)
  console.log('✅ Arquivo .env do frontend criado')
} else {
  console.log('✅ Arquivo .env do frontend já existe')
}

// Executar migrações do banco
console.log('\n🗄️  Configurando banco de dados...\n')

try {
  console.log('Executando migrações...')
  execSync('npm run migrate', { stdio: 'inherit' })
  console.log('✅ Migrações executadas com sucesso')
} catch (error) {
  console.log('⚠️  Erro ao executar migrações. Verifique a configuração do banco.')
  console.log('Você pode executar manualmente com: npm run migrate')
}

// Construir frontend para desenvolvimento
console.log('\n🏗️  Construindo frontend...\n')

try {
  execSync('npm run build:frontend', { stdio: 'inherit' })
  console.log('✅ Frontend construído com sucesso')
} catch (error) {
  console.log('⚠️  Erro ao construir frontend. Execute manualmente: npm run build:frontend')
}

// Verificar se Docker está disponível
let dockerAvailable = false
try {
  execSync('docker --version', { stdio: 'pipe' })
  dockerAvailable = true
  console.log('🐳 Docker encontrado')
} catch (error) {
  console.log('🐳 Docker não encontrado (opcional)')
}

// Verificar se PM2 está disponível
let pm2Available = false
try {
  execSync('pm2 --version', { stdio: 'pipe' })
  pm2Available = true
  console.log('📊 PM2 encontrado')
} catch (error) {
  console.log('📊 PM2 não encontrado (opcional)')
}

console.log('\n🎉 Configuração concluída!\n')
console.log('🚀 Comandos disponíveis:')
console.log('  npm run dev:full      - Iniciar desenvolvimento completo')
console.log('  npm run start:dev     - Iniciar backend + frontend')
console.log('  npm run dev:backend   - Apenas backend')
console.log('  npm run dev:frontend  - Apenas frontend')
console.log('  npm run migrate       - Executar migrações')
console.log('  npm run test          - Executar testes')
console.log('')

if (dockerAvailable) {
  console.log('🐳 Comandos Docker:')
  console.log('  npm run docker:build  - Construir containers')
  console.log('  npm run docker:up     - Iniciar serviços')
  console.log('  npm run docker:logs   - Ver logs')
  console.log('')
}

if (pm2Available) {
  console.log('📊 Comandos PM2:')
  console.log('  npm run pm2:start     - Iniciar em produção')
  console.log('  npm run pm2:restart   - Reiniciar')
  console.log('  npm run pm2:logs      - Ver logs')
  console.log('')
}

console.log('🌐 URLs:')
console.log('  Frontend (dev): http://localhost:5173')
console.log('  Backend API:   http://localhost:3000')
console.log('  Health Check:  http://localhost:3000/health')
console.log('')
console.log('📚 Leia o README.md para mais informações!')
console.log('================================================')
console.log('🚀 GalaxyPanel v2 está pronto para desenvolvimento!')

function generateSecret() {
  return require('crypto').randomBytes(64).toString('hex')
}
