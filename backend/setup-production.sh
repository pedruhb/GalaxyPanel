#!/bin/bash

# ==========================================
# GALAXY PANEL - SETUP DE PRODUÇÃO AUTOMÁTICO
# ==========================================

set -e  # Parar em caso de erro

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função de log
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

error() {
    echo -e "${RED}❌ $1${NC}"
}

warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Verificar se está rodando como root
if [[ $EUID -eq 0 ]]; then
   error "Este script não deve ser executado como root"
   exit 1
fi

log "🚀 Iniciando setup do Galaxy Panel para produção..."

# ==========================================
# 1. VERIFICAÇÕES PRÉVIAS
# ==========================================

log "Verificando dependências..."

# Verificar Node.js
if ! command -v node &> /dev/null; then
    error "Node.js não encontrado. Instale Node.js 18+ primeiro."
    exit 1
fi

NODE_VERSION=$(node -v | sed 's/v//' | awk -F. '{print $1}')
if [ "$NODE_VERSION" -lt 18 ]; then
    error "Node.js versão $NODE_VERSION encontrada. Precisa da versão 18 ou superior."
    exit 1
fi
success "Node.js $(node -v) encontrado"

# Verificar npm
if ! command -v npm &> /dev/null; then
    error "npm não encontrado."
    exit 1
fi
success "npm $(npm -v) encontrado"

# Verificar MySQL/MariaDB
if ! command -v mysql &> /dev/null; then
    error "MySQL/MariaDB não encontrado."
    exit 1
fi
success "MySQL encontrado"

# Verificar se estamos no diretório correto
if [ ! -f "package.json" ] || [ ! -d "src" ]; then
    error "Execute este script dentro do diretório backend do Galaxy Panel."
    exit 1
fi

# ==========================================
# 2. INSTALAÇÃO DAS DEPENDÊNCIAS
# ==========================================

log "Instalando dependências..."
npm ci --production
success "Dependências instaladas"

# ==========================================
# 3. BUILD DA APLICAÇÃO
# ==========================================

log "Compilando aplicação..."
npm run build
success "Aplicação compilada"

# ==========================================
# 4. CONFIGURAÇÃO DO BANCO DE DADOS
# ==========================================

log "Configurando banco de dados..."

# Solicitar credenciais do banco
read -p "Digite a senha do usuário root do MySQL: " -s MYSQL_ROOT_PASSWORD
echo

read -p "Digite a senha para o usuário 'galaxy' do banco: " -s GALAXY_DB_PASSWORD
echo

read -p "Digite a senha para o usuário 'galaxy_root': " -s GALAXY_ROOT_PASSWORD
echo

# Criar banco e usuários MySQL
MYSQL_SCRIPT=$(cat << EOF
-- Criar banco do painel
CREATE DATABASE IF NOT EXISTS galaxy_panel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Criar usuário do painel
CREATE USER IF NOT EXISTS 'galaxy'@'localhost' IDENTIFIED BY '$GALAXY_DB_PASSWORD';
GRANT ALL PRIVILEGES ON galaxy_panel.* TO 'galaxy'@'localhost';
FLUSH PRIVILEGES;

-- Criar usuário root para acesso a todos os bancos
CREATE USER IF NOT EXISTS 'galaxy_root'@'localhost' IDENTIFIED BY '$GALAXY_ROOT_PASSWORD';
GRANT ALL PRIVILEGES ON *.* TO 'galaxy_root'@'localhost' WITH GRANT OPTION;
FLUSH PRIVILEGES;

-- Verificar se foi criado
SELECT User, Host FROM mysql.user WHERE User IN ('galaxy', 'galaxy_root');
EOF
)

echo "$MYSQL_SCRIPT" | mysql -u root -p"$MYSQL_ROOT_PASSWORD"
success "Banco de dados configurado"

# ==========================================
# 5. EXECUTAR MIGRAÇÕES
# ==========================================

log "Executando migrações..."
npm run migrate
success "Migrações executadas"

# ==========================================
# 6. GERAR JWT SECRET
# ==========================================

log "Gerando JWT secret..."
JWT_SECRET=$(openssl rand -hex 64)
success "JWT secret gerado"

