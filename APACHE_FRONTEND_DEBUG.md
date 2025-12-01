# 🔧 Debug: Frontend Apache + Backend API

## 📋 Problema Identificado

O `.htaccess` do frontend estava redirecionando **todas** as requisições para `proxy.php`, causando Bad Gateway porque o script não existia.

## ✅ Solução Aplicada

### **Arquivo `.htaccess` Corrigido:**

**ANTES (problema):**
```apache
# Redirecionava TUDO para proxy.php
RewriteRule ^(.*)$ proxy.php [L,QSA]
```

**DEPOIS (correto):**
```apache
# Só redireciona para SPA fallback
RewriteRule . /index.html [L]
```

## 🔍 Verificações Adicionais

### **1. Verificar Módulos Apache:**
```bash
# Verificar se os módulos necessários estão ativos
apachectl -M | grep -E "(rewrite|headers|ssl)"
```

### **2. Verificar Permissões:**
```bash
# Verificar se o diretório do frontend tem permissões corretas
ls -la /caminho/para/frontend/dist/

# Verificar se o Apache pode ler os arquivos
sudo -u www-data ls /caminho/para/frontend/dist/
```

### **3. Verificar Logs do Apache:**
```bash
# Logs de erro
tail -f /var/log/apache2/error.log

# Logs de acesso
tail -f /var/log/apache2/access.log
```

### **4. Testar Requisições Diretas:**

#### **Teste Frontend:**
```bash
curl -I https://panel.galaxyservers.com.br/
# Deve retornar 200 OK
```

#### **Teste API:**
```bash
curl -H "Origin: https://panel.galaxyservers.com.br" \
     -H "Access-Control-Request-Method: POST" \
     -X OPTIONS \
     https://api.galaxyservers.com.br/auth/login
# Deve retornar headers CORS
```

#### **Teste Login:**
```bash
curl -X POST https://api.galaxyservers.com.br/auth/login \
  -H "Content-Type: application/json" \
  -H "Origin: https://panel.galaxyservers.com.br" \
  -d '{"username":"test","password":"test"}'
# Deve retornar erro de autenticação (não Bad Gateway)
```

## 🚀 Fluxo Correto Agora:

1. **Frontend** (`https://panel.galaxyservers.com.br`) → Apache serve arquivos estáticos
2. **API Calls** → Axios usa `https://api.galaxyservers.com.br` como baseURL
3. **API Subdomain** → Nginx proxy redireciona para `localhost:5173`
4. **Backend** → Processa requisições normalmente

## ⚠️ Possíveis Problemas Restantes:

### **Headers CORS no Apache:**
Se ainda houver problemas de CORS, adicione headers no `.htaccess`:

```apache
# Adicionar no .htaccess do frontend
<IfModule mod_headers.c>
  Header always set Access-Control-Allow-Origin "https://api.galaxyservers.com.br"
  Header always set Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS"
  Header always set Access-Control-Allow-Headers "Content-Type, Authorization"
  Header always set Access-Control-Allow-Credentials "true"
</IfModule>
```

### **Configuração do VirtualHost:**
Verifique se o VirtualHost do Apache para `panel.galaxyservers.com.br` está correto:

```apache
<VirtualHost *:80>
    ServerName panel.galaxyservers.com.br
    DocumentRoot /caminho/para/frontend/dist

    <Directory "/caminho/para/frontend/dist">
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>
```

## 🎯 Teste Final:

1. **Acesse** `https://panel.galaxyservers.com.br`
2. **Abra DevTools** (F12)
3. **Tente fazer login**
4. **Verifique Network tab** para ver se as requisições vão para `api.galaxyservers.com.br`

Se ainda der Bad Gateway, verifique os logs do Apache e do backend para identificar onde está falhando.
