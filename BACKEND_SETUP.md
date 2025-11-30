# 🚀 GalaxyPanel Backend - Guia de Configuração

## 📋 Pré-requisitos

- **Node.js** >= 18.0.0
- **MySQL Server** >= 8.0
- **npm** >= 8.0.0

## 🛠️ Instalação Rápida

### 1. Instalar Dependências
```bash
cd backend
npm install
```

### 2. Configurar Banco de Dados

#### Instalar MySQL (Windows)
1. Baixe e instale: https://dev.mysql.com/downloads/installer/
2. Crie um banco chamado `galaxypanel`
3. Crie um usuário `galaxypanel` com senha `galaxypanel_pass`

#### Ou usar Docker
```bash
docker run --name mysql-galaxy \
  -e MYSQL_ROOT_PASSWORD=root \
  -e MYSQL_DATABASE=galaxypanel \
  -e MYSQL_USER=galaxypanel \
  -e MYSQL_PASSWORD=galaxypanel_pass \
  -p 3306:3306 -d mysql:8.0
```

### 3. Configurar Variáveis de Ambiente

Crie o arquivo `backend/.env` com o seguinte conteúdo:

```bash
# Server Configuration
NODE_ENV=development
PORT=3000
HOST=localhost

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=galaxypanel
DB_PASSWORD=galaxypanel_pass
DB_NAME=galaxypanel
DB_CONNECTION_LIMIT=10

# JWT Configuration
JWT_SECRET=galaxy_panel_jwt_secret_key_change_this_in_production_123456789
JWT_EXPIRES_IN=24h
BCRYPT_ROUNDS=12

# Redis Configuration (Optional - disabled for development)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# HestiaCP Configuration (Optional - can be configured later)
HESTIA_HOST=localhost
HESTIA_PORT=8083
HESTIA_USERNAME=admin
HESTIA_PASSWORD=your_hestia_password
HESTIA_PROTOCOL=https

# Emulator Configuration
EMULATOR_IP=0.0.0.0
EMULATOR_BASE_PATH=/opt/emulator-base

# CMS Configuration
CMS_UPLOAD_PATH=./uploads/cms

# WHMCS Configuration (Optional)
WHMCS_URL=https://your-whmcs.com/includes/api.php
WHMCS_USERNAME=your_whmcs_username
WHMCS_PASSWORD=your_whmcs_password
WHMCS_IDENTIFIER=your_api_identifier
WHMCS_SECRET=your_api_secret

# Upload Configuration
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=jpg,jpeg,png,gif,pdf,zip,tar.gz,jar

# Badge Upload Configuration
BADGES_UPLOAD_PATH=./uploads/badges
BADGES_MAX_FILE_SIZE=1048576
BADGES_ALLOWED_EXTENSIONS=png,jpg,jpeg,gif,svg
BADGES_CODE_PREFIX=BDG_
BADGES_ENABLE_VIRUS_SCAN=true
BADGES_ENABLE_DUPLICATE_CHECK=true

# Logging
LOG_LEVEL=info

# CORS - Allow frontend development server
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100

# Password Hash Method (bcrypt for security)
PASSWORD_HASH=bcrypt

# Monitoring
MONITORING_ENABLED=true
MONITORING_METRICS_INTERVAL=60
```

### 4. Executar Migrações
```bash
# Executar migrações para criar tabelas
npm run migrate
```

### 5. Iniciar Backend
```bash
# Desenvolvimento com hot-reload
npm run dev

# Ou build e start
npm run build
npm start
```

## 🔗 Endpoints Disponíveis

### Autenticação
- `POST /api/auth/login` - Login de usuários
- `GET /api/auth/verify` - Verificar token JWT

### Área do Cliente
- `GET /api/badges` - Listar emblemas
- `POST /api/badges` - Criar emblema
- `PUT /api/badges/{id}` - Editar emblema
- `DELETE /api/badges/{id}` - Excluir emblema
- `POST /api/emulator/start` - Ligar emulador
- `POST /api/emulator/stop` - Desligar emulador
- `POST /api/emulator/restart` - Reiniciar emulador
- `GET /api/backups/user/my-backups` - Listar backups

### Área do Revendedor
- `GET /api/servers` - Listar servidores
- `POST /api/servers` - Criar servidor
- `PUT /api/servers/{id}` - Editar servidor
- `DELETE /api/servers/{id}` - Excluir servidor
- `POST /api/servers/{id}/suspend` - Suspender servidor
- `POST /api/servers/{id}/activate` - Ativar servidor

### Área do Admin
- Todos os endpoints acima +
- `GET /api/users` - Listar usuários
- `POST /api/users` - Criar usuário
- `PUT /api/users/{id}` - Editar usuário
- `GET /api/stats` - Estatísticas globais
- `GET /api/audit` - Logs de auditoria

## 🔒 Usuários de Teste

Após executar as migrações, estarão disponíveis:

| Tipo | Usuário | Senha | Descrição |
|------|---------|-------|-----------|
| Admin | admin | admin123 | Administrador completo |
| Reseller | reseller | reseller123 | Revendedor de exemplo |
| Client | client | client123 | Cliente de exemplo |

