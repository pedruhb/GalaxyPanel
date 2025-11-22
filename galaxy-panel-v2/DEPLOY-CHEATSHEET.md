# 🚀 GalaxyPanel v2 - Cheatsheet de Comandos

## 📋 Comandos Rápidos

### Instalação
```bash
# Configuração automática (recomendado)
node scripts/setup-dev.js

# Ou manual
npm run install:all
npm run migrate
npm run build:frontend
```

### Desenvolvimento
```bash
# Tudo de uma vez
npm run dev:full

# Separadamente
npm run dev:backend   # Backend: http://localhost:3000
npm run dev:frontend  # Frontend: http://localhost:5173
```

### Produção
```bash
# Docker (recomendado)
docker-compose up -d
npm run docker:logs

# PM2
npm run build
npm run pm2:start
npm run pm2:logs

# Verificar saúde
npm run health
```

---

## 🛠️ Comandos por Categoria

### 📦 Instalação & Setup
```bash
npm run install:all              # Instalar tudo
npm run install:backend         # Apenas backend
npm run install:frontend        # Apenas frontend
npm run setup                   # Setup completo + migrações
npm run setup:dev               # Setup + build frontend
```

### 🚀 Desenvolvimento
```bash
npm run dev:full                # Backend + Frontend simultâneo
npm run dev:backend             # Apenas backend (porta 3000)
npm run dev:frontend            # Apenas frontend (porta 5173)
npm run start:dev               # Mesmo que dev:full
```

### 🏗️ Build & Compilação
```bash
npm run build                   # Build completo
npm run build:backend          # Apenas backend
npm run build:frontend         # Apenas frontend
npm run start:prod             # Build + servir produção
```

### 🗄️ Banco de Dados
```bash
npm run migrate                # Executar migrações
npm run migrate:rollback       # Reverter última migração
npm run migrate:status         # Status das migrações
npm run db:seed                # Popular banco com dados iniciais
```

### 🧪 Testes & Qualidade
```bash
npm run test                   # Todos os testes
npm run test:backend           # Apenas backend
npm run test:frontend          # Apenas frontend
npm run lint                   # Verificar código
npm run lint:backend           # Lint backend
npm run lint:frontend          # Lint frontend
```

### 🐳 Docker
```bash
npm run docker:build           # Construir containers
npm run docker:up              # Iniciar serviços
npm run docker:down            # Parar serviços
npm run docker:logs            # Ver logs em tempo real
```

### 📊 PM2 (Produção)
```bash
npm run pm2:start              # Iniciar aplicação
npm run pm2:stop               # Parar aplicação
npm run pm2:restart            # Reiniciar aplicação
npm run pm2:delete             # Remover da gestão PM2
```

### 🔍 Monitoramento
```bash
npm run health                 # Health check completo
curl http://localhost/health   # Status da aplicação
curl http://localhost/metrics  # Métricas detalhadas
```

### 🧹 Limpeza
```bash
npm run clean                  # Limpar caches
npm run clean:backend          # Limpar backend
npm run clean:frontend         # Limpar frontend
make clean-all                 # Limpeza total
```

---

## 🐧 Comandos Linux/Produção

### Systemd (Ubuntu/Debian)
```bash
# Copiar serviço
sudo cp galaxy-panel.service /etc/systemd/system/

# Recarregar e iniciar
sudo systemctl daemon-reload
sudo systemctl start galaxy-panel
sudo systemctl enable galaxy-panel

# Status e logs
sudo systemctl status galaxy-panel
sudo journalctl -u galaxy-panel -f
```

### Nginx + SSL
```bash
# Instalar nginx
sudo apt install nginx

# Configurar SSL com Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d seu-dominio.com

# Testar configuração
sudo nginx -t
sudo systemctl reload nginx
```

### Firewall (UFW)
```bash
# Permitir portas necessárias
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 22

# Ativar firewall
sudo ufw enable
```

---

## 🔧 Troubleshooting Rápido

### Problemas Comuns

