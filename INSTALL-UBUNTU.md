# Guia Completo de Instalação - Ubuntu 22.04

Este guia fornece um passo a passo completo para instalar e configurar o GalaxyPanel v2 em um servidor Ubuntu 22.04, incluindo HestiaCP, ClamAV e todas as dependências necessárias.

## 📋 Pré-requisitos

- **Servidor**: Ubuntu 22.04 LTS (recomendado)
- **CPU**: Pelo menos 2 núcleos
- **RAM**: Mínimo 4GB (recomendado 8GB+)
- **Disco**: Mínimo 50GB SSD
- **Rede**: IP dedicado com acesso root

## 🚀 Passo 1: Preparação do Sistema

### 1.1 Atualizar o sistema
```bash
# Atualizar lista de pacotes
sudo apt update

# Atualizar todos os pacotes
sudo apt upgrade -y

# Instalar utilitários essenciais
sudo apt install -y curl wget git htop ufw fail2ban
```

### 1.2 Configurar firewall básico
```bash
# Habilitar UFW
sudo ufw enable

# Permitir SSH (porta padrão 22)
sudo ufw allow ssh

# Permitir HTTP e HTTPS
sudo ufw allow 80
sudo ufw allow 443

# Verificar status
sudo ufw status
```

### 1.3 Configurar hostname
```bash
# Substitua 'seu-servidor.com' pelo seu domínio
sudo hostnamectl set-hostname seu-servidor.com

# Editar /etc/hosts
sudo nano /etc/hosts
# Adicione: 127.0.0.1 seu-servidor.com
```

## 🏠 Passo 2: Instalação do HestiaCP

### 2.1 Download e instalação
```bash
# Baixar script de instalação
wget https://raw.githubusercontent.com/hestiacp/hestiacp/release/install/hst-install.sh

# Dar permissões de execução
chmod +x hst-install.sh

# Executar instalação com opções personalizadas
# -f: Instalar com configurações padrão
# -y: Responder sim para todas as perguntas
# --port: Porta do painel administrativo (8083 é padrão)
# --hostname: Hostname do servidor
./hst-install.sh -f -y --hostname seu-servidor.com --email admin@seu-servidor.com
```

### 2.2 Verificar instalação
```bash
# Verificar status do HestiaCP
sudo systemctl status hestia

# Acessar painel em: https://seu-servidor.com:8083
# Credenciais padrão estarão no arquivo /usr/local/hestia/conf/defaults/hestia.conf
```

### 2.3 Configurar HestiaCP para GalaxyPanel

```bash
# Criar usuário para o painel
sudo /usr/local/hestia/bin/v-add-user admin admin@seu-servidor.com P@ssw0rd123

# Criar domínio principal
sudo /usr/local/hestia/bin/v-add-domain admin seu-servidor.com

# Criar banco de dados MySQL para o painel
sudo /usr/local/hestia/bin/v-add-database admin galaxydb galaxydbuser P@ssw0rd123 mysql

# Instalar PHP 8.1+ se necessário
sudo /usr/local/hestia/bin/v-add-web-php admin seu-servidor.com 8.1
```

## 🛡️ Passo 3: Instalação e Configuração do ClamAV

### 3.1 Instalar ClamAV
```bash
# Instalar ClamAV e daemon
sudo apt install -y clamav clamav-daemon clamav-freshclam

# Parar serviços para atualização
sudo systemctl stop clamav-daemon
sudo systemctl stop clamav-freshclam
```

### 3.2 Atualizar banco de dados de vírus
```bash
# Atualizar definições de vírus
sudo freshclam

# Verificar atualização
clamscan --version
```

### 3.3 Configurar ClamAV Daemon
```bash
# Backup da configuração original
sudo cp /etc/clamav/clamd.conf /etc/clamav/clamd.conf.backup

# Editar configuração do daemon
sudo nano /etc/clamav/clamd.conf

# Descomente e ajuste as seguintes linhas:
# LogFile /var/log/clamav/clamav.log
# LogTime yes
# ExtendedDetectionInfo yes
# TCPSocket 3310
# TCPAddr 127.0.0.1
# MaxThreads 10
# MaxScanSize 100M
# MaxFileSize 25M
# MaxRecursion 16
# ReadTimeout 180
```

