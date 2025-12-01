# 🔒 Configuração Trust Proxy - Express.js

## 📋 Problema Resolvido

O erro `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` ocorria porque:

1. **Proxy Nginx** estava enviando o header `X-Forwarded-For` com o IP real do cliente
2. **Express-rate-limit** tentava usar esse header para identificar usuários únicos
3. **Express.js** não estava configurado para confiar no proxy (trust proxy = false)
4. Isso gerava um erro de segurança, pois headers podem ser spoofados

## ✅ Solução Implementada

Configuração via variável de ambiente `TRUST_PROXY_LEVEL`:

```typescript
constructor() {
  this.app = express()

  // Configurar trust proxy para funcionar com proxy reverso (Nginx)
  // Valor padrão: 1 (confia no primeiro proxy)
  const trustProxyLevel = parseInt(process.env.TRUST_PROXY_LEVEL || '1', 10)
  if (trustProxyLevel > 0) {
    this.app.set('trust proxy', trustProxyLevel)
  }

  // ... resto da inicialização
}
```

## 🔧 Configuração via Ambiente

### **Arquivo `.env`:**
```env
# Trust Proxy Configuration
# Nível de confiança para proxy reverso (0 = desabilitado, 1 = primeiro proxy, etc.)
# IMPORTANTE: Configure apenas se usar proxy reverso (Nginx/Apache)
TRUST_PROXY_LEVEL=1
```

## 🔧 Como Funciona

- **`TRUST_PROXY_LEVEL=0`**: Desabilitado (padrão sem proxy)
- **`TRUST_PROXY_LEVEL=1`**: Confia no primeiro proxy (nosso Nginx)
- **`TRUST_PROXY_LEVEL=2`**: Confia nos primeiros 2 proxies na cadeia
- **Express-rate-limit**: Agora pode usar `X-Forwarded-For` com segurança
- **Rate limiting**: Funciona corretamente baseado no IP real do cliente
- **Segurança**: Mantida, pois só confia no número especificado de proxies

## 📊 Valores Possíveis para trust proxy

- **`false`** (padrão): Não confia em nenhum proxy
- **`true`**: Confia em todos os proxies na cadeia
- **`1`**: Confia apenas no primeiro proxy
- **IP/string**: Confia apenas em proxies específicos

## 🚀 Resultado

- ✅ **Rate limiting** funciona corretamente
- ✅ **IP real do cliente** é identificado
- ✅ **Erro 401** resolvido
- ✅ **Login** deve funcionar normalmente

## ⚠️ Quando Usar

### **Use TRUST_PROXY_LEVEL > 0 quando:**
- Você está usando **proxy reverso** (Nginx, Apache, Cloudflare, etc.)
- O backend está atrás de um load balancer
- Você quer que o rate limiting funcione baseado no IP real do cliente

### **Use TRUST_PROXY_LEVEL = 0 quando:**
- O backend é acessado diretamente (sem proxy)
- Você está em ambiente de desenvolvimento local
- Você quer que o rate limiting funcione baseado no IP direto

## 🔍 Verificação

Para verificar se está funcionando:

```bash
# Verificar se a aplicação inicia sem erros
npm run dev

# Testar rate limiting (fazer várias requisições rápidas)
curl -X POST https://api.galaxyservers.com.br/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test","password":"test"}'
```

O rate limiting agora deve funcionar baseado no IP real, não no IP do proxy.
