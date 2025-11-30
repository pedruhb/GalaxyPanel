# GalaxyPanel v2 - Backend + Frontend

Sistema completo de painel de gerenciamento para servidores Habbo Hotel, desenvolvido em **Node.js/TypeScript** (Backend) e **Vue.js** (Frontend).

## 🏗️ Arquitetura

### Backend (Node.js + TypeScript)
- **Framework**: Express.js com TypeScript
- **Banco de dados**: MySQL com migrations
- **Autenticação**: JWT com bcrypt
- **Rate Limiting**: Proteção contra abuso
- **Logs**: Winston para logging estruturado
- **Uploads**: Multer com validação de arquivos
- **Monitoramento**: Métricas de sistema em tempo real

### Frontend (Vue.js)
- **Framework**: Vue 3 com Composition API
- **UI**: Componentes customizados com CSS moderno
- **Roteamento**: Vue Router com proteção de rotas
- **Estado**: Reatividade nativa do Vue
- **HTTP**: Axios para comunicação com API

## 🚀 Instalação Rápida

### Pré-requisitos
- **Node.js** >= 18.0.0
- **MySQL Server** >= 8.0
- **npm** >= 8.0.0

### Instalação Automática (Ubuntu 22.04)
```bash
# Clone o repositório
git clone https://github.com/seu-usuario/galaxy-panel-v2.git
cd galaxy-panel-v2

# Execute o script de instalação (inclui HestiaCP, ClamAV, etc.)
sudo ./install.sh
```

### Instalação Manual

#### 1. Instalar Dependências
```bash
# Instalar dependências do backend
npm run install:backend

# Instalar dependências do frontend
npm run install:frontend
```

#### 2. Configurar Banco de Dados
```bash
# Instalar MySQL Server (Windows)
# Download: https://dev.mysql.com/downloads/installer/

# Executar script de inicialização
npm run check-db

# Ou executar manualmente:
mysql -u root -p < scripts/init.sql
```

#### 3. Configurar Variáveis de Ambiente
```bash
# Copiar arquivo de exemplo
cp backend/env.example backend/.env

# Editar configurações no backend/.env
nano backend/.env
```

#### 4. Executar Migrações
```bash
# Executar migrações do banco
npm run migrate
```

#### 5. Iniciar Sistema
```bash
# Desenvolvimento (backend + frontend simultâneo)
npm start

# Ou iniciar separadamente:
npm run backend:only    # Backend em http://localhost:3000
npm run frontend:only   # Frontend em http://localhost:5173
```

## ⚙️ Configuração

### Arquivo `.env` (Backend)

```bash
# Servidor
NODE_ENV=development
PORT=3000
HOST=localhost

# Banco de Dados
DB_HOST=localhost
DB_PORT=3306
DB_USER=galaxypanel
DB_PASSWORD=galaxypanel_pass
DB_NAME=galaxypanel

# JWT
JWT_SECRET=sua_chave_super_secreta_aqui
JWT_EXPIRES_IN=24h

# CORS (URLs permitidas)
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# Upload de Arquivos
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760

# Logs
LOG_LEVEL=info

# HestiaCP (opcional)
HESTIA_HOST=localhost
HESTIA_USERNAME=admin
HESTIA_PASSWORD=sua_senha_hestia
```

### Usuários Padrão (após migração)

| Tipo | Usuário | Senha | Descrição |
|------|---------|-------|-----------|
| Admin | admin | admin123 | Administrador completo |
| Reseller | reseller | reseller123 | Revendedor de exemplo |
| Client | client | client123 | Cliente de exemplo |

## 📁 Estrutura do Projeto

```
galaxy-panel-v2/
├── backend/                    # API Backend (Node.js)
│   ├── src/
│   │   ├── app.ts             # Configuração Express
│   │   ├── index.ts           # Ponto de entrada
│   │   ├── config/            # Configurações
│   │   ├── controllers/       # Controladores da API
│   │   ├── middleware/        # Middlewares customizados
│   │   ├── models/            # Modelos de dados
│   │   ├── routes/            # Definições de rotas
│   │   ├── services/          # Lógica de negócio
│   │   ├── migrations/        # Scripts de banco
│   │   └── utils/             # Utilitários
│   ├── uploads/               # Arquivos enviados
│   ├── logs/                  # Logs da aplicação
│   └── env.example            # Exemplo de configuração
├── frontend/                  # Interface Frontend (Vue.js)
│   ├── src/
│   │   ├── views/             # Páginas da aplicação
│   │   ├── components/        # Componentes reutilizáveis
│   │   ├── layouts/           # Layouts das páginas
│   │   ├── router/            # Configuração de rotas
│   │   └── composables/       # Composables Vue
│   ├── public/                # Arquivos estáticos
│   └── dist/                  # Build de produção
├── scripts/                   # Scripts utilitários
├── docker-compose.yml         # Configuração Docker
└── package.json               # Scripts do projeto
```

## 🔗 Endpoints da API

### Autenticação
```typescript
POST /api/auth/login              // Login
GET  /api/auth/verify             // Verificar token
POST /api/auth/logout             // Logout
POST /api/auth/refresh            // Refresh token
```

### Área do Cliente
```typescript
// Emblemas
GET    /api/badges                // Listar emblemas
POST   /api/badges                // Criar emblema
PUT    /api/badges/{id}           // Editar emblema
DELETE /api/badges/{id}           // Excluir emblema

// Emulador
POST   /api/emulator/start        // Ligar emulador
POST   /api/emulator/stop         // Desligar emulador
POST   /api/emulator/restart      // Reiniciar emulador

// Backups
GET    /api/backups/user/my-backups  // Listar backups

// Gestão de Arquivos
GET    /api/file-manager          // Listar arquivos
POST   /api/file-manager/upload    // Upload de arquivo
DELETE /api/file-manager/{path}   // Excluir arquivo
```

