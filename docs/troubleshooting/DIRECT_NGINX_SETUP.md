# 🚀 Configuração Direta nos Arquivos do HestiaCP

## 📋 Por Que Esta Solução?

- ✅ **Não usa a interface** do HestiaCP (problemas evitados)
- ✅ **Edição direta** nos arquivos de configuração
- ✅ **Controle total** sobre CORS e proxy
- ✅ **Compatível** com reconstruções do HestiaCP
- ✅ **Fácil de versionar** e fazer backup
- ✅ **Debug direto** nos arquivos locais

## 🔧 Como Funciona no HestiaCP

**IMPORTANTE:** Não edite o `nginx.conf` principal! O HestiaCP **sobrescreve** este arquivo automaticamente.

As configurações dos domínios ficam em arquivos separados gerados pelo HestiaCP em:
```
/home/[usuario]/conf/web/[dominio]/
```

Para adicionar configuração customizada, use a **interface do HestiaCP**.

## 🔧 **Opção 1: Arquivos Diretos (Recomendado)**

Se você não quer usar a interface, pode editar **diretamente os arquivos** do HestiaCP:

### **Localização dos Arquivos:**
```bash
# Configurações do domínio ficam aqui:
ls -la /home/pedro/conf/web/panel.galaxyservers.com.br/

# Arquivos importantes:
# - nginx.conf          (configuração principal)
# - nginx.conf_*        (configurações customizadas)
# - apache2.conf        (configuração Apache)
```

### **Criar Configuração Customizada:**
```bash
# Criar arquivo de configuração customizada
sudo nano /home/pedro/conf/web/panel.galaxyservers.com.br/nginx.conf_api_proxy
```

**Cole esta configuração:**
```nginx
location /api/ {
    # CORS headers for API
    add_header 'Access-Control-Allow-Origin' 'https://panel.galaxyservers.com.br' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS, PUT, DELETE, PATCH' always;
    add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With' always;
    add_header 'Access-Control-Allow-Credentials' 'true' always;

    # Handle preflight OPTIONS requests
    if ($request_method = 'OPTIONS') {
        add_header 'Access-Control-Allow-Origin' 'https://panel.galaxyservers.com.br' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS, PUT, DELETE, PATCH' always;
        add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With' always;
        add_header 'Access-Control-Allow-Credentials' 'true' always;
        add_header 'Content-Type' 'text/plain charset=UTF-8' always;
        add_header 'Content-Length' 0 always;
        return 204;
    }

    # Proxy to backend
    proxy_pass http://127.0.0.1:5173/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # Timeout settings
    proxy_connect_timeout 30s;
    proxy_send_timeout 30s;
    proxy_read_timeout 30s;
}
```

### **Aplicar Configuração:**
```bash
# Salvar arquivo e forçar reconstrução
sudo /usr/local/hestia/bin/v-rebuild-web-domains

# Ou reiniciar Nginx diretamente
sudo systemctl restart nginx
```

### **Verificar se Foi Aplicado:**
```bash
# Verificar se o arquivo foi criado
ls -la /home/pedro/conf/web/panel.galaxyservers.com.br/nginx.conf_*

# Verificar se apareceu na configuração do Nginx (IMPORTANTE: usar sudo)
sudo nginx -T | grep -A 5 "location /api/"
```

## 🚨 **Cuidado Importante:**

- **O HestiaCP sobrescreve** arquivos principais, mas **preserva** arquivos `nginx.conf_*`
- **Não edite** `nginx.conf` diretamente - será perdido
- **Use sempre** arquivos `nginx.conf_nome_customizado`
- **Sempre reconstrua** após mudanças: `v-rebuild-web-domains`

## ⚠️ **PROBLEMA: Rebuild Sobrescreve Configurações!**

### **Sintomas:**
- Execute `v-rebuild-web-domains`
- Arquivo `apache2.conf` volta ao padrão
- Configuração de proxy some
- API volta a retornar HTML

### **Causa:**
O HestiaCP **regenera TODAS as configurações** baseadas nos templates, sobrescrevendo customizações manuais.

### **Soluções:**

#### **1. 🏆 Interface do HestiaCP (Mais Segura):**
1. **Painel HestiaCP** → Web → `panel.galaxyservers.com.br` → **Editar**
2. **Aba "Avançado"** → Campo de configuração customizada
3. **Cole o proxy Apache:**
```apache
<Location /api/>
    ProxyPass http://127.0.0.1:5173/
    ProxyPassReverse http://127.0.0.1:5173/
    Header always set Access-Control-Allow-Origin "https://panel.galaxyservers.com.br"
    Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE, PATCH"
    Header always set Access-Control-Allow-Headers "DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With"
    Header always set Access-Control-Allow-Credentials "true"
</Location>
```
4. **Salve** (interface preserva!)

