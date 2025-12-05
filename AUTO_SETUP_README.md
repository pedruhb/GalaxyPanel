# 🚀 GalaxyPanel v2 - Configuração Automática

## 📋 Visão Geral

O GalaxyPanel v2 agora possui **configuração completamente automática**! Não é mais necessário configurar banco de dados, usuários ou executar migrações manualmente.

## ⚡ Instalação Automática (Recomendado)

### Pré-requisitos
- **Node.js 18+** instalado
- **MySQL/MariaDB** rodando (porta 3306)
- **Git** instalado

### Passos Automáticos

1. **Clone o repositório:**
```bash
git clone <url-do-repositorio>
cd galaxy-panel-v2
```

2. **Execute a configuração automática:**
```bash
npm run auto-setup
```

### Verificar se tudo está funcionando:

```bash
npm run check-setup
```

### O que o Auto-Setup faz automaticamente:

✅ **Instala todas as dependências** (backend + frontend)
✅ **Cria o banco de dados** `galaxypanel` automaticamente
✅ **Cria usuário MySQL** `galaxy_root` com permissões globais
✅ **Executa todas as migrações** (cria todas as tabelas)
✅ **Insere dados iniciais:**
   - Administrador: `admin` / `admin123`
   - 3 planos de revendedor (Starter, Professional, Enterprise)
✅ **Cria arquivo .env** automaticamente
✅ **Constrói o frontend** para desenvolvimento

### Após a instalação:

```bash
# Iniciar em desenvolvimento
npm run start:dev

# Ou apenas backend
npm run dev:backend

# Ou apenas frontend
npm run dev:frontend
```

## 🌐 Acesso

- **Frontend:** http://localhost:5173
- **API:** http://localhost:3000
- **Health Check:** http://localhost:3000/health
- **Admin Login:** admin / admin123

## 🔧 Configuração Manual (Alternativa)

Se preferir configurar manualmente:

1. **Instalar dependências:**
```bash
npm install
npm run install:backend
npm run install:frontend
```

2. **Configurar MySQL:**
```sql
CREATE DATABASE galaxypanel;
CREATE USER 'galaxy_root'@'localhost' IDENTIFIED BY '';
GRANT ALL PRIVILEGES ON *.* TO 'galaxy_root'@'localhost' WITH GRANT OPTION;
FLUSH PRIVILEGES;
```

3. **Executar migrações:**
```bash
npm run migrate
```

4. **Criar arquivo .env:**
```bash
cp backend/env.example backend/.env
# Edite as configurações conforme necessário
```

## 📊 Estrutura Criada Automaticamente

### Banco de Dados
- `galaxypanel` - Banco principal
- Todas as tabelas criadas via migrations
- Dados iniciais inseridos

### Usuários
- **Admin:** admin@galaxypanel.com / admin123
- **Planos:** Starter (9.99), Professional (19.99), Enterprise (39.99)

### Arquivos
- `backend/.env` - Configurações do ambiente
- `frontend/.env` - Configurações do frontend

## 🚨 Solução de Problemas

### Erro: "Access denied for user"
- Certifique-se que MySQL/MariaDB está rodando
- Verifique se a porta 3306 não está bloqueada
- No Windows, use XAMPP ou instale MySQL

### Erro: "Can't connect to MySQL"
- Inicie o serviço MySQL: `sudo systemctl start mysql` (Linux)
- No Windows: inicie o XAMPP ou MySQL service

### Erro: "Node.js version too old"
- Atualize para Node.js 18+: https://nodejs.org/

## 🌐 Estrutura da API

### 📋 Organização por Contexto

A API está organizada por tipo de usuário para evitar conflitos:

- **`/`** - Rotas públicas e de usuários finais
- **`/admin/`** - Rotas exclusivas de administradores
- **`/reseller/`** - Rotas de revendedores (futuro)

### 🔗 Endpoints Principais