### Área do Revendedor
```typescript
// Servidores
GET    /api/servers               // Listar servidores
POST   /api/servers               // Criar servidor
PUT    /api/servers/{id}          // Editar servidor
DELETE /api/servers/{id}          // Excluir servidor
POST   /api/servers/{id}/suspend  // Suspender servidor
POST   /api/servers/{id}/activate // Ativar servidor

// Planos
GET    /api/plans                 // Listar planos

// Mensagens
GET    /api/messages              // Listar mensagens
POST   /api/messages              // Enviar mensagem
```

### Área do Administrador
```typescript
// Todos os endpoints de revendedor +
// Usuários
GET    /api/users                 // Listar usuários
POST   /api/users                 // Criar usuário
PUT    /api/users/{id}            // Editar usuário

// Estatísticas globais
GET    /api/stats                 // Estatísticas do sistema

// Auditoria
GET    /api/audit                 // Logs de auditoria
```

## 🔒 Sistema de Autenticação

### Tipos de Usuário
- **Admin**: Acesso completo ao sistema
- **Reseller**: Gerencia seus próprios servidores e clientes
- **Client**: Acesso limitado ao seu servidor

### Headers de Autenticação
```typescript
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Middleware de Proteção
- ✅ **Rate Limiting**: Limitação de requests por IP/usuário
- ✅ **CORS**: Controle de origens permitidas
- ✅ **Helmet**: Headers de segurança
- ✅ **Validação**: Sanitização de inputs
- ✅ **Logs**: Auditoria de todas as ações

## 📊 Monitoramento

### Health Check
```bash
GET /health          # Status geral do sistema
GET /metrics         # Métricas detalhadas
```

### Logs Disponíveis
- `logs/all.log` - Todos os logs
- `logs/error.log` - Apenas erros
- `logs/http.log` - Requests HTTP

## 🗄️ Banco de Dados

### Tabelas Principais
- `users` - Usuários do sistema
- `servers` - Servidores hospedados
- `plans` - Planos de hospedagem
- `badges` - Emblemas do hotel
- `backups` - Backups dos servidores
- `activity_logs` - Logs de auditoria

### Migrações
```bash
# Executar todas as migrações
npm run migrate

# Reverter última migração
npm run migrate:rollback

# Ver status das migrações
npm run migrate:status
```

## 🚀 Scripts Disponíveis

```bash
# Desenvolvimento
npm start              # Backend + Frontend simultâneo
npm run dev:backend    # Apenas backend
npm run dev:frontend   # Apenas frontend

# Produção
npm run start:prod     # Backend em produção

# Build
npm run build          # Build completo
npm run build:backend  # Build apenas backend

# Banco de dados
npm run migrate        # Executar migrações
npm run check-db       # Verificar conexão DB

# Utilitários
npm run clean          # Limpar builds
npm run test           # Executar testes
npm run lint           # Verificar código
```

## 🔧 Desenvolvimento

### Adicionando Novos Endpoints
1. Criar controller em `backend/src/controllers/`
2. Criar service em `backend/src/services/`
3. Adicionar rotas em `backend/src/routes/`
4. Registrar no `routes/index.ts`

### Frontend Integration
- O frontend já está configurado para consumir a API
- Proxy automático: `/api/*` → `http://localhost:3000`
- Componentes reutilizáveis disponíveis

## 🐳 Docker (Opcional)

```bash
# Com docker-compose
docker-compose up -d

# Build personalizado
docker build -t galaxy-panel ./backend
```

## 🔍 Troubleshooting

### Erro de Conexão com Banco
```bash
# Verificar se MySQL está rodando
sudo systemctl status mysql

# Verificar credenciais no .env
cat backend/.env | grep DB_

# Testar conexão
npm run check-db
```

### Porta Já em Uso
```bash
# Verificar processos na porta 3000
lsof -i :3000

# Matar processo
kill -9 <PID>
```

### Problemas de CORS
- Verificar `CORS_ORIGINS` no `.env`
- Adicionar URLs do frontend à lista

## 📈 Performance

### Otimizações Implementadas
- ✅ **Compressão GZIP** automática
- ✅ **Cache Redis** (opcional)
- ✅ **Rate Limiting** inteligente
- ✅ **Pooling de Conexões** DB
- ✅ **Logs Estruturados** com Winston
- ✅ **Middleware de Segurança** completo

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -am 'Adiciona nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para detalhes.

## 🆘 Suporte

- **Documentação**: Verificar arquivos em `/docs`
- **Issues**: Abrir issue no GitHub
- **Logs**: Verificar `backend/logs/` para debugging

---

## 🎯 Status do Projeto

### ✅ **Implementado**
- [x] Sistema de autenticação JWT completo
- [x] API RESTful com documentação
- [x] Frontend responsivo e moderno
- [x] Sistema de permissões por tipo de usuário
- [x] Gestão completa de servidores
- [x] Sistema de backups automatizado
- [x] Monitoramento e métricas
- [x] Logs de auditoria
- [x] Upload seguro de arquivos
- [x] Rate limiting e segurança

### 🚧 **Em Desenvolvimento**
- [ ] Integração completa com HestiaCP
- [ ] Sistema de notificações em tempo real
- [ ] Painel de métricas avançado

### 📋 **Próximas Features**
- [ ] API externa para WHMCS
- [ ] Sistema de tickets de suporte
- [ ] Backup automático programado
- [ ] Multi-idioma (i18n)

---

**GalaxyPanel v2** - Sistema profissional de hospedagem Habbo Hotel 🚀