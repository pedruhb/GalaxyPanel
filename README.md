# 🌌 Galaxy Panel v2.0

**Painel de Controle Completo para Servidores Habbo**

Galaxy Panel é uma solução completa para gerenciamento de servidores Habbo, oferecendo interface web moderna, API robusta e integração com HestiaCP.

## ⚡ Instalação Automática (Recomendado)

```bash
# Clone o repositório
git clone <url-do-repositorio>
cd galaxy-panel-v2

# Execute a configuração automática (CRIA TUDO AUTOMATICAMENTE!)
npm run auto-setup
```

### O que o Auto-Setup faz:
✅ **Banco de dados** criado automaticamente
✅ **Usuário MySQL** configurado com permissões
✅ **Todas as tabelas** criadas via migrations
✅ **Dados iniciais** inseridos (admin, planos)
✅ **Arquivo .env** criado automaticamente
✅ **Dependências** instaladas
✅ **Frontend** construído

**Após executar:** `npm run start:dev`

**Credenciais:** admin / admin123

---

## 📋 Índice

### 🚀 Início Rápido
- [Instalação Básica](docs/setup/INSTALL-UBUNTU.md)
- [Configuração do Backend](docs/setup/BACKEND_SETUP.md)
- [Deploy em Produção](docs/deployment/DEPLOY-CHEATSHEET.md)

### 📚 Documentação Técnica

#### 🔧 Setup e Instalação
- [Instalação Ubuntu](docs/setup/INSTALL-UBUNTU.md)
- [Configuração Backend](docs/setup/BACKEND_SETUP.md)

#### 🚀 Deployment
- [Guia de Deploy](docs/deployment/DEPLOY-CHEATSHEET.md)
- [README Deploy](docs/deployment/README-DEPLOY.md)

#### 🔍 Troubleshooting
- [Configuração CORS](docs/troubleshooting/CORS_SETUP.md)
- [Trust Proxy](docs/troubleshooting/TRUST_PROXY_CONFIG.md)
- [Proxy HestiaCP](docs/troubleshooting/HESTIA_PROXY_SETUP.md)
- [Proxy Nginx Direto](docs/troubleshooting/DIRECT_NGINX_SETUP.md)
- [Sistema de Logs](docs/troubleshooting/LOGGING.md)

#### 🔐 Segurança
- [Setup ClamAV](docs/CLAMAV_SETUP.md)

### 🎯 Funcionalidades

#### 👥 Gestão de Usuários
- Autenticação JWT
- Controle de permissões por role
- Gestão de revendedores

#### 🖥️ Controle de Servidores
- Criação e gerenciamento de servidores Habbo
- Controle de emuladores
- Monitoramento em tempo real
- Backup automatizado

#### 🎨 Sistema CMS
- Múltiplas versões suportadas
- Instalação automatizada
- Gestão de templates

#### 📊 Dashboard e Relatórios
- Métricas em tempo real
- Logs detalhados
- Estatísticas de uso

#### 🔌 API Pública
- Documentação completa
- Rate limiting configurável
- CORS desabilitado (API pública)

## 🛠️ Stack Tecnológico

### Backend
- **Node.js** + **TypeScript**
- **Express.js** com middlewares avançados
- **MySQL** para persistência
- **JWT** para autenticação
- **Winston** para logging

### Frontend
- **Vue.js 3** + **TypeScript**
- **Vite** para build otimizado
- **Tailwind CSS** para styling
- **Axios** para chamadas API

### Infraestrutura
- **HestiaCP** para gestão de servidores
- **Nginx** como proxy reverso
- **PM2** para gerenciamento de processos
- **Docker** para containerização

## 📦 Instalação

### Pré-requisitos
- Ubuntu 20.04+ ou Debian 11+
- Node.js 18+
- MySQL 8.0+
- HestiaCP (opcional)

### Instalação Rápida
```bash
# Clone o repositório
git clone https://github.com/your-repo/galaxy-panel.git
cd galaxy-panel

# Instale dependências
npm install
cd frontend && npm install && cd ..

# Configure ambiente
cp backend/env.example backend/.env
# Edite as configurações no .env

# Execute migrações
npm run migrate

# Inicie em desenvolvimento
npm run dev
```

## 🚀 Uso

### Desenvolvimento
```bash
# Backend + Frontend
npm run dev

# Apenas backend
cd backend && npm run dev

# Apenas frontend
cd frontend && npm run dev
```

### Produção
```bash
# Build do frontend
cd frontend && npm run build

# Iniciar backend
cd backend && npm run start
```

## 🔧 Configuração

### Variáveis de Ambiente
```env
# Backend
NODE_ENV=production
PORT=5173
DB_HOST=localhost
JWT_SECRET=your-secret-key

# Frontend
VITE_API_URL=https://yourdomain.com:5173
```

### HestiaCP Integration
- Suporte completo para gestão de domínios
- Templates personalizados para proxy
- Integração com sistema de backups

## 📊 Monitoramento

- **Health Checks**: `/health`
- **Métricas**: `/metrics`
- **Logs**: Estruturados com Winston
- **Rate Limiting**: Proteção contra abuso

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 📞 Suporte

Para suporte técnico:
- 📧 Email: support@galaxyservers.com.br
- 💬 Discord: [Galaxy Panel Community](https://discord.gg/galaxypanel)
- 📖 Documentação: [docs/](docs/)

---

**⭐ Desenvolvido com ❤️ pela equipe Galaxy Servers**