#### Autenticação (Público)
- `POST /auth/login` - Login de cliente final
- `POST /auth/admin/login` - Login de administrador
- `POST /auth/reseller/login` - Login de revendedor
- `POST /auth/forgot-password` - Esqueci senha
- `POST /auth/reset-password` - Reset de senha
- `POST /auth/refresh` - Renovar token
- `GET /auth/verify` - Verificar token
- `POST /auth/logout` - Logout

#### Sistema de Sessões Separadas
A API implementa 3 tipos de sessão independentes:
- **Cliente**: Acesso às funcionalidades de usuário final
- **Admin**: Acesso total ao painel administrativo
- **Revendedor**: Acesso às funcionalidades de revenda

Cada tipo de sessão gera tokens específicos que não interferem entre si.

#### Usuários Finais (/)
- `GET /servers` - Lista servidores do usuário
- `POST /servers` - Criar servidor
- `GET /servers/:id` - Detalhes do servidor
- `PUT /servers/:id` - Atualizar servidor
- `DELETE /servers/:id` - Deletar servidor
- `POST /servers/:id/start|stop|restart` - Controle do servidor
- `GET /servers/:id/status` - Status do servidor
- `GET /servers/:id/logs` - Logs do servidor
- `GET /backups` - Lista backups
- `POST /backups` - Criar backup
- `GET /backups/:id/download` - Download backup
- `POST /file-manager` - Gerenciador de arquivos (elFinder)
- `GET /logs` - Logs do usuário
- `GET /logs/console` - Logs do console
- `GET /logs/conversation` - Logs de conversas
- `GET /mobis` - Lista móbis
- `POST /mobis` - Criar móbi
- `GET /mobis/:id` - Detalhes do móbi
- `PUT /mobis/:id` - Atualizar móbi
- `DELETE /mobis/:id` - Deletar móbi
- `GET /profile` - Perfil do usuário
- `GET /permissions` - Permissões do usuário
- `PUT /profile` - Atualizar perfil
- `PUT /password` - Alterar senha
- `GET /badges` - Emblemas disponíveis
- `GET /badges/user/me` - Emblemas do usuário
- `GET /plugins` - Plugins disponíveis
- `GET /plugins/:id` - Detalhes do plugin
- `GET /plugins/:id/config` - Configuração do plugin
- `GET /texts` - Textos do sistema
- `GET /texts/:key` - Texto específico
- `GET /texts/category/:category` - Textos por categoria
- `POST /texts/validate` - Validar texto
- `GET /emulator-config` - Configurações do emulador
- `GET /emulator-config/:key` - Configuração específica
- `GET /emulator-config/categories/*` - Configurações por categoria
- `POST /emulator-config/validate` - Validar configuração
- `GET /api/status` - Status da API
- `GET /api/stats` - Estatísticas
- `GET /api/server-info` - Informações do servidor
- `POST /reinstall/cms` - Reinicializar CMS
- `POST /reinstall/database` - Reinicializar database
- `POST /reinstall/emulator` - Reinicializar emulador

#### Revendedores (/resellers)
- `GET /resellers/accounts` - Contas de revendedores
- `POST /resellers/accounts` - Criar conta revendedor
- `PUT /resellers/accounts/:id` - Atualizar revendedor
- `DELETE /resellers/accounts/:id` - Deletar revendedor

#### Administradores (/admin)
- `GET /admin/stats` - Estatísticas do sistema
- `GET /admin/recent-hotels` - Hotéis recentes
- `GET /admin/recent-logs` - Logs recentes

**Gerenciamento de Servidores:**
- `POST /admin/servers/:server_id/impersonate` - Personificar usuário
- `GET /admin/emulator` - Emuladores
- `POST /admin/emulator/:serverId/start` - Iniciar emulador

**Backups:**
- `GET /admin/backups` - Lista backups
- `POST /admin/backups` - Criar backup
- `GET /admin/backups/:id/download` - Download backup

**CMS:**
- `GET /admin/cms` - Lista CMS
- `POST /admin/cms` - Upload CMS
- `PUT /admin/cms/:id` - Atualizar CMS
- `DELETE /admin/cms/:id` - Deletar CMS
- `PATCH /admin/cms/:id/default` - Definir como padrão

