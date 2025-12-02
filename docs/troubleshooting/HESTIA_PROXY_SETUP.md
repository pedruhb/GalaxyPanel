# 🛠️ Configuração do Proxy Reverso no HestiaCP

## 📋 Pré-requisitos

1. **Backend rodando na porta 5173** (já configurado)
2. **Domínio `panel.galaxyservers.com.br`** já existe no HestiaCP
3. **Templates de proxy** atualizados na pasta `examples/nginx/hestia_web_templates/`

## 🚀 **SOLUÇÃO MAIS SIMPLES: Usar /api no Domínio Principal**

Ao invés de criar subdomínio separado, use `/api` no domínio principal:

### **1. Configurar Frontend**
```env
# frontend/env.production
VITE_API_URL=https://panel.galaxyservers.com.br/api
```

### **2. Adicionar Proxy no Domínio Principal**
1. **Acesse:** Web → `panel.galaxyservers.com.br` → **Editar**
2. **Aba "Avançado" ou "Nginx"**
3. **Adicione a configuração customizada:**
```nginx
location /api/ {
    # CORS headers
    add_header 'Access-Control-Allow-Origin' 'https://panel.galaxyservers.com.br' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS, PUT, DELETE, PATCH' always;
    add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With' always;
    add_header 'Access-Control-Allow-Credentials' 'true' always;

    # Handle OPTIONS
    if ($request_method = 'OPTIONS') {
        add_header 'Access-Control-Allow-Origin' 'https://panel.galaxyservers.com.br' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS, PUT, DELETE, PATCH' always;
        return 204;
    }

    # Proxy to backend
    proxy_pass http://127.0.0.1:5173/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

## 🚀 Passos para Configuração

### 1. Copiar Templates para o HestiaCP

```bash
# No seu servidor, copie os templates atualizados
sudo cp examples/nginx/hestia_web_templates/proxy_node5173.tpl /usr/local/hestia/data/templates/web/nginx/
sudo cp examples/nginx/hestia_web_templates/proxy_node5173.stpl /usr/local/hestia/data/templates/web/nginx/
```

### 2. Aplicar Template no Subdomínio

1. **Acesse o painel do HestiaCP**
2. **Vá para:** Web → `api.galaxyservers.com.br` → **Editar**
3. **Na aba "Proxy":**
   - **Template de Proxy:** Selecione `proxy_node5173`
   - **Certifique-se** que está selecionado (não deixe em branco)
4. **Na aba "SSL":**
   - **Certifique-se** que o SSL está ativado se usar HTTPS
5. **Salve as alterações**

### 3.1. Forçar Recarga da Configuração
```bash
# No servidor, force a reconstrução das configurações
sudo /usr/local/hestia/bin/v-rebuild-web-domains

# Ou especificamente para este domínio
sudo /usr/local/hestia/bin/v-rebuild-web-domains user api.galaxyservers.com.br

# Reinicie o Nginx
sudo systemctl restart nginx
```

### 3.2. Verificar se o Template Está Aplicado

Após salvar, verifique se o template foi aplicado corretamente:

```bash
# Verificar configuração do Nginx para o domínio
sudo nginx -T | grep -A 20 "api.galaxyservers.com.br"

# Deve mostrar algo como:
# server {
#     listen 80;
#     server_name api.galaxyservers.com.br;
#     location / {
#         proxy_pass http://127.0.0.1:5173;
#         # ... outros headers CORS
#     }
# }
```

### 3. Reiniciar Serviços

```bash
# Reinicie o Nginx
sudo systemctl restart nginx

# Ou através do HestiaCP
v-restart-service nginx
```

## ✅ Verificação

### 1. Teste Básico
```bash
# Teste se o proxy está funcionando
curl -v https://api.galaxyservers.com.br/health
# Deve retornar 200 OK e headers CORS
```

### 2. Verificar Headers CORS
```bash
# Teste com headers CORS
curl -H "Origin: https://panel.galaxyservers.com.br" \
     -H "Access-Control-Request-Method: POST" \
     -X OPTIONS \
     -v \
     https://api.galaxyservers.com.br/admin/login
# Deve retornar:
# Access-Control-Allow-Origin: *
# Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE, PATCH
```

### 3. Verificar se Está Usando Proxy
```bash
# Se o proxy estiver funcionando, deve aparecer no log do backend
# como "HTTP POST /admin/login" (mantém o path completo)

# Se NÃO estiver usando proxy, aparecerá como "HTTP POST /login"
# (path truncado)

# IMPORTANTE: Mesmo que apareça /admin/login, pode não ter CORS
```

### 5. Verificar Headers CORS Específicos
```bash
# Teste direto no terminal - deve retornar headers CORS
curl -H "Origin: https://panel.galaxyservers.com.br" \
     -H "Access-Control-Request-Method: POST" \
     -X OPTIONS \
     -I \
     https://api.galaxyservers.com.br/admin/login

# Deve mostrar:
# Access-Control-Allow-Origin: *
# Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE, PATCH
# Access-Control-Allow-Headers: ...
```

### 4. Debug Avançado
```bash
# Verificar qual processo está ouvindo na porta 80/443
sudo netstat -tlnp | grep :80
sudo netstat -tlnp | grep :443