## 🧪 Testes

```bash
# Executar todos os testes
npm test

# Executar testes com coverage
npm run test:coverage
```

## 📊 Monitoramento

- **Health Check**: `GET /health`
- **Métricas**: `GET /metrics`
- **Logs**: Verificar pasta `backend/logs/`

## 🔧 Desenvolvimento

### Adicionando Novos Endpoints

1. **Criar Controller** (`src/controllers/NomeController.ts`)
```typescript
export class NomeController {
  async index(req: Request, res: Response) {
    // Lógica aqui
  }
}
```

2. **Criar Rotas** (`src/routes/nome.ts`)
```typescript
import { Router } from 'express'
import { NomeController } from '@/controllers/NomeController'

const router = Router()
const controller = new NomeController()

router.get('/', controller.index.bind(controller))

export default router
```

3. **Registrar Rotas** (`src/routes/index.ts`)
```typescript
import nomeRoutes from './nome'
// ...
router.use('/nome', nomeRoutes)
```

## 🚀 Produção

### Build
```bash
npm run build
```

### PM2 (Recomendado)
```bash
npm install -g pm2
pm2 start dist/index.js --name galaxy-panel
pm2 startup
pm2 save
```

### Docker
```bash
# Build da imagem
docker build -t galaxy-panel-backend ./backend

# Executar container
docker run -d \
  --name galaxy-panel \
  -p 3000:3000 \
  --env-file ./backend/.env \
  galaxy-panel-backend
```

## 🔍 Troubleshooting

### Erro: "ER_ACCESS_DENIED_ERROR"
- Verificar credenciais do MySQL no `.env`
- Garantir que o usuário tem permissões no banco

### Erro: "Port 3000 already in use"
```bash
# Encontrar processo
lsof -i :3000

# Matar processo
kill -9 <PID>
```

### Erro: "CORS error"
- Verificar `CORS_ORIGINS` no `.env`
- Adicionar URL do frontend à lista

## 📁 Estrutura dos Arquivos

```
## 🏷️ Sistema de Badges (Emblemas)

### Funcionalidades Implementadas

- ✅ **Prefixo baseado no username**: Códigos gerados automaticamente usando username do cliente como prefixo
- ✅ **Nomes sempre em maiúsculo**: Tanto códigos quanto nomes são convertidos para maiúsculo
- ✅ **Apenas GIF suportado**: Sistema otimizado exclusivamente para arquivos GIF
- ✅ **Verificação de duplicatas por nome**: Impede criação de badges com nomes idênticos
- ✅ **Upload seguro com validação**: Verificação de tipo, tamanho e segurança de arquivos
- ✅ **Verificação antivírus integrada**: Usa ClamAV para escanear arquivos (opcional)
- ✅ **API compatível com frontend**: Suporte aos campos esperados pela interface

## 🗄️ Sistema de Releases de Banco de Dados

### Funcionalidades Implementadas

- ✅ **Upload de arquivos SQL**: Admin pode fazer upload de releases de banco de dados
- ✅ **Sistema "Latest Active"**: Sempre usa o último arquivo enviado como ativo
- ✅ **Integração com criação de hotéis**: Novos hotéis usam o release ativo
- ✅ **Integração com reinstalação**: Reinstalações usam o release ativo
- ✅ **Histórico completo**: Mantém todos os releases para auditoria
- ✅ **Download de releases**: Possibilidade de baixar qualquer release
- ✅ **Controle de status**: Ativar/desativar releases manualmente

### Configurações de Ambiente

```bash
# Badge Upload Configuration
BADGES_UPLOAD_PATH=./uploads/badges          # Diretório de upload
BADGES_MAX_FILE_SIZE=1048576                 # Tamanho máximo (1MB)
BADGES_ENABLE_VIRUS_SCAN=true                # Habilitar verificação antivírus
BADGES_ENABLE_DUPLICATE_CHECK=true           # Verificar duplicatas por nome