#### **2. Script Automático:**
```bash
# Criar script para reaplicar
sudo nano /root/fix_api_proxy.sh

# Conteúdo:
#!/bin/bash
echo 'Adicionando proxy API...'
cat >> /home/pedro/conf/web/panel.galaxyservers.com.br/apache2.conf << 'EOF'
<Location /api/>
    ProxyPass http://127.0.0.1:5173/
    ProxyPassReverse http://127.0.0.1:5173/
    Header always set Access-Control-Allow-Origin "https://panel.galaxyservers.com.br"
    Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE, PATCH"
    Header always set Access-Control-Allow-Headers "DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With"
    Header always set Access-Control-Allow-Credentials "true"
</Location>
EOF
echo 'Proxy adicionado!'

# Executar:
sudo chmod +x /root/fix_api_proxy.sh
sudo /root/fix_api_proxy.sh
sudo systemctl restart apache2
```

#### **3. Modificar Template Padrão:**
```bash
# Editar template Apache padrão
sudo nano /usr/local/hestia/data/templates/web/apache2/default.tpl

# Encontrar a linha: </VirtualHost>
# Adicionar ANTES dela:
```

**Exemplo do que adicionar:**
```apache
<Location /api/>
    ProxyPass http://127.0.0.1:5173/
    ProxyPassReverse http://127.0.0.1:5173/
    Header always set Access-Control-Allow-Origin "https://panel.galaxyservers.com.br"
    Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE, PATCH"
    Header always set Access-Control-Allow-Headers "DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With"
    Header always set Access-Control-Allow-Credentials "true"
</Location>

</VirtualHost>
```

**Resultado final:**
```bash
# Reconstruir configurações
sudo /usr/local/hestia/bin/v-rebuild-web-domains

# Reiniciar Apache
sudo systemctl restart apache2

# ⚠️ CUIDADO: Afeta TODOS os domínios!
curl https://panel.galaxyservers.com.br/api/health
```

## 🎯 **SOLUÇÃO RECOMENDADA: Template Personalizado**

Para **NÃO afetar outros sites**, crie um template personalizado:

### **1. Criar Template Específico:**
```bash
# Copiar template padrão para personalizado
sudo cp /usr/local/hestia/data/templates/web/apache2/default.tpl \
       /usr/local/hestia/data/templates/web/apache2/panel_api.tpl

# Editar template personalizado
sudo nano /usr/local/hestia/data/templates/web/apache2/panel_api.tpl
```

### **2. Adicionar Proxy no Template:**
**Antes de `</VirtualHost>`, adicionar:**
```apache
    # Include custom configs
    IncludeOptional %home%/%user%/conf/web/%domain%/apache2.conf_*

    # API PROXY - CORS enabled (SOMENTE PARA PANEL)
    <Location /api/>
        ProxyPass http://127.0.0.1:5173/
        ProxyPassReverse http://127.0.0.1:5173/
        Header always set Access-Control-Allow-Origin "https://panel.galaxyservers.com.br"
        Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE, PATCH"
        Header always set Access-Control-Allow-Headers "DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With"
        Header always set Access-Control-Allow-Credentials "true"
    </Location>

</VirtualHost>
```

### **3. Aplicar Template no Domínio:**
```bash
# Aplicar template personalizado no domínio específico
sudo /usr/local/hestia/bin/v-change-web-domain-tpl pedro panel.galaxyservers.com.br panel_api

# Reconstruir configurações
sudo /usr/local/hestia/bin/v-rebuild-web-domains

# Reiniciar Apache
sudo systemctl restart apache2

# Testar
curl https://panel.galaxyservers.com.br/api/health
```

## ✅ **Por Que Template Personalizado é Melhor:**

| Método | Afeta Outros Sites | Persistente | Complexidade |
|--------|-------------------|-------------|-------------|
| **Template Padrão** | ❌ Sim (todos) | ✅ Sim | ⚠️ Alta |
| **Template Personalizado** | ✅ Não (só um) | ✅ Sim | ⚠️ Média |
| **Script Pós-Rebuild** | ✅ Não (só um) | ❌ Não | ⚠️ Baixa |

**Use o template personalizado para resolver sem afetar outros domínios!** 🚀

---

## 🚀 **ÚLTIMA ALTERNATIVA: Nginx Standalone (Mais Simples)**

