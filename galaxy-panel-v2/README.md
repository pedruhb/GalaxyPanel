# GalaxyPanel v2

Painel de gerenciamento moderno para servidores Habbo Hotel, desenvolvido em Node.js/TypeScript com Vue.js e PrimeVue.

## 🚀 Instalação Rápida

Para instalar em **Ubuntu 22.04**, siga o guia completo:
- 📖 **[Guia de Instalação Ubuntu 22.04](INSTALL-UBUNTU.md)** - Passo a passo detalhado com HestiaCP, ClamAV e todas as dependências
- 🐳 **[Docker](README-DEPLOY.md#docker)** - Implantação com containers
- 📋 **[PM2](README-DEPLOY.md#pm2)** - Gerenciamento de processos

### Instalação Express
```bash
# 1. Clonar repositório
git clone https://github.com/seu-usuario/galaxy-panel-v2.git
cd galaxy-panel-v2

# 2. Instalar dependências
npm run install:all

# 3. Configurar MySQL e banco de dados
# - Instale MySQL Server (Windows: https://dev.mysql.com/downloads/installer/)
# - Configure as credenciais no arquivo backend/.env
# - Execute: npm run check-db (para verificar e criar banco)

# 4. Executar migrações
npm run migrate

# 5. Iniciar (desenvolvimento)
npm start

# Ou para produção (backend + desenvolvimento frontend)
./start-prod.sh --migrate  # Backend em produção
# Frontend: npm run dev:frontend (desenvolvimento - única opção)
```

## ⚠️ Status Atual

### ✅ **Funcionalidades Implementadas**
- ✅ **Sistema de Auditoria Completo** - Logs, personificação, relatórios
- ✅ **Backend API** - Node.js + TypeScript + Express
- ✅ **Frontend Vue.js** - Interface moderna com PrimeVue
- ✅ **Sistema de Plugins** - Upload seguro com validação JAR
- ✅ **Integração HestiaCP** - Gerenciamento de hospedagem
- ✅ **Controle de Emulador** - Gestão completa via screen sessions
- ✅ **API Externa para Usuários** - Gerenciamento remoto via API keys
- ✅ **Autenticação JWT** - Sistema seguro de login
- ✅ **Migrações de Banco** - Scripts funcionais

### ❌ **Limitações Conhecidas**
- ❌ **Build de Produção Frontend** - **NÃO DISPONÍVEL** devido a incompatibilidade com esbuild
  - ✅ **Solução**: Use **exclusivamente** o modo desenvolvimento: `npm run dev:frontend`
  - 🔧 **Status**: Problema fundamental identificado, frontend funciona apenas em desenvolvimento
  - 📝 **Nota**: O backend tem build de produção funcional
  - ❌ Build falha com erro JSON (investigação em andamento)
  - 🔧 **Solução**: Usar modo desenvolvimento (totalmente funcional)

### 🚀 **Opções de Execução**

#### **Desenvolvimento (Recomendado)**
```bash
# Linux/macOS
npm start
# ou
./start.sh

# Windows
npm start
# ou
start.bat
```

#### **Produção (Backend Apenas)**
```bash
# Linux/macOS
./start-prod.sh

# Windows
start-prod.bat

# Ou manualmente
cd backend && npm run build && npm start
```

#### **Execução Separada**
```bash
# Backend apenas
npm run backend:only

# Frontend apenas
npm run frontend:only

# Ambos simultaneamente
npm run start:simple
```

## 🚀 Características

- **Backend Moderno**: Node.js com TypeScript, Express e arquitetura modular
- **Frontend Responsivo**: Vue.js 3 com PrimeVue e design mantido do painel original
- **Integração HestiaCP**: Gerenciamento completo de hospedagem
- **Controle de Emulador**: Sistema avançado com screen sessions e controle em tempo real
- **Gestão de CMS**: Upload, configuração e instalação automática
- **Terminal em Tempo Real**: Visualização do console do emulador
- **Sistema de Plugins**: Gestão de plugins do emulador Arcturus
- **Sistema de Usuários e Permissões**: Controle granular de acesso
- **Sistema de Logs e Auditoria**: Rastreamento completo de ações
- **Sistema de Backups**: Backup e restauração de bancos e arquivos
- **Sistema VIP**: Gerenciamento de assinaturas e benefícios
- **Sistema de Raros**: Catálogo e vendas de itens raros
- **API RESTful**: Endpoints bem documentados
- **Autenticação JWT**: Sistema seguro de autenticação com refresh tokens
- **Logs Estruturados**: Winston para logging avançado
- **Otimização Linux**: Desenvolvido especificamente para ambiente Linux/HestiaCP

## 🏗️ Arquitetura

```
galaxy-panel-v2/
├── backend/                    # API Node.js/TypeScript
│   ├── src/
│   │   ├── config/            # Configurações (DB, JWT, etc.)
│   │   ├── controllers/       # Controladores da API
│   │   ├── middleware/        # Middlewares (auth, validation)
│   │   ├── models/           # Interfaces e tipos TypeScript
│   │   ├── routes/           # Definição das rotas
│   │   ├── services/         # Lógica de negócio
│   │   ├── types/            # Tipos TypeScript globais
│   │   └── utils/            # Utilitários (logger, etc.)
│   ├── package.json
│   └── tsconfig.json
├── frontend/                  # Interface Vue.js
│   ├── src/
│   │   ├── components/       # Componentes Vue
│   │   ├── views/           # Páginas/Views
│   │   ├── layouts/         # Layouts da aplicação
│   │   ├── router/          # Configuração de rotas
│   │   └── assets/          # Estilos e assets
│   ├── package.json
│   └── vite.config.ts
├── whmcs-plugin/            # Plugin de integração WHMCS
├── install.sh               # Script de instalação Linux
├── galaxy-panel.service     # Serviço systemd
├── nginx.conf              # Configuração Nginx
└── README.md
```

## 🔌 APIs Disponíveis

### Autenticação
- `POST /api/auth/login` - Login de usuário
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/verify` - Verificar token

### Usuários
- `GET /api/users` - Listar usuários (admin)
- `GET /api/users/profile` - Perfil do usuário atual
- `GET /api/users/permissions` - Permissões do usuário atual
- `POST /api/users` - Criar usuário (admin)
- `PUT /api/users/:id` - Atualizar usuário
- `DELETE /api/users/:id` - Remover usuário (admin)

### Permissões
- `GET /api/permissions` - Listar permissões disponíveis
- `GET /api/permissions/:planId` - Permissões de um plano
- `PUT /api/permissions/:planId` - Atualizar permissões
- `POST /api/permissions/:planId` - Criar permissões padrão

### Logs
- `GET /api/logs` - Listar logs
- `GET /api/logs/admin` - Listar logs de admin
- `GET /api/logs/stats` - Estatísticas de logs
- `GET /api/logs/export` - Exportar logs para CSV

### Backups
- `GET /api/backups` - Listar backups
- `POST /api/backups` - Criar backup
- `POST /api/backups/restore` - Restaurar backup
- `GET /api/backups/:id/download` - Download de backup
- `DELETE /api/backups/:id` - Deletar backup

### Plugins
- `GET /api/plugins` - Listar plugins
- `POST /api/plugins/upload` - Upload de plugin
- `POST /api/plugins/:id/enable` - Habilitar plugin
- `POST /api/plugins/:id/disable` - Desabilitar plugin
- `PUT /api/plugins/:id/config` - Atualizar configuração

### Sistema VIP
- `GET /api/vip/plans` - Listar planos VIP
- `POST /api/vip/plans` - Criar plano VIP
- `GET /api/vip/users` - Listar usuários VIP
- `POST /api/vip/users` - Adicionar usuário VIP
- `DELETE /api/vip/users/:id` - Remover usuário VIP

### Sistema de Raros
- `GET /api/rares` - Listar itens raros
- `POST /api/rares` - Adicionar item raro
- `POST /api/rares/:id/image` - Upload de imagem
- `GET /api/rares/sales/list` - Listar vendas
- `POST /api/rares/sales` - Registrar venda
- `GET /api/rares/stats/overview` - Estatísticas

### Emulador
- `GET /api/emulator/status/:serverId` - Status do emulador
- `POST /api/emulator/start/:serverId` - Iniciar emulador
- `POST /api/emulator/stop/:serverId` - Parar emulador
- `POST /api/emulator/restart/:serverId` - Reiniciar emulador

### CMS
- `GET /api/cms` - Listar CMS disponíveis
- `POST /api/cms/upload` - Upload de CMS
- `POST /api/cms/install` - Instalar CMS

### Textos do Emulador
- `GET /api/texts` - Listar textos
- `PUT /api/texts/:key` - Atualizar texto
- `POST /api/texts/import` - Importar textos
- `GET /api/texts/integrity/check` - Verificar integridade

### Configurações do Emulador
- `GET /api/emulator-config` - Listar configurações
- `PUT /api/emulator-config/:key` - Atualizar configuração
- `PUT /api/emulator-config/bulk/update` - Atualização em lote
- `POST /api/emulator-config/import` - Importar configurações

### Emblemas
- `GET /api/badges` - Listar emblemas
- `POST /api/badges` - Criar emblema
- `POST /api/badges/assign` - Atribuir emblema
- `GET /api/badges/user/:userId` - Emblemas do usuário

### Catálogo
- `GET /api/catalog/pages` - Listar páginas do catálogo
- `GET /api/catalog/items` - Listar itens do catálogo
- `POST /api/catalog/pages` - Criar página
- `POST /api/catalog/items` - Criar item

### Gerenciador de Arquivos
- `GET /api/file-manager/session` - Criar sessão
- `GET /api/file-manager/files` - Listar arquivos
- `POST /api/file-manager/upload` - Upload de arquivo
- `DELETE /api/file-manager/files` - Deletar arquivo

### Filtros de Palavras
- `GET /api/filters` - Listar filtros
- `POST /api/filters` - Criar filtro
- `PUT /api/filters/:id` - Atualizar filtro
- `DELETE /api/filters/:id` - Deletar filtro
- `POST /api/filters/check` - Verificar texto
- `GET /api/filters/export/all` - Exportar filtros

### Moderação
- `GET /api/moderation/bans` - Listar bans
- `POST /api/moderation/bans` - Criar ban
- `POST /api/moderation/bans/:id/revoke` - Revogar ban
- `GET /api/moderation/bans/check` - Verificar ban
- `GET /api/moderation/mutes` - Listar mutes
- `POST /api/moderation/mutes` - Criar mute
- `POST /api/moderation/mutes/:id/revoke` - Revogar mute
- `GET /api/moderation/mutes/check/:user_id` - Verificar mute
- `GET /api/moderation/kicks` - Listar kicks
- `POST /api/moderation/kicks` - Aplicar kick

### Gerenciamento de Usuários
- `GET /api/user-management/users` - Listar usuários
- `GET /api/user-management/users/search/:identifier` - Buscar usuário
- `PUT /api/user-management/users/:userId` - Atualizar usuário
- `GET /api/user-management/users/:userId/inventory` - Inventário do usuário
- `POST /api/user-management/users/:userId/inventory/give` - Dar item
- `POST /api/user-management/users/:userId/inventory/remove` - Remover item
- `GET /api/user-management/staff` - Listar staff
- `GET /api/user-management/rooms` - Listar quartos
- `PUT /api/user-management/rooms/:roomId` - Atualizar quarto
- `POST /api/user-management/rooms/:roomId/kick/:userId` - Kick do quarto
- `POST /api/user-management/rooms/:roomId/ban/:userId` - Ban do quarto

### Mobis (Móveis)
- `GET /api/mobis` - Listar mobis
- `GET /api/mobis/:id` - Buscar mobi
- `POST /api/mobis` - Criar mobi
- `PUT /api/mobis/:id` - Atualizar mobi
- `DELETE /api/mobis/:id` - Deletar mobi
- `GET /api/mobis/similar/:spriteId` - Buscar similares
- `GET /api/mobis/export/all` - Exportar mobis
- `POST /api/mobis/import` - Importar mobis

### Sistema de Revendedores
- `GET /api/resellers/plans` - Listar planos de revendedor
- `POST /api/resellers/plans` - Criar plano
- `PUT /api/resellers/plans/:id` - Atualizar plano
- `DELETE /api/resellers/plans/:id` - Deletar plano
- `GET /api/resellers/accounts` - Listar contas de revendedor
- `POST /api/resellers/accounts` - Criar conta de revendedor
- `PUT /api/resellers/accounts/:id` - Atualizar conta
- `DELETE /api/resellers/accounts/:id` - Deletar conta
- `GET /api/resellers/dashboard` - Dashboard do revendedor
- `GET /api/resellers/limits/:reseller_id` - Verificar limites
- `GET /api/resellers/stats` - Estatísticas dos revendedores
- `POST /api/resellers/login` - Login de revendedor

### Admin/Servidores
- `GET /api/admin/servers` - Listar servidores
- `POST /api/admin/servers` - Criar servidor
- `PUT /api/admin/servers/:id` - Atualizar servidor

## 🔑 API Externa para Usuários

O GalaxyPanel inclui uma API completa para que usuários possam gerenciar seus hotéis remotamente através de API keys seguras.

### Gerenciamento de API Keys

Acesse o painel em **Admin → API Keys** para:
- Criar/remover API keys
- Definir permissões específicas
- Configurar expiração
- Monitorar uso e estatísticas

### Endpoints Disponíveis

#### Emulador
```http
GET  /user-api/emulator/status   # Status do emulador
POST /user-api/emulator/start    # Iniciar emulador
POST /user-api/emulator/stop     # Parar emulador
POST /user-api/emulator/restart  # Reiniciar emulador
```

#### Badges
```http
GET    /user-api/badges          # Listar badges
POST   /user-api/badges          # Upload de badge
DELETE /user-api/badges/{code}   # Deletar badge
```

### Exemplo de Uso em PHP

```php
<?php
$apiKey = 'sua-api-key-aqui';
$url = 'https://seu-dominio.com/user-api/emulator/status';

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'X-API-Key: ' . $apiKey
]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

$response = curl_exec($ch);
$data = json_decode($response, true);

if ($data['success']) {
    echo "Status: " . $data['data']['status'];
} else {
    echo "Erro: " . $data['message'];
}
?>
```

**📁 Arquivo completo de exemplo:** `examples/php/api_example.php`

### Segurança da API
- ✅ Autenticação via API keys no header `X-API-Key`
- ✅ Controle granular de permissões
- ✅ Logs detalhados de todas as requisições
- ✅ Rate limiting inteligente
- ✅ Validação de expiração das keys

---

## 📋 Funcionalidades Implementadas

### 🔐 Sistema de Usuários e Permissões
- **Autenticação JWT** com refresh tokens
- **Controle de permissões** granular por plano
- **Perfis de usuário** (Admin, Moderator)
- **Middleware de autorização** baseado em roles e permissões
- **Gestão de usuários** completa (CRUD)

### 📊 Sistema de Logs e Auditoria
- **Logs estruturados** com Winston
- **Rastreamento de ações** de usuários e sistema
- **Logs de admin** separados
- **Filtros avançados** por data, usuário, ação
- **Export para CSV**
- **Limpeza automática** de logs antigos

### 💾 Sistema de Backups
- **Backup de banco de dados** MySQL
- **Backup de arquivos** via SSH/SCP
- **Backup completo** (DB + arquivos)
- **Restauração automática**
- **Agendamento** e limpeza automática
- **Interface web** para gerenciamento

### 🔌 Gestão de Plugins do Emulador
- **Upload de plugins** (.jar, .dll, .so)
- **Ativação/desativação** remota
- **Deploy automático** nos servidores
- **Configuração individual** por plugin
- **Sincronização** com emulador

### 👑 Sistema VIP
- **Planos VIP** configuráveis
- **Assinaturas** com duração personalizada
- **Benefícios automáticos** (badges, comandos, etc.)
- **Renovação automática**
- **Relatórios financeiros**
- **Integração com pagamentos**

### 💎 Sistema de Raros
- **Catálogo de itens raros** (furni, badges, pets, etc.)
- **Upload de imagens** para itens
- **Classificação por raridade** (1-5 estrelas)
- **Registro de vendas** com histórico
- **Estatísticas de mercado**
- **Preços médios** calculados automaticamente

### 🎮 Controle de Emulador
- **Comandos em tempo real** (start, stop, restart)
- **Terminal integrado** com PrimeVue
- **Screen sessions** nomeadas
- **Monitoramento de status**
- **Logs do emulador** em tempo real

### 🌐 Gestão de CMS
- **Upload de arquivos** .zip
- **Configuração automática** com variáveis
- **Deploy via SSH/SCP**
- **Instalação automática**
- **Templates múltiplos**

### 🏠 Integração HestiaCP
- **Criação de contas** de hospedagem
- **Gerenciamento de domínios**
- **Criação de bancos** de dados
- **Suspensão/reativação**
- **API completa** do HestiaCP

## 🔧 Pré-requisitos

- **Node.js** 18+
- **MySQL/MariaDB** 8.0+
- **HestiaCP** (mesmo servidor)
- **Linux** (Ubuntu/Debian/CentOS)
- **Java** 11+ (para emulador)
- **Screen** (para gerenciamento de processos)

### Extensões PHP Necessárias (para compatibilidade)
```
extension=mbstring
extension=openssl
extension=pdo_mysql
extension=sockets
extension=curl
extension=zip
extension=ssh2
```

## 🚀 Instalação Profissional

### Instalação Automática (Recomendada)

Para uma instalação completa e profissional em Linux com HestiaCP:

```bash
# Clone o repositório
git clone https://github.com/your-org/galaxy-panel.git
cd galaxy-panel

# Execute o instalador automático
chmod +x install.sh
sudo ./install.sh
```

O instalador automático irá:
- ✅ Verificar requisitos do sistema
- ✅ Instalar Node.js, Java, Screen
- ✅ Configurar diretórios e permissões
- ✅ Instalar dependências backend/frontend
- ✅ Executar migrations do banco
- ✅ Configurar serviço systemd
- ✅ Configurar Nginx com SSL opcional
- ✅ Configurar firewall
- ✅ Configurar monitoramento e backups
- ✅ Criar scripts de manutenção

### Instalação Manual

#### 1. Backend

```bash
cd backend
npm install
cp env.example .env
# Configure as variáveis de ambiente no .env
npm run build
npm start
```

#### 2. Frontend

```bash
cd frontend
npm install
cp env.example .env
# Configure as variáveis de ambiente
npm run build
```

#### 3. Serviço Systemd

```bash
# Copie o arquivo de serviço
sudo cp galaxypanel.service /etc/systemd/system/

# Recarregue o systemd
sudo systemctl daemon-reload

# Habilite e inicie o serviço
sudo systemctl enable galaxypanel
sudo systemctl start galaxypanel

# Verifique o status
sudo systemctl status galaxypanel
```

#### 4. Configuração Nginx

```bash
# Copie a configuração
sudo cp nginx.conf /etc/nginx/sites-available/galaxy-panel

# Crie link simbólico
sudo ln -s /etc/nginx/sites-available/galaxy-panel /etc/nginx/sites-enabled/

# Teste configuração
sudo nginx -t

# Recarregue o nginx
sudo systemctl reload nginx
```

### 3. Banco de Dados

```sql
-- Execute o script db-galaxypanel.sql
mysql -u root -p < db-galaxypanel.sql

-- Crie tabelas adicionais
CREATE TABLE emulator_instances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  servidor_id INT NOT NULL,
  username VARCHAR(255) NOT NULL,
  status ENUM('stopped', 'starting', 'running', 'stopping', 'error') DEFAULT 'stopped',
  screen_name VARCHAR(255),
  config_path TEXT,
  plugins_path TEXT,
  log_file TEXT,
  pid INT,
  started_at DATETIME,
  stopped_at DATETIME,
  last_error TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_servidor (servidor_id),
  INDEX idx_username (username)
);
```

## ⚙️ Configuração

### Variáveis de Ambiente (.env)

```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=galaxy
DB_PASSWORD=your_password
DB_NAME=galaxy_panel

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=24h