# Database Releases Configuration
DATABASE_RELEASES_DIR=./uploads/database-releases  # Diretório de upload
DATABASE_MAX_FILE_SIZE=52428800             # Tamanho máximo (50MB)
```

### Como Funciona

#### Sistema de Badges

1. **Criação de Badge**:
   - Código é gerado automaticamente usando username como prefixo (ex: `PEDRO_VIP_USER`)
   - Nome é convertido para maiúsculo automaticamente
   - Nome é verificado para evitar duplicatas
   - Descrição é opcional

2. **Upload de Imagem**:
   - **Apenas arquivos GIF são aceitos**
   - Arquivo é validado (tipo, tamanho, integridade)
   - Verificação antivírus (se habilitada)
   - Nome do arquivo é gerado em maiúsculo (ex: `BADGE_PEDRO_VIP_USER_1234567890.GIF`)

3. **API para Clientes**:
   - Endpoint `/user-api/badges` para upload via API do cliente
   - Compatível com formulários multipart
   - Retorna badge criado com imagem

#### Sistema de Releases de Banco

1. **Upload de Release**:
   - Admin faz upload de arquivo SQL através do painel
   - Arquivo é validado (tipo .sql, tamanho máximo)
   - Novo release é automaticamente definido como "ativo"

2. **Sistema Latest Active**:
   - Sempre apenas um release ativo por vez
   - Novo upload desativa automaticamente o anterior
   - Release ativo é usado para criação/reinstalação de hotéis

3. **Integração com Hotéis**:
   - **Criação**: Novos hotéis executam o SQL do release ativo
   - **Reinstalação**: Comando de reinstalar usa o release ativo
   - API endpoint: `POST /api/database/execute-active/:serverId`

#### Controle de Recursos por Revendedor

1. **Limites de Recursos**:
   - **Hotéis**: Controle baseado no plano (max_hotels)
   - **Espaço em Disco**: Controle baseado no plano (espaco)
   - **RAM**: Controle baseado no plano (memoria_ram_emulador)
   - Campo `used_memory` na tabela `reseller_accounts`

2. **Atualização Automática**:
   - **Criação de servidor**: Incrementa `used_memory` do revendedor
   - **Remoção de servidor**: Decrementa `used_memory` do revendedor
   - **Suspensão de servidor**: Decrementa `used_memory` (servidor parado)
   - **Ativação de servidor**: Incrementa `used_memory` (servidor ligado)

3. **Verificação de Limites**:
   - Método `checkLimits()` verifica todos os recursos
   - API retorna informações específicas sobre limites atingidos
   - Prevenção de criação quando limites são excedidos

#### Sistema de Revenda

1. **Planos Compartilhados**:
   - Revendedores usam os planos da tabela `plans` (administradores)
   - Não há planos customizados para revendedores
   - Limites baseados nos planos de admin (sem limite de hotéis)

2. **Controle de RAM por Revendedor**:
   - **Campo `used_memory`** adicionado à tabela `reseller_accounts`
   - Controle automático de RAM alocada pelos servidores
   - Limite baseado no campo `memoria_ram_emulador` dos planos
   - Atualização automática ao criar/remover/suspender/ativar servidores

3. **Gestão de Contas**:
   - CRUD completo de contas de revendedores
   - Controle de limites baseado no plano atribuído
   - Autenticação própria para revendedores

4. **Dashboard e Limites**:
   - Interface para revendedores acompanharem uso
   - Controle automático de limites por plano (hotéis, espaço em disco, RAM)
   - Estatísticas de uso em tempo real

5. **API de Revendedor Completa**:
   - **Servidores**: GET /api/servers, POST /api/servers, GET /api/servers/:id, PUT /api/servers/:id/suspend, PUT /api/servers/:id/activate, DELETE /api/servers/:id
   - **Planos**: GET /api/plans (apenas leitura)
   - **Revendedores**: GET /api/resellers (apenas admin)
   - **Mensagens**: POST /api/messages (apenas admin)
   - **Estatísticas**: GET /api/stats (apenas admin)
   - **Emulador**: GET /api/emulator/status, POST /api/emulator/start, POST /api/emulator/stop, POST /api/emulator/restart
   - **Badges**: GET /api/badges, POST /api/badges, DELETE /api/badges/:code
   - Controle de limites automático antes de operações

6. **Limites Verificados**:
   - **Criação de servidores**: Verifica hotéis, espaço em disco e RAM disponíveis
   - **Alteração de plano**: Verifica se o novo plano suporta servidores existentes
   - **Mensagens específicas**: Indica qual limite foi atingido (hotéis, espaço, RAM)

### Verificação de Antivírus

O sistema usa ClamAV para escanear arquivos. Instale o ClamAV:

```bash
# Ubuntu/Debian
sudo apt install clamav clamav-daemon

# CentOS/RHEL
sudo yum install clamav clamav-scanner

# macOS
brew install clamav

# Windows - use Docker
docker run --name clamav -d -p 3310:3310 mkodockx/docker-clamav
```

### Estrutura de Diretórios

```
backend/
├── src/
│   ├── app.ts              # Configuração Express
│   ├── index.ts            # Ponto de entrada
│   ├── config/             # Configurações
│   ├── controllers/        # Lógica dos endpoints
│   ├── middleware/         # Middlewares customizados
│   ├── models/             # Modelos de dados
│   ├── routes/             # Definições de rotas
│   ├── services/           # Regras de negócio
│   │   ├── BadgeService.ts         # Serviço principal de badges
│   │   └── BadgeSecurityService.ts # Serviço de segurança e validação
│   ├── migrations/         # Scripts SQL
│   ├── types/              # Tipos TypeScript
│   └── utils/              # Utilitários
├── uploads/                # Arquivos enviados
│   ├── badges/             # Imagens de badges
│   └── database-releases/  # Arquivos SQL de releases
```
├── logs/                   # Logs da aplicação
├── .env                    # Variáveis de ambiente
└── package.json            # Dependências
```

---

**Backend pronto para integração com o frontend!** 🎉