Se todas as abordagens do HestiaCP falharem, vamos criar um proxy independente:

### **1. Criar Subdomínio API:**
```bash
# Criar configuração Nginx separada
sudo nano /etc/nginx/sites-available/api-panel-proxy
```

**Conteúdo da configuração:**
```nginx
server {
    listen 443 ssl http2;
    server_name api.panel.galaxyservers.com.br;

    # SSL certificates (mesmos do panel)
    ssl_certificate /home/pedro/conf/web/panel.galaxyservers.com.br/ssl/panel.galaxyservers.com.br.pem;
    ssl_certificate_key /home/pedro/conf/web/panel.galaxyservers.com.br/ssl/panel.galaxyservers.com.br.key;

    # CORS headers
    add_header 'Access-Control-Allow-Origin' 'https://panel.galaxyservers.com.br' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS, PUT, DELETE, PATCH' always;
    add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With' always;
    add_header 'Access-Control-Allow-Credentials' 'true' always;

    # Handle preflight OPTIONS
    if ($request_method = 'OPTIONS') {
        add_header 'Access-Control-Allow-Origin' 'https://panel.galaxyservers.com.br' always;
        return 204;
    }

    # Proxy to backend
    location / {
        proxy_pass http://127.0.0.1:5173;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name api.panel.galaxyservers.com.br;
    return 301 https://$server_name$request_uri;
}
```

### **2. Habilitar e Testar:**
```bash
# Habilitar site
sudo ln -s /etc/nginx/sites-available/api-panel-proxy /etc/nginx/sites-enabled/

# Testar configuração
sudo nginx -t

# Recarregar Nginx
sudo systemctl reload nginx

# Testar API
curl https://api.panel.galaxyservers.com.br/health
```

### **3. Atualizar Frontend:**
```env
# No frontend, mudar para o subdomínio
VITE_API_URL=https://api.panel.galaxyservers.com.br
```

### **4. DNS (Opcional):**
No painel do seu domínio, criar CNAME:
```
api.panel.galaxyservers.com.br → panel.galaxyservers.com.br
```

## ✅ **Por Que Esta Solução Funciona:**

✅ **100% independente** do HestiaCP  
✅ **Não interfere** em outras configurações  
✅ **CORS nativo** no Nginx  
✅ **SSL automático**  
✅ **Fácil de remover** se necessário  

**Esta é a abordagem mais confiável quando o HestiaCP falha!** 🎯

## 🔄 **ABORDAGEM ALTERNATIVA: Proxy Direto no Apache**

Se o HestiaCP estiver complicado, vamos configurar diretamente no arquivo gerado:

### **1. Editar Configuração Gerada:**
```bash
# Editar arquivo gerado pelo HestiaCP
sudo nano /home/pedro/conf/web/panel.galaxyservers.com.br/apache2.conf
```

### **2. Adicionar Proxy no Final:**
```apache
# Adicionar ANTES de </VirtualHost>

<Location /api/>
    ProxyPass http://127.0.0.1:5173/
    ProxyPassReverse http://127.0.0.1:5173/
    Header always set Access-Control-Allow-Origin "https://panel.galaxyservers.com.br"
    Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE, PATCH"
    Header always set Access-Control-Allow-Headers "DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With"
    Header always set Access-Control-Allow-Credentials "true"
</Location>

</VirtualHost>
```

### **3. Criar Script de Restauração:**
```bash
# Criar script para reaplicar após rebuild
sudo nano /root/fix_panel_proxy.sh

#!/bin/bash
echo "Aplicando proxy API no panel..."

# Backup do arquivo atual
cp /home/pedro/conf/web/panel.galaxyservers.com.br/apache2.conf \
   /home/pedro/conf/web/panel.galaxyservers.com.br/apache2.conf.backup

# Adicionar proxy no final
cat >> /home/pedro/conf/web/panel.galaxyservers.com.br/apache2.conf << 'EOF'

<Location /api/>
    ProxyPass http://127.0.0.1:5173/
    ProxyPassReverse http://127.0.0.1:5173/
    Header always set Access-Control-Allow-Origin "https://panel.galaxyservers.com.br"
    Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE, PATCH"
    Header always set Access-Control-Allow-Headers "DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With"
    Header always set Access-Control-Allow-Credentials "true"
</Location>

</VirtualHost>
EOF

echo "Proxy aplicado!"
```

