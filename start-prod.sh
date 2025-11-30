#!/bin/bash

# GalaxyPanel v2 - Script de produção simples
# Executa apenas o backend (Node.js puro)

echo "🚀 ======================================"
echo "🌟  GalaxyPanel v2 - Produção"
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

# Criar diretório de logs
mkdir -p logs

# Verificar se o backend está compilado
if [ ! -f "backend/dist/index.js" ]; then
    echo "🔨 Compilando backend..."
    cd backend && npm run build && cd ..
fi

# Executar migrações se solicitado
if [ "$1" = "--migrate" ] || [ "$1" = "-m" ]; then
    echo "🗃️  Executando migrações..."
    cd backend && npm run migrate && cd ..
fi

# Capturar sinais para shutdown gracioso
trap 'echo ""; echo "🛑 Encerrando backend..."; exit 0' INT TERM

# Iniciar backend
echo "🔧 Iniciando backend em modo produção..."
cd backend
NODE_ENV=production npm start > ../logs/backend-prod.log 2>&1 &
BACKEND_PID=$!
cd ..

echo ""
echo "🚀 ======================================"
echo "✅ GalaxyPanel v2 (Backend) iniciado!"
echo "🚀 ======================================"
echo ""
echo "📊 Status:"
echo "  🔧 Backend:  http://localhost:3000"
echo "  💚 Health:   http://localhost:3000/health"
echo ""
echo "📋 Logs:"
echo "  Backend: logs/backend-prod.log"
echo ""
echo "⚠️  Pressione Ctrl+C para encerrar"
echo "🚀 ======================================"

# Aguardar processo
wait $BACKEND_PID
