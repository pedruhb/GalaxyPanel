# Galaxy Panel - Configuração CORS

Este documento explica como configurar o CORS (Cross-Origin Resource Sharing) para a API do Galaxy Panel.

## 🔒 Sobre o CORS

O CORS controla quais domínios podem acessar sua API. Por padrão, está habilitado para segurança, mas pode ser desabilitado quando a API é pública.

## ⚙️ Configuração

### 1. Habilitar CORS (Padrão - Recomendado para Segurança)

```bash
# No arquivo .env
CORS_ENABLED=true
CORS_ORIGINS=http://localhost:8080,http://localhost:3000
```

### 2. Desabilitar CORS (Para API Pública)

```bash
# No arquivo .env
CORS_ENABLED=false
```

## 🌐 Cenários de Uso

### Desenvolvimento
```bash
CORS_ENABLED=true
CORS_ORIGINS=http://localhost:8080,http://localhost:3000,http://localhost:5173
```

### Produção - API Restrita
```bash
CORS_ENABLED=true
CORS_ORIGINS=https://painel.galaxypanel.com,https://admin.galaxypanel.com
```

### Produção - API Pública
```bash
CORS_ENABLED=false
# Qualquer domínio pode acessar a API
```

## 🎯 Frontend - Configuração da API URL

### Desenvolvimento
O proxy do Vite redireciona automaticamente as chamadas para o backend.

### Produção
Configure a variável de ambiente no frontend:

```bash
# frontend/.env
VITE_API_URL=http://seu-backend.com:3000
```

## 📋 Exemplos Completos

### Ambiente de Desenvolvimento
```bash
# backend/.env
CORS_ENABLED=true
CORS_ORIGINS=http://localhost:8080,http://localhost:3000

# frontend/.env (opcional - proxy funciona automaticamente)
VITE_API_URL=http://localhost:3000
```

### Ambiente de Produção - API Pública
```bash
# backend/.env
CORS_ENABLED=false

# frontend/.env
VITE_API_URL=https://api.galaxypanel.com
```

### Ambiente de Produção - API Restrita
```bash
# backend/.env
CORS_ENABLED=true
CORS_ORIGINS=https://painel.galaxypanel.com,https://cliente.galaxypanel.com

# frontend/.env
VITE_API_URL=https://api.galaxypanel.com
```

## 🔍 Verificação

Após configurar, verifique os logs do backend:

### CORS Habilitado:
```
🔒 CORS habilitado - Origins: https://painel.galaxypanel.com,https://cliente.galaxypanel.com
```

### CORS Desabilitado:
```
🌐 CORS desabilitado - API pública
```

## ⚠️ Avisos de Segurança

- **CORS desabilitado** permite qualquer domínio acessar sua API
- Use apenas quando a API for realmente pública
- Considere implementar autenticação adequada
- Monitore os logs de acesso

## 🚀 Deploy

1. Configure as variáveis no `.env`
2. Reinicie o backend
3. Configure o frontend conforme necessário
4. Teste o acesso da API
