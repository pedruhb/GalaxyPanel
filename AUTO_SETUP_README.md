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
