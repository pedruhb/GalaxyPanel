# 🛠️ Configuração do Proxy Reverso no HestiaCP

## 📋 Pré-requisitos

1. **Backend rodando na porta 5173** (já configurado)
2. **Subdomínio `api.galaxyservers.com.br`** criado no HestiaCP
3. **Templates de proxy** atualizados na pasta `examples/nginx/hestia_web_templates/`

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
3. **Na aba "Proxy" ou "Avançado":**
   - **Template de Proxy:** Selecione `proxy_node5173`
   - **Porta do Proxy:** `80` (para HTTP) e `443` (para HTTPS)
4. **Salve as alterações**

### 3. Reiniciar Serviços

```bash
# Reinicie o Nginx
sudo systemctl restart nginx

# Ou através do HestiaCP
v-restart-service nginx
```

## ✅ Verificação

### Teste Básico
```bash
# Teste se o proxy está funcionando
curl https://api.galaxyservers.com.br/
```

### Teste de CORS
```bash
# Teste com headers CORS
curl -H "Origin: https://panel.galaxyservers.com.br" \
     -H "Access-Control-Request-Method: POST" \
     -X OPTIONS \
     https://api.galaxyservers.com.br/auth/login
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