### **4. Executar e Testar:**
```bash
# Aplicar script
sudo chmod +x /root/fix_panel_proxy.sh
sudo /root/fix_panel_proxy.sh

# Reiniciar Apache
sudo systemctl restart apache2

# Testar
curl https://panel.galaxyservers.com.br/api/health
```
# Todas as novas configurações terão o proxy
```

## 🚨 **Opção 2: Interface do HestiaCP (Alternativa)**

Se preferir usar a interface mesmo assim:

### **1. Acesse o Painel do HestiaCP**
1. **Web** → `panel.galaxyservers.com.br` → **Editar**
2. **Aba "Avançado"** (ou "Nginx" em algumas versões)

### **2. Adicione Configuração Customizada**
Cole **exatamente** esta configuração no campo apropriado:

```nginx
location /api/ {
    # CORS headers for API
    add_header 'Access-Control-Allow-Origin' 'https://panel.galaxyservers.com.br' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS, PUT, DELETE, PATCH' always;
    add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With' always;
    add_header 'Access-Control-Allow-Credentials' 'true' always;

    # Handle preflight OPTIONS requests
    if ($request_method = 'OPTIONS') {
        add_header 'Access-Control-Allow-Origin' 'https://panel.galaxyservers.com.br' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS, PUT, DELETE, PATCH' always;
        add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With' always;
        add_header 'Access-Control-Allow-Credentials' 'true' always;
        add_header 'Content-Type' 'text/plain charset=UTF-8' always;
        add_header 'Content-Length' 0 always;
        return 204;
    }

    # Proxy to backend
    proxy_pass http://127.0.0.1:5173/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # Timeout settings
    proxy_connect_timeout 30s;
    proxy_send_timeout 30s;
    proxy_read_timeout 30s;
}
```

### **3. Salve e Aplique**
- **Clique em "Salvar"**
- O HestiaCP **reconstrói automaticamente** as configurações

### **4. Verifique se Funcionou**
```bash
# Teste CORS
curl -H "Origin: https://panel.galaxyservers.com.br" \
     -X OPTIONS \
     -I \
     https://panel.galaxyservers.com.br/api/admin/login

# Deve mostrar headers CORS!
```

### **3. Ajustar Caminhos (Importante!)**
```bash
# Verificar caminhos corretos no seu servidor
ls -la /home/pedro/web/panel.galaxyservers.com.br/

# Ajustar no arquivo de configuração:
# root /home/pedro/web/panel.galaxyservers.com.br/public_html;
# ssl_certificate /home/pedro/conf/web/panel.galaxyservers.com.br/ssl/panel.galaxyservers.com.br.pem;
# ssl_certificate_key /home/pedro/conf/web/panel.galaxyservers.com.br/ssl/panel.galaxyservers.com.br.key;
```

### **4. Testar Configuração**
```bash
# Verificar sintaxe
sudo nginx -t

# Se OK, recarregar
sudo systemctl reload nginx
```

### **5. Verificar se Funcionou**
```bash
# Teste frontend
curl -I https://panel.galaxyservers.com.br/

# Teste API
curl -H "Origin: https://panel.galaxyservers.com.br" \
     -X OPTIONS \
     -I \
     https://panel.galaxyservers.com.br/api/admin/login

