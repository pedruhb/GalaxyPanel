#!/bin/bash

# GalaxyPanel v2 - Script de inicialização simples
# Compila o frontend e executa o backend em dev

echo "🚀 ======================================"
echo "🌟  GalaxyPanel v2 - Inicialização"
echo "🚀 ======================================"

# Atualizando o sistema
echo "🔄 Atualizando o sistema..."
git stash push -- backend/.env -m "stash temporário para pull"
git pull
git checkout stash@{0} -- backend/.env
git stash drop stash@{0}
echo "✅ Sistema atualizado"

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
echo "📦 Instalando dependências do backend..."
cd backend && npm install && cd ..

echo "📦 Instalando dependências do frontend..."
cd frontend && npm install && cd ..

# Executar migrações se solicitado
echo "🗃️  Verificando banco de dados..."
npm run check-db
echo ""
echo "🗃️  Executando migrações..."
npm run migrate

echo "Compilando o Frontend..."
cd frontend && npm run build && cd ..

echo "Executando o Backend..."
cd backend && npm run dev && cd ..