# HestiaCP
HESTIA_HOST=localhost
HESTIA_PORT=8083
HESTIA_USERNAME=admin
HESTIA_PASSWORD=your_hestia_password

# Emulador
EMULATOR_IP=0.0.0.0
EMULATOR_BASE_PATH=/opt/emulator-base

# CMS
CMS_UPLOAD_PATH=./uploads/cms
```

## 🔐 Autenticação

O sistema utiliza JWT para autenticação. Faça login através do endpoint:

```bash
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "your_password"
}
```

## 📡 API Endpoints

### Autenticação
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/verify` - Verificar token

### CMS
- `GET /api/cms` - Listar CMS
- `POST /api/cms` - Criar CMS
- `PUT /api/cms/:id` - Atualizar CMS
- `DELETE /api/cms/:id` - Remover CMS

### Emulador
- `GET /api/emulator` - Listar instâncias
- `POST /api/emulator/:serverId/start` - Iniciar emulador
- `POST /api/emulator/:serverId/stop` - Parar emulador
- `POST /api/emulator/:serverId/restart` - Reiniciar emulador
- `GET /api/emulator/:serverId/logs` - Obter logs
- `POST /api/emulator/:serverId/command` - Enviar comando

### Servidores
- `GET /api/admin/servers` - Listar servidores
- `POST /api/admin/servers` - Criar servidor
- `PUT /api/admin/servers/:id` - Atualizar servidor
- `DELETE /api/admin/servers/:id` - Remover servidor

