# 🚀 **CONFIGURAÇÃO COMPLETA PARA PRODUÇÃO**

## 📋 **CHECKLIST DE CONFIGURAÇÃO**

### ✅ **1. CONFIGURAÇÃO DO AMBIENTE**

Crie o arquivo `.env` com as seguintes configurações:

```bash
# ==========================================
# GALAXY PANEL - CONFIGURAÇÃO DE PRODUÇÃO
# ==========================================

# CONFIGURAÇÃO DO SERVIDOR
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# CONFIGURAÇÃO DO BANCO DE DADOS
DB_HOST=localhost
DB_PORT=3306
DB_USER=galaxy
DB_PASSWORD=SUA_SENHA_FORTE_AQUI
DB_NAME=galaxy_panel
DB_CONNECTION_LIMIT=20

# USUÁRIO ROOT PARA ACESSO A TODOS OS BANCOS
DB_ROOT_USER=galaxy_root
DB_ROOT_PASSWORD=SUA_SENHA_ROOT_MUITO_FORTE

# JWT - GERE UMA CHAVE SEGURA!
JWT_SECRET=SUA_CHAVE_JWT_MUITO_LONGA_E_ALEATORIA_AQUI
JWT_EXPIRES_IN=24h
BCRYPT_ROUNDS=12

# HESTIA CP
HESTIA_HOST=localhost
HESTIA_PORT=8083
HESTIA_USERNAME=admin
HESTIA_PASSWORD=SENHA_ADMIN_HESTIA
HESTIA_PROTOCOL=https

# OUTRAS CONFIGURAÇÕES
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=52428800
LOG_LEVEL=warn
CORS_ORIGINS=https://seudominio.com
TRUST_PROXY_LEVEL=1
```

### ✅ **2. CONFIGURAÇÃO DO MYSQL**

Execute estes comandos no seu servidor MySQL:

```sql
-- Criar usuário do painel
CREATE USER 'galaxy'@'localhost' IDENTIFIED BY 'SUA_SENHA_FORTE';
GRANT ALL PRIVILEGES ON galaxy_panel.* TO 'galaxy'@'localhost';
FLUSH PRIVILEGES;

-- Criar usuário root para acesso a todos os bancos
CREATE USER 'galaxy_root'@'localhost' IDENTIFIED BY 'SUA_SENHA_ROOT_MUITO_FORTE';
GRANT ALL PRIVILEGES ON *.* TO 'galaxy_root'@'localhost' WITH GRANT OPTION;
FLUSH PRIVILEGES;

-- Criar banco do painel
CREATE DATABASE galaxy_panel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### ✅ **3. INSTALAÇÃO DAS DEPENDÊNCIAS**

```bash
cd backend
npm ci --production
npm run build
```

### ✅ **4. EXECUÇÃO DAS MIGRATIONS**

```bash
cd backend
npm run migrate
```

### ✅ **5. CONFIGURAÇÃO DO PM2 (OPCIONAL)**

```bash
cd backend
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
```

### ✅ **6. CONFIGURAÇÃO DO NGINX**

Crie o arquivo `/etc/nginx/sites-available/galaxy-panel`:

```nginx
server {
    listen 80;
    server_name seu-dominio.com www.seu-dominio.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Ative o site:
```bash
sudo ln -s /etc/nginx/sites-available/galaxy-panel /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### ✅ **7. CONFIGURAÇÃO SSL (LETS ENCRYPT)**

```bash
sudo certbot --nginx -d seu-dominio.com -d www.seu-dominio.com
```

### ✅ **8. CONFIGURAÇÃO DE FIREWALL**

```bash
sudo ufw enable
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 3306  # Apenas se necessário
sudo ufw allow 8083  # HestiaCP
```

### ✅ **9. BACKUP AUTOMÁTICO**

Configure um cron job para backup:

```bash
crontab -e

# Adicione esta linha para backup diário às 2:00
0 2 * * * /usr/bin/mysqldump -u galaxy_root -pSENHA galaxy_panel > /var/backups/galaxy_panel_$(date +\%Y\%m\%d).sql
```

### ✅ **10. MONITORAMENTO**

Configure logs e monitoramento:

```bash
# Verificar logs
pm2 logs galaxy-panel

# Status do serviço
pm2 status

# Health check
curl http://localhost:3000/health
```

## 🔐 **SEGURANÇA CRÍTICA**

### **SENHAS FORTES**
- Use geradores de senha para todas as credenciais
- Mínimo 20 caracteres com símbolos, números e letras
- Nunca use senhas padrão ou fáceis

### **JWT SECRET**
```bash
# Gere uma chave segura:
openssl rand -hex 64
```

### **PERMISSÕES DE ARQUIVOS**
```bash
# Configurar permissões corretas
sudo chown -R $USER:$USER /var/www/galaxy-panel
sudo chmod -R 755 /var/www/galaxy-panel
sudo chmod 600 .env  # Arquivo de configuração
```

## 🚨 **VERIFICAÇÕES PRÉ-PRODUÇÃO**

### **Testes a Executar:**

1. **✅ Conexão com banco de dados**
2. **✅ Autenticação JWT funcionando**
3. **✅ HestiaCP integrado**
4. **✅ Upload de arquivos**
5. **✅ Troca de domínios**
6. **✅ Reinicialização de databases**
7. **✅ Logs de auditoria**

### **Comandos de Verificação:**

```bash
# Testar build
npm run build

# Testar health check
curl http://localhost:3000/health

# Testar conexão com banco
mysql -u galaxy_root -p -e "SHOW DATABASES;"

# Verificar processos
pm2 status
pm2 logs
```

## 🎯 **OTIMIZAÇÕES DE PERFORMANCE**

### **Node.js para Produção:**
```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'galaxy-panel',
    script: 'dist/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
}
```

### **MySQL Otimizado:**
```ini
# /etc/mysql/mysql.conf.d/mysqld.cnf
[mysqld]
innodb_buffer_pool_size = 1G
innodb_log_file_size = 256M
max_connections = 200
query_cache_size = 256M
```

## 📞 **SUPORTE E MONITORAMENTO**

- Configure alertas para erros críticos
- Monitore uso de CPU/memória
- Faça backup regular dos dados
- Mantenha logs de auditoria ativos

---

## ✅ **STATUS FINAL**

Após seguir todos os passos acima, seu **Galaxy Panel** estará:

- ✅ **Produção-ready** com configurações seguras
- ✅ **Otimizado** para alta performance
- ✅ **Monitorado** com logs detalhados
- ✅ **Protegido** contra ataques comuns
- ✅ **Escalável** com PM2 cluster

**🎉 SISTEMA PRONTO PARA PRODUÇÃO!**