#### "Porta já em uso"
```bash
# Verificar processos
sudo lsof -i :3000
sudo lsof -i :8080

# Matar processo
sudo kill -9 PID_AQUI
```

#### "Erro de conexão com banco"
```bash
# Verificar MySQL
sudo systemctl status mysql

# Resetar senha se necessário
mysql -u root -p
ALTER USER 'galaxypanel'@'localhost' IDENTIFIED BY 'nova_senha';
```

#### "Frontend não carrega"
```bash
# Verificar build
npm run build:frontend
ls -la frontend/dist/

# Verificar nginx
sudo nginx -t
sudo systemctl reload nginx
```

#### "PM2 não inicia"
```bash
# Limpar PM2
pm2 kill
pm2 start ecosystem.config.js

# Verificar logs
pm2 logs --lines 50
```

---

## 📊 Monitoramento em Produção

### Logs em Tempo Real
```bash
# PM2 logs
pm2 logs galaxy-backend --lines 100 -f
pm2 logs galaxy-frontend --lines 100 -f

# Nginx logs
tail -f /var/log/nginx/galaxy-panel.access.log
tail -f /var/log/nginx/galaxy-panel.error.log

# Aplicação logs
tail -f logs/backend.log
tail -f logs/frontend.log
```

### Métricas da Aplicação
```bash
# Health check
curl http://localhost/health

# Métricas detalhadas
curl http://localhost/metrics

# Status PM2
pm2 monit
pm2 show galaxy-backend
```

### Backup e Restauração
```bash
# Backup manual
curl -X POST http://localhost:3000/api/admin/backups \
  -H "Authorization: Bearer SEU_TOKEN"

# Listar backups
curl http://localhost:3000/api/admin/backups \
  -H "Authorization: Bearer SEU_TOKEN"

# Restaurar backup
curl -X POST http://localhost:3000/api/admin/backups/ID/restore \
  -H "Authorization: Bearer SEU_TOKEN"
```

---

## 🎯 Fluxos de Deploy

### Desenvolvimento Local
```bash
make setup        # Configuração inicial
make dev         # Iniciar desenvolvimento
# Código em: http://localhost:5173
```

### Produção com Docker
```bash
make docker-build  # Construir
make docker-up     # Deploy
make docker-logs   # Monitorar
```

### Produção com PM2
```bash
make build         # Build
make pm2-start     # Deploy
make pm2-logs      # Monitorar
```

---

## 🚨 Emergências

### Aplicação Travou
```bash
# Reiniciar serviços
make pm2-restart

# Ou com Docker
make docker-down
make docker-up
```

### Banco Corrompido
```bash
# Backup do que restou
mysqldump galaxypanel > emergency_backup.sql

# Restaurar último backup
# [Use o painel admin para restaurar backup automático]
```

### Disco Cheio
```bash
# Verificar uso
df -h

# Limpar logs antigos
make clean

# Limpar backups antigos (manualmente)
find backups/ -type f -mtime +30 -delete
```

---

## 📞 Suporte

**Para problemas específicos:**

1. Execute `npm run health` para diagnóstico
2. Colete logs: `npm run logs`
3. Verifique status: `make status`
4. Abra issue no GitHub com informações

**Informações úteis para suporte:**
- Output de `npm run health`
- Logs recentes
- Configuração do ambiente
- Versões das dependências

---

## 🎉 Checklist Pós-Deploy

- [ ] ✅ Aplicação responde em produção
- [ ] ✅ Banco conectado e populado
- [ ] ✅ Frontend carregando corretamente
- [ ] ✅ SSL/HTTPS funcionando
- [ ] ✅ Backups automáticos configurados
- [ ] ✅ Logs sendo coletados
- [ ] ✅ Monitoramento ativo
- [ ] ✅ Firewall configurado
- [ ] ✅ Domínio apontando corretamente

---

**🎯 GalaxyPanel v2 está pronto para uso!**

Para documentação completa, consulte `README-DEPLOY.md`