## 🎮 Funcionalidades do Emulador

### Controle em Tempo Real
- **Screen Sessions**: Cada emulador roda em uma screen session dedicada
- **Terminal Live**: Visualização em tempo real do console
- **Comandos Socket**: Comunicação direta via TCP com o emulador
- **Controle Remoto**: Start/Stop/Restart via interface web

### Gestão de Plugins
- Upload de plugins .jar
- Ativação/desativação
- Configuração individual
- Backup automático

### Monitoramento
- Status em tempo real
- Uso de CPU/Memória
- Logs estruturados
- Alertas automáticos

## 🌐 Frontend Vue.js

### Componentes Principais
- **AdminLayout**: Layout principal com sidebar e header
- **SidebarMenu**: Menu de navegação responsivo
- **Terminal**: Componente de terminal em tempo real
- **DataTable**: Tabelas avançadas com filtros e paginação

### Páginas
- **Dashboard**: Visão geral com estatísticas
- **HotelList**: Lista e gerenciamento de hotéis
- **CreateHotel**: Formulário de criação de hotel
- **CMSManager**: Gestão de sistemas CMS
- **EmulatorControl**: Controle do emulador com terminal

## 🔧 Comandos Úteis

### Gerenciamento de Screen Sessions
```bash
# Listar sessions
screen -list

# Conectar a uma session
screen -r session_name

# Desconectar (Ctrl+A+D)
# Matar session
screen -S session_name -X quit
```

