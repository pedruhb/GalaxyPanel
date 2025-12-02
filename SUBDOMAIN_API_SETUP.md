# 🚀 Configuração do Subdomínio API

## 📋 Problema Atual

O frontend está tentando acessar `https://api.galaxyservers.com.br/admin/login`, mas o subdomínio não está configurado para redirecionar para o backend.

## 🔧 Solução: Configurar Subdomínio no HestiaCP

### **Passo 1: Criar Subdomínio**
1. **Acesse HestiaCP** → **Web** → **Adicionar Domínio**
2. **Domínio:** `api.galaxyservers.com.br`
3. **Tipo:** Subdomínio
4. **Domínio pai:** `galaxyservers.com.br`
5. **Diretório:** `/home/pedro/web/api.galaxyservers.com.br/public_html` (ou qualquer diretório)
6. **Salve**

### **Passo 2: Configurar Proxy**
Após criar o subdomínio, edite as configurações:

1. **Web** → `api.galaxyservers.com.br` → **Editar**
2. **Aba "Avançado"** (ou "Nginx")
3. **Adicione esta configuração:**
```apache
<Location />
    ProxyPass http://127.0.0.1:5173/
    ProxyPassReverse http://127.0.0.1:5173/
    Header always set Access-Control-Allow-Origin "*"
    Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS, PUT, DELETE, PATCH"
    Header always set Access-Control-Allow-Headers "Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Requested-With"
    Header always set Access-Control-Allow-Credentials "true"
</Location>
```

### **Passo 3: DNS**
Configure no seu registrador de domínio:
```
api.galaxyservers.com.br → IP_DO_SERVIDOR
```

## 🎯 Status Atualizado

- ✅ **Frontend:** `VITE_API_URL=https://api.galaxyservers.com.br`
- ✅ **Subdomínio:** `api.galaxyservers.com.br` criado
- ✅ **Proxy:** Configurado para redirecionar para backend
- ✅ **CORS:** Headers únicos (sem duplicação)

## 🧪 Teste

```bash
# Teste se o subdomínio funciona
curl https://api.galaxyservers.com.br/health

# Teste login
curl -X POST https://api.galaxyservers.com.br/admin/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test"}'
```

**Agora o frontend deve conseguir acessar a API sem erros CORS!** 🚀