**Planos:**
- `GET /admin/plans` - Lista planos
- `POST /admin/plans` - Criar plano
- `PUT /admin/plans/:id` - Atualizar plano
- `DELETE /admin/plans/:id` - Deletar plano
- `GET /admin/plans/hestia-packages` - Pacotes HestiaCP

**Releases de Database:**
- `GET /admin/database` - Lista releases
- `POST /admin/database` - Upload release
- `GET /admin/database/:id/download` - Download release

**Auditoria:**
- `GET /admin/audit` - Logs de auditoria
- `POST /admin/audit/impersonate/start` - Iniciar personificação
- `POST /admin/audit/cleanup` - Limpar logs antigos

**Usuários:**
- `GET /admin/users` - Lista usuários
- `POST /admin/users` - Criar usuário
- `PUT /admin/users/:id` - Atualizar usuário
- `DELETE /admin/users/:id` - Deletar usuário

**Plugins:**
- `GET /admin/plugins` - Lista plugins
- `POST /admin/plugins` - Criar plugin
- `PUT /admin/plugins/:id` - Atualizar plugin
- `DELETE /admin/plugins/:id` - Deletar plugin

**Emblemas:**
- `GET /admin/badges` - Lista emblemas
- `POST /admin/badges` - Criar emblema
- `PUT /admin/badges/:id` - Atualizar emblema
- `DELETE /admin/badges/:id` - Deletar emblema

**Textos do Emulador:**
- `GET /admin/texts` - Lista textos
- `PUT /admin/texts/:key` - Atualizar texto
- `GET /admin/texts/export/all` - Exportar textos

**Configurações do Emulador:**
- `GET /admin/emulator-config` - Lista configurações
- `PUT /admin/emulator-config/:key` - Atualizar configuração
- `POST /admin/emulator-config` - Criar configuração

**Gestão de Usuários (Emulador):**
- `GET /admin/user-management/users` - Lista usuários emulador
- `GET /admin/user-management/rooms` - Lista quartos
- `POST /admin/user-management/rooms/:roomId/kick/:userId` - Expulsar usuário

**Mensagens do Sistema:**
- `GET /admin/messages` - Lista mensagens
- `POST /admin/messages` - Criar mensagem
- `PUT /admin/messages/:id` - Atualizar mensagem
- `DELETE /admin/messages/:id` - Deletar mensagem

**API Keys:**
- `GET /admin/api-keys` - Lista chaves API
- `POST /admin/api-keys` - Criar chave API
- `POST /admin/api-keys/regenerate` - Regenerar chave

### 📝 Exemplos de Uso

```bash
# Login de Cliente Final
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"cliente","password":"senha123"}'

# Login de Administrador
curl -X POST http://localhost:3000/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Login de Revendedor
curl -X POST http://localhost:3000/auth/reseller/login \
  -H "Content-Type: application/json" \
  -d '{"username":"revendedor","password":"senha123"}'

# Listar servidores (Cliente - token de cliente)
curl -X GET http://localhost:3000/servers \
  -H "Authorization: Bearer CLIENT_TOKEN"

# Listar CMS (Admin - token de admin)
curl -X GET http://localhost:3000/admin/cms \
  -H "Authorization: Bearer ADMIN_TOKEN"

# Dashboard revendedor (Revendedor - token de revendedor)
curl -X GET http://localhost:3000/resellers/dashboard \
  -H "Authorization: Bearer RESELLER_TOKEN"
```

## 🎯 Próximos Passos

Após a instalação, você pode:

1. **Acessar o painel** com admin/admin123
2. **Criar revendedores** via interface
3. **Configurar servidores** e CMS
4. **Personalizar configurações** no arquivo .env

## 📞 Suporte

Para problemas, verifique:
- Logs em `backend/logs/`
- Status da API: `http://localhost:3000/health`
- Documentação em `docs/`