### Verificação do Sistema
```bash
# Status do HestiaCP
systemctl status hestia

# Verificar Java
java -version

# Verificar portas
netstat -tlnp | grep :3000
```

## 🛡️ Segurança

- **Autenticação JWT** com expiração configurável
- **Validação de entrada** em todos os endpoints
- **Rate limiting** para prevenir abusos
- **Logs de auditoria** para todas as ações
- **Sanitização** de dados de entrada
- **HTTPS obrigatório** em produção

## 🔍 Sistema de Auditoria Completo

### Funcionalidades Principais
- **Logs detalhados**: Registro completo de todas as ações realizadas no painel
- **Separação por tipo de usuário**: Admin, revendedor e usuário têm visibilidade controlada
- **Auditoria de segurança**: Detecção de atividades suspeitas e violações
- **Relatórios avançados**: Estatísticas, filtros e exportação de dados
- **Sistema de personificação**: Capacidade de "entrar como" outro usuário para suporte

### Recursos por Tipo de Usuário

#### Administradores
- Visualizam **todos** os logs do sistema
- Acesso completo a relatórios e estatísticas
- Podem personificar qualquer usuário ou revendedor
- Configuração de políticas de auditoria

#### Revendedores
- Visualizam logs de **seus próprios clientes**
- Acesso a relatórios de atividade de seus hotéis
- Podem personificar usuários de seus próprios hotéis
- Estatísticas de uso de seus clientes