### 3.4 Configurar Freshclam
```bash
# Backup da configuração
sudo cp /etc/clamav/freshclam.conf /etc/clamav/freshclam.conf.backup

# Editar configuração
sudo nano /etc/clamav/freshclam.conf

# Descomente e ajuste:
# DatabaseMirror database.clamav.net
# ScriptedUpdates yes
# CompressLocalDatabase yes
```

### 3.5 Configurar permissões e iniciar serviços
```bash
# Configurar permissões
sudo chown -R clamav:clamav /var/log/clamav
sudo chown -R clamav:clamav /var/lib/clamav

# Iniciar serviços
sudo systemctl enable clamav-daemon
sudo systemctl start clamav-daemon
sudo systemctl enable clamav-freshclam
sudo systemctl start clamav-freshclam

# Verificar status
sudo systemctl status clamav-daemon
sudo systemctl status clamav-freshclam
```

### 3.6 Testar ClamAV
```bash
# Teste básico
clamdscan --version

# Teste de conexão
echo "PING" | nc -q 1 localhost 3310

# Criar arquivo de teste com vírus falso para teste
echo "X5O!P%@AP[4\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*" > /tmp/eicar.txt

# Escanear arquivo de teste
clamdscan /tmp/eicar.txt

# Limpar arquivo de teste
rm /tmp/eicar.txt
```

## 🔧 Passo 4: Instalação do Node.js e Dependências

### 4.1 Instalar Node.js 18+
```bash
# Instalar Node.js usando NodeSource
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verificar instalação
node --version
npm --version
```

### 4.2 Instalar PM2 para gerenciamento de processos
```bash
# Instalar PM2 globalmente
sudo npm install -g pm2

# Verificar instalação
pm2 --version
```

### 4.3 Instalar dependências do sistema
```bash
# Instalar dependências necessárias
sudo apt install -y build-essential python3-dev libssl-dev libffi-dev python3-pip

# Para suporte SSH/SCP
sudo apt install -y openssh-client openssh-server

# Para manipulação de arquivos
sudo apt install -y unzip zip

# Para monitoramento
sudo apt install -y htop iotop sysstat
```

## 📥 Passo 5: Download e Configuração do GalaxyPanel

### 5.1 Clonar repositório
```bash
# Criar diretório para a aplicação
sudo mkdir -p /opt/galaxy-panel
sudo chown -R $USER:$USER /opt/galaxy-panel

# Navegar para o diretório
cd /opt/galaxy-panel

# Clonar repositório (substitua pela URL correta)
git clone https://github.com/seu-usuario/galaxy-panel-v2.git .

# Se for um arquivo ZIP, extraia:
# unzip galaxy-panel-v2.zip
```

### 5.2 Instalar dependências
```bash
# Instalar dependências do projeto raiz
npm install

# Instalar dependências do backend
cd backend
npm install
cd ..

# Instalar dependências do frontend
cd frontend
npm install
cd ..
```

### 5.3 Configurar variáveis de ambiente

#### Backend (.env)
```bash
cd backend

# Copiar arquivo de exemplo
cp .env.example .env

# Editar configurações
nano .env

# Configurações essenciais:
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=galaxydbuser
DB_PASSWORD=P@ssw0rd123
DB_NAME=galaxydb

# JWT
JWT_SECRET=sua-chave-secreta-muito-segura-aqui

# HestiaCP
HESTIA_HOST=localhost
HESTIA_PORT=8083
HESTIA_ADMIN=admin
HESTIA_PASSWORD=P@ssw0rd123

# ClamAV (para verificação de vírus)
CLAMAV_SOCKET=/var/run/clamav/clamd.ctl
CLAMAV_HOST=localhost
CLAMAV_PORT=3310

# Upload de plugins
PLUGINS_DIR=./plugins
MAX_PLUGIN_SIZE=52428800
PLUGIN_SECURITY_MAX_FILE_SIZE=52428800
PLUGIN_SECURITY_ENABLE_VIRUS_SCAN=true

# Outras configurações...
```