# ==========================================
# 7. CRIAR ARQUIVO .ENV
# ==========================================

log "Criando arquivo .env..."

# Solicitar outras configurações
read -p "Digite o domínio principal (ex: painel.seudominio.com): " DOMAIN
read -p "Digite a senha do admin do HestiaCP: " -s HESTIA_PASSWORD
echo

cat > .env << EOF
# Galaxy Panel - Configuração de Produção
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=galaxy
DB_PASSWORD=$GALAXY_DB_PASSWORD
DB_NAME=galaxy_panel
DB_CONNECTION_LIMIT=20

DB_ROOT_USER=galaxy_root
DB_ROOT_PASSWORD=$GALAXY_ROOT_PASSWORD

# JWT Configuration
JWT_SECRET=$JWT_SECRET
JWT_EXPIRES_IN=24h
BCRYPT_ROUNDS=12

# HestiaCP Configuration
HESTIA_HOST=localhost
HESTIA_PORT=8083
HESTIA_USERNAME=admin
HESTIA_PASSWORD=$HESTIA_PASSWORD
HESTIA_PROTOCOL=https

# Outras configurações
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=52428800
LOG_LEVEL=warn
CORS_ORIGINS=https://$DOMAIN
TRUST_PROXY_LEVEL=1
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
EOF

success "Arquivo .env criado"

# ==========================================
# 8. CONFIGURAR PM2
# ==========================================

log "Configurando PM2..."

# Verificar se PM2 está instalado
if ! command -v pm2 &> /dev/null; then
    warning "PM2 não encontrado. Instalando..."
    sudo npm install -g pm2
fi

# Criar arquivo ecosystem
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'galaxy-panel',
    script: 'dist/index.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'development',
      PORT: 3000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
}
EOF

# Iniciar aplicação
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup

success "PM2 configurado"

# ==========================================
# 9. CRIAR DIRETÓRIOS NECESSÁRIOS
# ==========================================

log "Criando diretórios necessários..."
mkdir -p uploads/cms
mkdir -p uploads/badges
mkdir -p uploads/database-releases
mkdir -p logs

success "Diretórios criados"

# ==========================================
# 10. TESTAR APLICAÇÃO
# ==========================================

log "Testando aplicação..."

# Aguardar um pouco para a aplicação iniciar
sleep 5

# Testar health check
if curl -f http://localhost:3000/health > /dev/null 2>&1; then
    success "Aplicação está funcionando!"
else
    warning "Aplicação pode não estar respondendo. Verifique os logs:"
    echo "pm2 logs galaxy-panel"
fi

# ==========================================
# 11. INSTRUÇÕES FINAIS
# ==========================================

echo
echo "=================================================="
echo "🎉 GALAXY PANEL INSTALADO COM SUCESSO!"
echo "=================================================="
echo
echo "📋 PRÓXIMOS PASSOS:"
echo
echo "1. Configure o Nginx (reverse proxy):"
echo "   sudo cp nginx-panel-config.conf /etc/nginx/sites-available/galaxy-panel"
echo "   sudo ln -s /etc/nginx/sites-available/galaxy-panel /etc/nginx/sites-enabled/"
echo "   sudo nginx -t && sudo systemctl reload nginx"
echo
echo "2. Configure SSL:"
echo "   sudo certbot --nginx -d $DOMAIN"
echo
echo "3. Configure firewall:"
echo "   sudo ufw enable"
echo "   sudo ufw allow 80,443"
echo
echo "4. Acesse o painel:"
echo "   https://$DOMAIN"
echo
echo "📊 COMANDOS ÚTEIS:"
echo "• Status: pm2 status"
echo "• Logs: pm2 logs galaxy-panel"
echo "• Reiniciar: pm2 restart galaxy-panel"
echo "• Parar: pm2 stop galaxy-panel"
echo
echo "⚠️  IMPORTANTE: Guarde suas senhas em local seguro!"
echo "   JWT_SECRET: $JWT_SECRET"
echo "   DB_ROOT_PASSWORD: $GALAXY_ROOT_PASSWORD"
echo
echo "=================================================="

log "Setup concluído com sucesso! 🎉"