#### Usuários
- Visualizam apenas **seus próprios logs**
- Histórico de suas ações no sistema
- Não têm acesso a personificação

### Personificação (Login como Usuário)
- **Botão de login** disponível na listagem de hotéis
- **Sessões controladas** com tempo limite (2 horas por padrão)
- **Auditoria completa** de todas as ações realizadas durante a personificação
- **Diferenciação visual** nas ações personificadas nos logs

### Verificação de Segurança
- **Detecção de vírus** integrada (ClamAV)
- **Validações de plugins** exclusivas para arquivos JAR
- **Monitoramento de atividades suspeitas**
- **Alertas automáticos** para ações críticas

### Relatórios Disponíveis
- **Resumo geral**: Estatísticas gerais do sistema
- **Relatório de segurança**: Foco em atividades suspeitas
- **Relatório de atividade**: Análise por usuário/ação
- **Exportação**: Dados em formato JSON para análise externa

## 📊 Monitoramento

### Logs
- **Winston** para logging estruturado
- **Níveis**: error, warn, info, debug
- **Rotação automática** de arquivos
- **Transports**: Console + File

### Métricas
- Status dos serviços
- Uso de recursos do sistema
- Estatísticas de usuários online
- Performance das APIs

## 🚀 Deploy

### Produção
```bash
# Backend
cd backend
npm run build
NODE_ENV=production npm start

# Frontend
cd frontend
npm run build
# Servir arquivos estáticos com nginx/apache
```

