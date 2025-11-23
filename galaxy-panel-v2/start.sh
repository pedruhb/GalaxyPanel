#!/bin/bash

# GalaxyPanel v2 - Script de inicialização simples
# Executa backend e frontend simultaneamente sem PM2/Docker

echo "🚀 ======================================"
echo "🌟  GalaxyPanel v2 - Inicialização"
echo "🚀 ======================================"

# Verificar se Node.js está instalado
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado. Instale o Node.js 18+ primeiro."
    exit 1
fi

# Verificar versão do Node.js
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js versão $NODE_VERSION detectada. Requer Node.js 18+."
    exit 1
fi

echo "✅ Node.js $(node -v) detectado"

# Instalar dependências se necessário
if [ ! -d "backend/node_modules" ]; then
    echo "📦 Instalando dependências do backend..."
    cd backend && npm install && cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "📦 Instalando dependências do frontend..."
    cd frontend && npm install && cd ..
fi

# Executar migrações se solicitado
if [ "$1" = "--migrate" ] || [ "$1" = "-m" ]; then
    echo "🗃️  Verificando banco de dados..."
    npm run check-db
    echo ""
    echo "🗃️  Executando migrações..."
    npm run migrate
fi

# Função para iniciar processos em background
start_backend() {
    echo "🔧 Iniciando backend..."
    cd backend
    npm run dev > ../logs/backend.log 2>&1 &
    BACKEND_PID=$!
    cd ..
    echo "✅ Backend iniciado (PID: $BACKEND_PID)"
}

start_frontend() {
    echo "🌐 Iniciando frontend..."
    cd frontend
    npm run dev > ../logs/frontend.log 2>&1 &
    FRONTEND_PID=$!
    cd ..
    echo "✅ Frontend iniciado (PID: $FRONTEND_PID)"
}

# Criar diretório de logs
mkdir -p logs

# Capturar sinais para shutdown gracioso
trap 'echo ""; echo "🛑 Encerrando processos..."; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0' INT TERM

# Iniciar serviços
start_backend
sleep 3  # Aguardar backend inicializar
start_frontend

echo ""
echo "🚀 ======================================"
echo "✅ GalaxyPanel v2 iniciado com sucesso!"
echo "🚀 ======================================"
echo ""
echo "📊 Status:"
echo "  🌐 Frontend: http://localhost:5173"
echo "  🔧 Backend:  http://localhost:3000"
echo "  💚 Health:   http://localhost:3000/health"
echo ""
echo "📋 Logs:"
echo "  Backend:  logs/backend.log"
echo "  Frontend: logs/frontend.log"
echo ""
echo "⚠️  Pressione Ctrl+C para encerrar"
echo "🚀 ======================================"

# Aguardar processos
wait