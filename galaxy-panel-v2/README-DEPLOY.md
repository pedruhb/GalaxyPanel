# 🚀 GalaxyPanel v2 - Guia de Deploy e Desenvolvimento

## 📋 Visão Geral

Este guia explica como configurar, executar e fazer deploy do GalaxyPanel v2 em diferentes ambientes.

## 🛠️ Pré-requisitos

- **Node.js 18+**
- **npm 8+**
- **MySQL 8.0+** ou **Docker**
- **Redis** (opcional, mas recomendado)
- **Git**

### Opcional para produção:
- **PM2** - Gerenciador de processos
- **Docker** & **Docker Compose**
- **Nginx** - Servidor web

---

## 🚀 Instalação Rápida (Desenvolvimento)

### Método 1: Script Automático (Recomendado)

```bash
# 1. Clonar o repositório
git clone https://github.com/your-org/galaxy-panel-v2.git
cd galaxy-panel-v2

# 2. Executar configuração automática
node scripts/setup-dev.js

# 3. Iniciar desenvolvimento
npm run dev:full
```

### Método 2: Instalação Manual

```bash
# 1. Instalar dependências
npm run install:all

# 2. Configurar variáveis de ambiente
cp .env.example .env
cp backend/env.example backend/.env
cp frontend/env.example frontend/.env

# 3. Executar migrações
npm run migrate

# 4. Construir frontend
npm run build:frontend

# 5. Iniciar desenvolvimento
npm run start:dev
```

---

## 🐳 Docker (Recomendado para Produção)

### Desenvolvimento com Docker

```bash
# 1. Construir e iniciar serviços
docker-compose up -d

# 2. Ver logs
docker-compose logs -f

# 3. Executar migrações
docker-compose exec backend npm run migrate

# 4. Acessar aplicação
# Frontend: http://localhost:8080
# Backend API: http://localhost:3000
# Adminer (MySQL): http://localhost:8081
# Portainer: http://localhost:9000
```

### Produção com Docker

```bash
# 1. Configurar variáveis de ambiente
cp .env.example .env

# 2. Editar .env com suas configurações

# 3. Iniciar em produção
docker-compose -f docker-compose.yml up -d

# 4. Verificar health check
curl http://localhost/health
```

---

## 💻 Comandos de Desenvolvimento

```bash
# Instalar dependências
npm run install:all              # Instalar tudo
npm run install:backend         # Apenas backend
npm run install:frontend        # Apenas frontend

# Desenvolvimento
npm run dev:full                # Backend + Frontend simultâneo
npm run dev:backend             # Apenas backend
npm run dev:frontend            # Apenas frontend

# Build
npm run build                   # Construir tudo
npm run build:backend          # Apenas backend
npm run build:frontend         # Apenas frontend

# Testes
npm run test                    # Todos os testes
npm run test:backend           # Apenas backend
npm run test:frontend          # Apenas frontend

# Qualidade de código
npm run lint                    # Verificar código
npm run lint:backend           # Apenas backend
npm run lint:frontend          # Apenas frontend

# Banco de dados
npm run migrate                # Executar migrações
npm run migrate:rollback       # Reverter migração
npm run migrate:status         # Status das migrações

# Limpeza
npm run clean                  # Limpar node_modules
npm run clean:backend          # Apenas backend
npm run clean:frontend         # Apenas frontend
```

---

## 🏭 Produção

### Método 1: PM2 (Recomendado)

```bash
# 1. Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com configurações de produção

# 2. Construir aplicação
npm run build

# 3. Iniciar com PM2
npm run pm2:start

# 4. Verificar status
pm2 status

# 5. Ver logs
pm2 logs galaxy-backend
pm2 logs galaxy-frontend

# Comandos PM2
npm run pm2:restart            # Reiniciar
npm run pm2:stop               # Parar
npm run pm2:delete             # Remover
```

### Método 2: Systemd

```bash
# 1. Copiar arquivo de serviço
sudo cp galaxy-panel.service /etc/systemd/system/

# 2. Recarregar systemd
sudo systemctl daemon-reload

# 3. Iniciar serviço
sudo systemctl start galaxy-panel

# 4. Habilitar auto-início
sudo systemctl enable galaxy-panel

# 5. Verificar status
sudo systemctl status galaxy-panel

# 6. Ver logs
sudo journalctl -u galaxy-panel -f
```

### Método 3: Docker Produção

```bash
# 1. Construir imagens otimizadas
docker build -t galaxy-panel-backend ./backend
docker build -t galaxy-panel-frontend ./frontend

# 2. Executar containers
docker run -d --name galaxy-backend -p 3000:3000 galaxy-panel-backend
docker run -d --name galaxy-frontend -p 8080:80 galaxy-panel-frontend

# 3. Ou usar docker-compose.prod.yml
docker-compose -f docker-compose.prod.yml up -d
```

---

## 🌐 Configuração do Nginx (Proxy Reverso)

### Arquivo de configuração: `/etc/nginx/sites-available/galaxy-panel`

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Logs
    access_log /var/log/nginx/galaxy-panel.access.log;
    error_log /var/log/nginx/galaxy-panel.error.log;

    # Proxy para frontend/backend
    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Cache para arquivos estáticos
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # API específica
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:3000/health;
        access_log off;
    }
}
```

```bash
# Habilitar site
sudo ln -s /etc/nginx/sites-available/galaxy-panel /etc/nginx/sites-enabled/