### Docker (Opcional)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🔧 Melhorias Implementadas na Migração

### ⚡ Performance e Escalabilidade
- **Cache inteligente** com NodeCache para reduzir carga no banco
- **Paginção adequada** em todas as listagens
- **Consultas otimizadas** com índices apropriados
- **Pool de conexões** MySQL configurado
- **Compressão GZIP** automática

### 🔒 Segurança Aprimorada
- **Rate limiting** configurável por endpoint
- **Sanitização de entrada** automática
- **Validação robusta** com express-validator
- **Auditoria completa** de todas as ações
- **Logs de segurança** detalhados
- **Proteção contra XSS** e injeção SQL

### 📊 Monitoramento e Observabilidade
- **Métricas de performance** em tempo real
- **Logs estruturados** com Winston
- **Monitoramento de cache** e hit rates
- **Alertas automáticos** para problemas
- **Rastreamento de erros** detalhado

### 🛠️ Qualidade de Código
- **TypeScript** com tipagem forte
- **Padrões de projeto** consistentes
- **Testes unitários** preparados
- **Documentação automática** com Swagger
- **Linting** e formatação consistentes

### 🔄 Manutenibilidade
- **Arquitetura modular** e desacoplada
- **Injeção de dependência** preparada
- **Configurações centralizadas**
- **Migrations versionadas**
- **Scripts de manutenção** automáticos