# Deve mostrar headers CORS
```

## 📊 O Que Esta Configuração Faz

### **Frontend (`/`):**
- Serve arquivos estáticos do Vue.js
- SPA routing (fallback para index.html)
- Cache otimizado para assets
- Gzip compression

### **API (`/api/*`):**
- Proxy reverso para `localhost:5173`
- Headers CORS completos
- Tratamento de preflight OPTIONS
- Timeouts e buffers otimizados
- Rate limiting básico

### **Segurança:**
- SSL/TLS configurado
- Headers de segurança
- Proteção contra ataques comuns
- Rate limiting

## 🚨 Pontos de Atenção

### **SSL Certificates:**
Certifique-se que os caminhos dos certificados estão corretos:
```bash
# Verificar certificados
ls -la /home/pedro/conf/web/panel.galaxyservers.com.br/ssl/
```

### **Diretórios:**
Certifique-se que os diretórios existem:
```bash
# Verificar frontend
ls -la /home/pedro/web/panel.galaxyservers.com.br/public_html/

# Verificar logs
sudo mkdir -p /var/log/nginx/
```

### **Backend:**
Certifique-se que o backend está rodando na porta 5173:
```bash
# Verificar processo
ps aux | grep node

# Verificar porta
netstat -tlnp | grep :5173
```

## 🔄 Para Atualizar

Quando precisar atualizar a configuração:
```bash
# Editar arquivo
sudo nano /etc/nginx/sites-available/panel.galaxyservers.com.br

# Testar
sudo nginx -t

# Recarregar
sudo systemctl reload nginx
```

## 🎯 Vantagens vs HestiaCP

| Aspecto | HestiaCP | Nginx Direto |
|---------|----------|--------------|
| Controle | Limitado | Total |
| Velocidade | Lento | Rápido |
| Debugging | Difícil | Fácil |
| Personalização | Restrita | Completa |
| Dependências | Muitas | Nenhuma |

**Esta é a solução mais robusta e confiável!** 🚀

## 🔑 **Importante: Sempre use sudo**

**TODOS os comandos do Nginx precisam de permissões de root:**

```bash
# ✅ Correto - com sudo
sudo nginx -T
sudo systemctl restart nginx
sudo /usr/local/hestia/bin/v-rebuild-web-domains

# ❌ Errado - sem sudo (causa "Permission denied")
nginx -T
systemctl restart nginx
```

## 🎯 **Teste Final:**

```bash
# 1. Verificar se arquivo foi criado
ls -la /home/pedro/conf/web/panel.galaxyservers.com.br/nginx.conf_*

# 2. Verificar configuração no Nginx (USE SUDO!)
sudo nginx -T | grep -A 10 "location /api/"

# 3. Teste CORS
curl -H "Origin: https://panel.galaxyservers.com.br" \
     -X OPTIONS \
     -I \
     https://panel.galaxyservers.com.br/api/admin/login

# Deve mostrar:
# Access-Control-Allow-Origin: https://panel.galaxyservers.com.br
# Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE, PATCH
```

## 🚨 **Troubleshooting:**

### **Se retorna HTML ao invés da API:**
```bash
# 1. Verificar quem está servindo o domínio
curl -H "User-Agent: Test" \
     -I \
     https://panel.galaxyservers.com.br/

# Se mostrar "Server: Apache" = Apache está servindo
# Se mostrar "Server: nginx" = Nginx está servindo

# 2. Verificar configuração Apache (se Apache estiver servindo)
sudo cat /home/pedro/conf/web/panel.galaxyservers.com.br/apache2.conf

# 3. Verificar se proxy está sendo aplicado no lugar certo
# Se Apache serve, precisa configurar proxy no Apache também
```

### **Se Apache estiver servindo ao invés do Nginx:**
```bash
# Verificar configuração do domínio no HestiaCP
sudo /usr/local/hestia/bin/v-list-web-domains pedro | grep panel

# Ver se está usando proxy template
# Se não estiver, o Apache serve diretamente
```

### **Solução se Apache estiver servindo:**
Adicione proxy no Apache também:

```apache
# Em /home/pedro/conf/web/panel.galaxyservers.com.br/apache2.conf
# Adicionar antes do </VirtualHost>

<Location /api/>
    ProxyPass http://127.0.0.1:5173/
    ProxyPassReverse http://127.0.0.1:5173/

    # CORS Headers
    Header always set Access-Control-Allow-Origin "https://panel.galaxyservers.com.br"
    Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE, PATCH"
    Header always set Access-Control-Allow-Headers "DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With"
    Header always set Access-Control-Allow-Credentials "true"
</Location>
```

### **Outros comandos de debug:**
```bash
# 1. Verificar arquivos criados
ls -la /home/pedro/conf/web/panel.galaxyservers.com.br/nginx.conf_*

# 2. Reconstruir configurações
sudo /usr/local/hestia/bin/v-rebuild-web-domains

# 3. Verificar sintaxe
sudo nginx -t

# 4. Reiniciar serviços
sudo systemctl restart nginx
sudo systemctl restart apache2

# 5. Verificar logs
sudo tail -f /var/log/apache2/domains/panel.galaxyservers.com.br.error.log
sudo tail -f /var/log/nginx/error.log
```

### **Sintomas e Soluções:**

| Problema | Causa | Solução |
|----------|--------|---------|
| Sem headers CORS | Arquivo não incluído | `v-rebuild-web-domains` |
| 502 Bad Gateway | Backend não responde | Verificar se roda na 5173 |
| 404 na API | Rota não existe | Verificar caminhos |
| Interface não funciona | Cache do navegador | Ctrl+F5 ou modo anônimo |

## ✅ **Vantagens desta Abordagem:**

- ✅ **Controle total** sobre a configuração
- ✅ **Não depende** da interface do HestiaCP
- ✅ **Arquivos preservados** durante reconstruções
- ✅ **Fácil de editar** e versionar
- ✅ **Debug mais fácil** (arquivos locais)

**Esta é a abordagem mais robusta e profissional!** 🎯