#### Frontend (.env)
```bash
cd ../frontend

# Copiar arquivo de exemplo
cp .env.example .env

# Configurar API
echo "VITE_API_BASE_URL=http://localhost:3000/api" > .env
```

### 5.4 Executar migrações do banco
```bash
cd ../backend

# Executar migrações
npm run migrate

# Verificar status
npm run migrate:status
```

### 5.5 Construir aplicação
```bash
# Construir backend
npm run build

# Construir frontend
cd ../frontend
npm run build
cd ..
```

## 🌐 Passo 6: Configuração do Nginx

### 6.1 Instalar Nginx
```bash
# HestiaCP geralmente já instala Nginx, mas vamos verificar
sudo apt install -y nginx

# Verificar status
sudo systemctl status nginx
```

### 6.2 Configurar site para o painel
```bash
# Copiar configuração do Nginx
sudo cp nginx.conf /etc/nginx/sites-available/galaxy-panel

# Editar configuração
sudo nano /etc/nginx/sites-available/galaxy-panel

# Conteúdo básico (ajuste conforme necessário):
server {
    listen 80;
    server_name seu-servidor.com www.seu-servidor.com;

    # Redirecionar para HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name seu-servidor.com www.seu-servidor.com;

    # SSL (você precisará configurar certificados SSL)
    ssl_certificate /etc/ssl/certs/ssl-cert-snakeoil.pem;
    ssl_certificate_key /etc/ssl/private/ssl-cert-snakeoil.key;

    # Raiz do frontend
    root /opt/galaxy-panel/frontend/dist;
    index index.html;

    # API Backend
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Arquivos estáticos
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Segurança adicional
    include /opt/galaxy-panel/security.conf;
}
```

### 6.3 Habilitar site
```bash
# Criar link simbólico
sudo ln -s /etc/nginx/sites-available/galaxy-panel /etc/nginx/sites-enabled/

# Remover configuração padrão se existir
sudo rm -f /etc/nginx/sites-enabled/default

# Testar configuração
sudo nginx -t

# Reiniciar Nginx
sudo systemctl restart nginx
```

## 🚀 Passo 7: Iniciar Serviços

### 7.1 Configurar systemd para GalaxyPanel
```bash
# Copiar arquivo de serviço
sudo cp galaxypanel.service /etc/systemd/system/

# Recarregar systemd
sudo systemctl daemon-reload

# Habilitar serviço
sudo systemctl enable galaxypanel

# Iniciar serviço
sudo systemctl start galaxypanel

# Verificar status
sudo systemctl status galaxypanel
```

### 7.2 Ou usar PM2
```bash
# Usar configuração PM2
pm2 start ecosystem.config.js

# Salvar configuração PM2
pm2 save

# Configurar inicialização automática
pm2 startup
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u $USER --hp $HOME
```

## 🔐 Passo 8: Configurações de Segurança Finais

### 8.1 Configurar SSL/TLS
```bash
# Usar Let's Encrypt (se disponível)
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d seu-servidor.com -d www.seu-servidor.com
```

### 8.2 Configurar Fail2Ban
```bash
# Fail2Ban geralmente já está instalado
# Configurar jail para proteger o painel
sudo nano /etc/fail2ban/jail.local

# Adicionar:
[hestia]
enabled = true
port = 8083
filter = hestia
logpath = /usr/local/hestia/log/auth.log
maxretry = 3
bantime = 3600

# Reiniciar Fail2Ban
sudo systemctl restart fail2ban
```