### 🚀 Funcionalidades Extras
- **Verificação de integridade** de dados
- **Backup automático** de configurações
- **Import/Export** de dados
- **Limpeza automática** de dados corrompidos
- **Recuperação de falhas** inteligente
- **Sistema de Revendedores** multi-nível completo

## 🏪 Sistema de Revendedores

O GalaxyPanel inclui um sistema completo de revendedores que permite criar uma rede de distribuição hierárquica:

### 📋 Funcionalidades

#### Para Administradores:
- **Criar Planos**: Defina limites de hotéis e espaço em disco por plano
- **Gerenciar Contas**: Crie e controle contas de revendedores
- **Monitoramento**: Acompanhe uso e estatísticas em tempo real
- **Controle Total**: Ative/desative contas e altere planos

#### Para Revendedores:
- **Dashboard Personalizado**: Visualize limites e uso atual
- **Criação de Hotéis**: Dentro dos limites do plano contratado
- **Controle de Custos**: Transparência total de recursos utilizados
- **Suporte Integrado**: Integração completa com o sistema principal

### 🏗️ Arquitetura

```
Administrador
    ├── Planos de Revendedor
    │   ├── Starter (2 hotéis, 2GB)
    │   ├── Professional (5 hotéis, 5GB)
    │   └── Enterprise (10 hotéis, 10GB)
    └── Contas de Revendedor
        ├── Revendedor A (Plano Starter)
        │   ├── Hotel 1
        │   └── Hotel 2
        └── Revendedor B (Plano Professional)
            ├── Hotel 1
            ├── Hotel 2
            ├── Hotel 3
            ├── Hotel 4
            └── Hotel 5
```

### 🔒 Segurança e Controle

- **Limites Enforçados**: Sistema impede criação além dos limites
- **Rastreamento Completo**: Logs de todas ações dos revendedores
- **Isolamento**: Revendedores só veem seus próprios recursos
- **Auditoria**: Histórico detalhado de uso e modificações

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

## 🆘 Suporte

