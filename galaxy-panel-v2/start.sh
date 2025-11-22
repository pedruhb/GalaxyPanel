#!/bin/bash

# ============================================
# GalaxyPanel v2 - Script de Inicialização
# ============================================

set -e  # Parar em caso de erro

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para log
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

error() {
    echo -e "${RED}❌ $1${NC}"
}

# Verificar se estamos no diretório correto
if [ ! -f "package.json" ] || [ ! -d "backend" ] || [ ! -d "frontend" ]; then
    error "Execute este script na raiz do projeto GalaxyPanel v2"
    exit 1
fi

log "🚀 GalaxyPanel v2 - Inicialização Automática"
echo "=============================================="

# Verificar Node.js
if ! command -v node &> /dev/null; then
    error "Node.js não encontrado. Instale o Node.js 18+ primeiro."
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    error "Node.js versão 18+ é necessário. Versão atual: $(node --version)"
    exit 1
fi

success "Node.js $(node --version) encontrado"

# Verificar npm
if ! command -v npm &> /dev/null; then
    error "npm não encontrado."
    exit 1
fi

success "npm $(npm --version) encontrado"

# Instalar dependências se necessário
if [ ! -d "node_modules" ]; then
    log "📦 Instalando dependências do projeto..."
    npm install
    success "Dependências do projeto instaladas"
fi

if [ ! -d "backend/node_modules" ]; then
    log "📦 Instalando dependências do backend..."
    npm run install:backend
    success "Dependências do backend instaladas"
fi

if [ ! -d "frontend/node_modules" ]; then
    log "📦 Instalando dependências do frontend..."
    npm run install:frontend
    success "Dependências do frontend instaladas"
fi

# Verificar variáveis de ambiente
if [ ! -f ".env" ]; then
    warning "Arquivo .env não encontrado. Copiando exemplo..."
    cp .env.example .env 2>/dev/null || warning "Arquivo .env.example não encontrado. Crie manualmente."
fi

if [ ! -f "backend/.env" ]; then
    warning "Arquivo backend/.env não encontrado. Copiando exemplo..."
    cp backend/env.example backend/.env 2>/dev/null || warning "Arquivo backend/env.example não encontrado. Crie manualmente."
fi

if [ ! -f "frontend/.env" ]; then
    warning "Arquivo frontend/.env não encontrado. Copiando exemplo..."
    cp frontend/env.example frontend/.env 2>/dev/null || warning "Arquivo frontend/env.example não encontrado. Crie manualmente."
fi

# Executar migrações
log "🗄️  Verificando banco de dados..."
if npm run migrate:status > /dev/null 2>&1; then
    success "Banco de dados já configurado"
else
    log "Executando migrações..."
    npm run migrate
    success "Migrações executadas"
fi

# Construir frontend se necessário
if [ ! -d "frontend/dist" ]; then
    log "🏗️  Construindo frontend..."
    npm run build:frontend
    success "Frontend construído"
fi

# Verificar Docker
DOCKER_AVAILABLE=false
if command -v docker &> /dev/null && docker info &> /dev/null; then
    DOCKER_AVAILABLE=true
    success "Docker encontrado e funcionando"
fi

# Verificar PM2
PM2_AVAILABLE=false
if command -v pm2 &> /dev/null; then
    PM2_AVAILABLE=true
    success "PM2 encontrado"
fi

echo ""
echo "=============================================="
echo "🎯 GalaxyPanel v2 está pronto!"
echo "=============================================="
echo ""

# Menu de opções
echo "Escolha como executar a aplicação:"
echo ""
echo "1) 🚀 Desenvolvimento (Backend + Frontend simultâneo)"
echo "2) 🔧 Apenas Backend (porta 3000)"
echo "3) 🎨 Apenas Frontend (porta 5173)"
if [ "$DOCKER_AVAILABLE" = true ]; then
    echo "4) 🐳 Docker (produção)"
fi
if [ "$PM2_AVAILABLE" = true ]; then
    echo "5) 📊 PM2 (produção)"
fi
echo "6) 💚 Health Check"
echo "7) 📋 Status do Sistema"
echo "8) ❌ Sair"
echo ""

read -p "Digite sua opção (1-8): " choice

case $choice in
    1)
        log "🚀 Iniciando desenvolvimento completo..."
        npm run dev:full
        ;;
    2)
        log "🔧 Iniciando apenas backend..."
        npm run dev:backend
        ;;
    3)
        log "🎨 Iniciando apenas frontend..."
        npm run dev:frontend
        ;;
    4)
        if [ "$DOCKER_AVAILABLE" = true ]; then
            log "🐳 Iniciando com Docker..."
            npm run docker:up
            echo ""
            success "Aplicação rodando em:"
            echo "  🌐 Frontend: http://localhost:8080"
            echo "  🔧 Backend:  http://localhost:3000"
            echo "  🗄️  Adminer:  http://localhost:8081"
            echo "  📊 Portainer: http://localhost:9000"
            echo ""
            echo "Para ver logs: npm run docker:logs"
        else
            error "Docker não está disponível"
        fi
        ;;
    5)
        if [ "$PM2_AVAILABLE" = true ]; then
            log "📊 Iniciando com PM2..."
            npm run build
            npm run pm2:start
            echo ""
            success "Aplicação rodando com PM2"
            echo "Para ver logs: npm run pm2:logs"
            echo "Para status:  pm2 status"
        else
            error "PM2 não está disponível"
        fi
        ;;
    6)
        log "💚 Executando health check..."
        npm run health
        ;;
    7)
        log "📋 Verificando status do sistema..."
        if command -v make &> /dev/null; then
            make status
        else
            echo "GNU Make não encontrado. Use 'npm run health' para verificação básica."
        fi
        ;;
    8)
        log "👋 Até logo!"
        exit 0
        ;;
    *)
        error "Opção inválida"
        exit 1
        ;;
esac