### 8.3 Configurar backups automáticos
```bash
# Criar script de backup
sudo nano /opt/galaxy-panel/backup.sh

# Conteúdo do script:
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/opt/backups/galaxy-panel"
DB_NAME="galaxydb"
DB_USER="galaxydbuser"
DB_PASS="P@ssw0rd123"

mkdir -p $BACKUP_DIR

# Backup do banco de dados
mysqldump -u $DB_USER -p$DB_PASS $DB_NAME > $BACKUP_DIR/db_$DATE.sql

# Backup dos arquivos
tar -czf $BACKUP_DIR/files_$DATE.tar.gz /opt/galaxy-panel

# Limpar backups antigos (manter últimos 7 dias)
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete

echo "Backup concluído: $DATE"

# Tornar executável
sudo chmod +x /opt/galaxy-panel/backup.sh

# Adicionar ao crontab para execução diária às 2:00 AM
crontab -e
# Adicionar: 0 2 * * * /opt/galaxy-panel/backup.sh
```

## 🔍 Passo 9: Verificação Final

### 9.1 Verificar serviços
```bash
# Verificar todos os serviços
sudo systemctl status galaxypanel nginx clamav-daemon mysql

# Verificar portas abertas
sudo netstat -tlnp | grep -E '(3000|80|443|8083|3310)'

# Verificar logs
sudo journalctl -u galaxypanel -f
```

### 9.2 Testar aplicação
```bash
# Testar API
curl http://localhost:3000/health

# Testar frontend
curl http://localhost

# Testar painel HestiaCP
curl https://seu-servidor.com:8083
```

### 9.3 Verificar ClamAV
```bash
# Status do ClamAV
sudo systemctl status clamav-daemon

# Teste rápido
clamdscan --ping
```

## 📋 Comandos Úteis para Manutenção

### Monitoramento
```bash
# Ver logs do painel
pm2 logs galaxypanel-backend
pm2 logs galaxypanel-frontend

# Monitor de processos
pm2 monit

# Status dos serviços
sudo systemctl status galaxypanel nginx clamav-daemon

# Uso de recursos
htop
```

### Atualização
```bash
# Atualizar GalaxyPanel
cd /opt/galaxy-panel
git pull
npm run install:all
npm run build
pm2 restart all

# Atualizar ClamAV
sudo freshclam

# Atualizar sistema
sudo apt update && sudo apt upgrade -y
```

### Backup e Restauração
```bash
# Backup manual
/opt/galaxy-panel/backup.sh

# Restauração do banco
mysql -u galaxydbuser -p galaxydb < backup.sql

# Restauração de arquivos
tar -xzf backup.tar.gz -C /
```

## 🔧 Solução de Problemas

### Problema: Serviço não inicia
```bash
# Verificar logs
sudo journalctl -u galaxypanel -n 50

# Verificar configuração
sudo systemctl status galaxypanel

# Reiniciar manualmente
cd /opt/galaxy-panel/backend
npm start
```

### Problema: Erro de conexão com banco
```bash
# Verificar MySQL
sudo systemctl status mysql

# Testar conexão
mysql -u galaxydbuser -p galaxydb -e "SELECT 1"

# Verificar variáveis de ambiente
cd /opt/galaxy-panel/backend
cat .env
```

### Problema: ClamAV não funciona
```bash
# Verificar socket
ls -la /var/run/clamav/

# Testar conexão
echo "PING" | nc -U /var/run/clamav/clamd.ctl

# Reiniciar serviço
sudo systemctl restart clamav-daemon
```

## 📞 Suporte

Para suporte adicional:
1. Verifique os logs em `/var/log/galaxy-panel/`
2. Consulte a documentação em `docs/`
3. Abra uma issue no repositório GitHub

## ✅ Checklist de Instalação

- [ ] Sistema Ubuntu 22.04 atualizado
- [ ] HestiaCP instalado e configurado
- [ ] ClamAV instalado e funcionando
- [ ] Node.js 18+ instalado
- [ ] PM2 instalado
- [ ] GalaxyPanel clonado e configurado
- [ ] Banco de dados criado e migrado
- [ ] Frontend e backend construídos
- [ ] Nginx configurado
- [ ] SSL configurado
- [ ] Serviços iniciados e funcionando
- [ ] Backups automáticos configurados
- [ ] Segurança configurada (Firewall, Fail2Ban)

🎉 **Instalação concluída!** O GalaxyPanel v2 está pronto para uso em `https://seu-servidor.com`