# Testar configuração
sudo nginx -t

# Recarregar nginx
sudo systemctl reload nginx
```

---

## 🔒 Configuração SSL/HTTPS

### Usando Let's Encrypt (Certbot)

```bash
# 1. Instalar certbot
sudo apt install certbot python3-certbot-nginx

# 2. Gerar certificado
sudo certbot --nginx -d your-domain.com

# 3. Verificar renovação automática
sudo certbot renew --dry-run
```

### Manual (com arquivos existentes)

```bash
# 1. Copiar certificados
sudo cp your-cert.crt /etc/ssl/certs/
sudo cp your-key.key /etc/ssl/private/

# 2. Configurar nginx para HTTPS
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/ssl/certs/your-cert.crt;
    ssl_certificate_key /etc/ssl/private/your-key.key;

    # ... resto da configuração
}
```

---

## 📊 Monitoramento e Logs

### PM2 Monitoring

```bash
# Dashboard web
pm2 monit

# Logs em tempo real
pm2 logs --lines 100

# Métricas detalhadas
pm2 show galaxy-backend
```

### Aplicação

Acesse `/health` para verificar saúde da aplicação:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "version": "2.0.0",
  "environment": "production"
}
```

### Logs da Aplicação

```bash
# Backend logs
tail -f logs/backend.log

# Frontend logs
tail -f logs/frontend.log

# Nginx logs
tail -f /var/log/nginx/galaxy-panel.access.log
tail -f /var/log/nginx/galaxy-panel.error.log
```

---

## 🔄 Backup e Recuperação

### Backup Automático

```bash
# Ver status dos backups
npm run migrate:status

# Executar backup manual
curl -X POST http://localhost:3000/api/admin/backups \
  -H "Authorization: Bearer YOUR_TOKEN"

# Listar backups
curl http://localhost:3000/api/admin/backups \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Restauração

```bash
# Restaurar backup específico
curl -X POST http://localhost:3000/api/admin/backups/{id}/restore \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🚨 Troubleshooting

### Problemas Comuns

#### Erro de Conexão com Banco

```bash
# Verificar se MySQL está rodando
sudo systemctl status mysql

# Verificar credenciais
mysql -u galaxypanel -p galaxypanel

# Resetar senha (se necessário)
ALTER USER 'galaxypanel'@'localhost' IDENTIFIED BY 'nova_senha';
```

#### Porta Já em Uso

```bash
# Verificar processos usando portas
sudo lsof -i :3000
sudo lsof -i :8080

# Matar processo
sudo kill -9 PID
```

#### PM2 Não Inicia

```bash
# Limpar cache do PM2
pm2 kill
pm2 start ecosystem.config.js
```

#### Frontend Não Carrega

```bash
# Verificar build
npm run build:frontend

# Verificar arquivos estáticos
ls -la frontend/dist/

# Verificar nginx
sudo nginx -t
sudo systemctl reload nginx
```

---

## 📈 Escalabilidade

### Load Balancer (Nginx)

```nginx
upstream galaxy_backend {
    server 127.0.0.1:3000;
    server 127.0.0.1:3001;
    server 127.0.0.1:3002;
}

server {
    location /api/ {
        proxy_pass http://galaxy_backend;
    }
}
```

### Múltiplas Instâncias

```bash
# PM2 com cluster
pm2 start ecosystem.config.js -i max

# Ou especificar número
pm2 start ecosystem.config.js -i 4
```

---

## 🔐 Segurança

### Checklist de Produção

- [ ] ✅ Variáveis de ambiente configuradas
- [ ] ✅ JWT_SECRET forte (64+ caracteres)
- [ ] ✅ HTTPS habilitado
- [ ] ✅ Firewall configurado
- [ ] ✅ Backups automáticos
- [ ] ✅ Logs monitorados
- [ ] ✅ Rate limiting ativo
- [ ] ✅ Headers de segurança
- [ ] ✅ Dependências atualizadas

### Auditoria de Segurança

```bash
# Verificar vulnerabilidades
npm audit

# Atualizar dependências
npm update

# Verificar portas abertas
sudo netstat -tlnp | grep :3000
sudo netstat -tlnp | grep :8080
```

---

## 📞 Suporte

### Logs para Debug

```bash
# Coletar informações do sistema
npm run pm2:logs > debug.log 2>&1
dmesg | tail -50 >> debug.log
df -h >> debug.log
free -h >> debug.log
```

### Issues no GitHub

1. **Título descritivo**
2. **Passos para reproduzir**
3. **Logs relevantes**
4. **Configuração do ambiente**
5. **Versões das dependências**

---

## 🎯 Próximos Passos

1. **Configurar domínio** e DNS
2. **Habilitar HTTPS** com Let's Encrypt
3. **Configurar backups** automáticos
4. **Monitorar logs** regularmente
5. **Atualizar dependências** mensalmente
6. **Fazer backup** antes de atualizações

---

**🚀 GalaxyPanel v2 está pronto para produção!**

Para mais informações, consulte a documentação completa em `/docs` ou abra uma issue no GitHub.