# Deve mostrar nginx, não node
# tcp        0      0 0.0.0.0:80              0.0.0.0:*               LISTEN      1234/nginx
```

### 6. Teste Comparativo: Postman vs Navegador
```bash
# Postman funciona = proxy está roteando corretamente
# Navegador falha = headers CORS não estão sendo aplicados

# Verificar se o template tem os headers CORS
grep -A 10 "Access-Control" /usr/local/hestia/data/templates/web/nginx/proxy_node5173.tpl

# Se não aparecer os headers, o template não foi atualizado
```

### 7. Verificar Configuração Atual do Nginx
```bash
# Verificar se o Nginx realmente está carregando a configuração do proxy
sudo nginx -T | grep -A 20 "api.galaxyservers.com.br"

# Se aparecer apenas:
# server_name api.galaxyservers.com.br;
# Sem proxy_pass = DOMÍNIO NÃO CONFIGURADO COM PROXY

# Deve mostrar configuração COMPLETA:
# server {
#     listen 443 ssl http2;
#     server_name api.galaxyservers.com.br;
#     location / {
#         proxy_pass http://127.0.0.1:5173$request_uri;
#         add_header Access-Control-Allow-Origin *;
#         add_header Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE, PATCH";
#         # ... outros headers CORS
#     }
# }

# Se não aparecer headers CORS, o template não foi aplicado
```

### Logs para Debug
```bash
# Verifique logs do Nginx
tail -f /var/log/nginx/api.galaxyservers.com.br.error.log
tail -f /var/log/nginx/api.galaxyservers.com.br.access.log
```

## 🔧 Configuração CORS

Os templates estão configurados com:
- ✅ **Access-Control-Allow-Origin:** `*` (API pública)
- ✅ **Access-Control-Allow-Methods:** `GET, POST, OPTIONS, PUT, DELETE, PATCH`
- ✅ **Access-Control-Allow-Headers:** Todos os headers necessários
- ✅ **Access-Control-Allow-Credentials:** Habilitado
- ✅ **Tratamento de preflight OPTIONS**

## 📝 Frontend Configuration

O frontend já está configurado para usar:
```env
VITE_API_URL=https://api.galaxyservers.com.br
```

## 🚨 Troubleshooting

### ❌ **Domínio Não Aparece na Configuração do Nginx**
Se `nginx -T | grep "api.galaxyservers.com.br"` não retorna nada:

**Possíveis causas:**
1. **Domínio não existe** no HestiaCP para este usuário
2. **Domínio existe mas para outro usuário**
3. **Domínio não foi recarregado** após criação

**Soluções:**
```bash
# 1. Verificar TODOS os domínios no sistema
sudo /usr/local/hestia/bin/v-list-web-domains

# 2. Verificar domínios do usuário específico
sudo /usr/local/hestia/bin/v-list-web-domains pedro

# 3. Se api.galaxyservers.com.br não aparecer em NENHUM,
# você PRECISA CRIAR o domínio no HestiaCP:
# Web → Adicionar Domínio → api.galaxyservers.com.br

# 4. APENAS após criar, configurar o template de proxy
# Web → api.galaxyservers.com.br → Editar → Proxy → proxy_node5173

# 5. Forçar reconstrução completa
sudo /usr/local/hestia/bin/v-rebuild-web-domains
sudo systemctl restart nginx

# 6. Verificar novamente
sudo nginx -T | grep -A 5 "api.galaxyservers.com.br"
```

### ❌ **Proxy Funciona no Postman mas Falha no Navegador**
Se Postman funciona mas navegador falha com CORS:

1. **Proxy está roteando** ✅ (Postman funciona)
2. **Headers CORS não aplicados** ❌ (navegador bloqueia)

**Solução:**
```bash
# Verificar se os templates têm headers CORS
grep -A 5 "Access-Control" /usr/local/hestia/data/templates/web/nginx/proxy_node5173.tpl

# Se não aparecer os headers, recopie os templates:
sudo cp examples/nginx/hestia_web_templates/proxy_node5173.tpl /usr/local/hestia/data/templates/web/nginx/
sudo cp examples/nginx/hestia_web_templates/proxy_node5173.stpl /usr/local/hestia/data/templates/web/nginx/

# Reinicie Nginx
sudo systemctl restart nginx
```

### ❌ **Proxy Não Está Funcionando (Sintomas Atuais)**
Se as requisições estão chegando diretamente no backend (porta 5173) sem headers CORS:

1. **Verifique se o template está aplicado:**
   ```bash
   # Deve mostrar configuração de proxy
   sudo nginx -T | grep -A 10 "api.galaxyservers.com.br"
   ```

2. **Verifique se o Nginx está ouvindo nas portas:**
   ```bash
   sudo netstat -tlnp | grep nginx
   # Deve mostrar portas 80 e 443
   ```

3. **Reaplique o template no HestiaCP:**
   - Web → api.galaxyservers.com.br → Editar → Proxy → proxy_node5173

### Erro 502 Bad Gateway
- Verifique se o backend está rodando na porta 5173
- Confirme que o serviço está acessível: `curl http://localhost:5173`

### Erro CORS ainda persiste
- Verifique se o template foi aplicado corretamente
- Confirme que o Nginx foi reiniciado
- Teste diretamente no subdomínio

### Erro 404
- Verifique se o subdomínio `api.galaxyservers.com.br` existe
- Confirme que o DNS está apontando corretamente