Para suporte, entre em contato:
- **Discord**: [GalaxyPanel Support](https://discord.gg/xeK9EBrnaR)
- **Email**: support@galaxyservers.host

## 🔄 Migração do PHP - 100% COMPLETA

Este projeto é uma reescrita completa do GalaxyPanel original (PHP) para uma stack moderna com **TODAS as funcionalidades implementadas**:

### Melhorias Implementadas
- **Performance**: Node.js é mais rápido que PHP para I/O
- **TypeScript**: Tipagem forte previne bugs
- **Real-time**: WebSockets para atualizações live
- **Modularidade**: Arquitetura limpa e testável
- **Linux Optimized**: Desenvolvido especificamente para o ambiente alvo
- **Modern UI**: Vue.js com PrimeVue para melhor UX
- **Cache Inteligente**: NodeCache para otimização
- **Rate Limiting**: Proteção contra abusos
- **Auditoria Completa**: Logs detalhados de todas ações

### Funcionalidades 100% Migradas
- ✅ **Integração HestiaCP**: Criação, suspensão, domínios, bancos
- ✅ **Gestão de Emuladores**: Start/stop/restart, plugins, console RT
- ✅ **Sistema CMS**: Brain/Cosmic, deploy automático, templates
- ✅ **Controle de Usuários**: CRUD, moedas, ranks, quartos
- ✅ **Sistema VIP**: Planos, renovação, benefícios
- ✅ **Catálogo**: Páginas, itens, ícones
- ✅ **Emblemas**: CRUD, atribuição, imagens
- ✅ **Sistema de Raros**: Inventário, vendas, catálogo
- ✅ **Logs e Auditoria**: Histórico completo, filtros
- ✅ **Backups**: Auto, restore, limpeza
- ✅ **Permissões**: Granular, roles, validação
- ✅ **Gerenciador de Arquivos**: Upload, navegação, sessões
- ✅ **Textos do Emulador**: CRUD, validação, backup
- ✅ **Configurações do Emulador**: Settings, bulk update
- ✅ **Filtros de Palavras**: Anti-spam, severidade, regex
- ✅ **Sistema de Moderação**: Bans, mutes, kicks, IP/machine
- ✅ **Gerenciamento Avançado**: Staff, inventory, quartos
- ✅ **Sistema de Mobis**: CRUD móveis, sprites, tipos
- ✅ **Sistema de Revendedores**: Planos, contas, limites, dashboard
- ❌ **Config HK**: Não implementado (conforme solicitado)

### Status da Migração por Arquivo PHP

| Arquivo PHP | Status | Implementação Node.js |
|-------------|--------|----------------------|
| `admin/hoteis-criar.php` | ✅ | `controllers/ServerController.create` |
| `admin/hoteis-lista.php` | ✅ | `controllers/ServerController.index` |
| `gerenciamento-emulador.php` | ✅ | `controllers/EmulatorController` |
| `gerenciamento-cms.php` | ✅ | `controllers/CMSController` |
| `gerenciamento-plugins.php` | ✅ | `controllers/PluginController` |
| `gerenciamento-backups.php` | ✅ | `controllers/BackupController` |
| `vips-usuarios.php` | ✅ | `controllers/VIPController` |
| `raros-adicionar.php` | ✅ | `controllers/RaresController` |
| `gerenciamento-permissoes.php` | ✅ | `controllers/PermissionController` |
| `gerenciamento-textos.php` | ✅ | `controllers/TextController` |
| `gerenciamento-configuracoesemulador.php` | ✅ | `controllers/EmulatorConfigController` |
| `gerenciamento-arquivos.php` | ✅ | `controllers/FileManagerController` |
| `emblema-hospedar.php` | ✅ | `controllers/BadgeController` |
| `gerenciamento-catalogo-paginas.php` | ✅ | `controllers/CatalogController` |
| `mod-filtro.php` | ✅ | `controllers/FilterController` |
| `mod-bans.php` | ✅ | `controllers/ModerationController` |
| `mod-contasip.php` | ✅ | `controllers/ModerationController` |
| `mod-ip.php` | ✅ | `controllers/ModerationController` |
| `usuarios-staff.php` | ✅ | `controllers/UserManagementController` |
| `usuarios-inventory.php` | ✅ | `controllers/UserManagementController` |
| `usuarios-items.php` | ✅ | `controllers/UserManagementController` |
| `usuarios-online.php` | ✅ | `controllers/UserManagementController` |
| `usuarios-quartos.php` | ✅ | `controllers/UserManagementController` |
| Sistema de Mobis | ✅ | `controllers/MobisController` |
| `gerenciamento-config-hk.php` | ❌ Não implementado | - |

---

**GalaxyPanel v2** - O futuro do gerenciamento de servidores Habbo! 🚀
