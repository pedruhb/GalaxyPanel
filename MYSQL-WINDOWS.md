# Guia de Instalação MySQL - Windows

Este guia mostra como instalar e configurar MySQL no Windows para usar com o GalaxyPanel v2.

## 📥 Instalação do MySQL

### Método 1: MySQL Installer (Recomendado)

1. **Baixe o MySQL Installer**
   - Acesse: https://dev.mysql.com/downloads/installer/
   - Baixe a versão mais recente (mysql-installer-web-community.exe)

2. **Execute o Instalador**
   - Clique duas vezes no arquivo baixado
   - Selecione "Server only" quando perguntado
   - Clique em "Execute" para baixar e instalar

3. **Configuração**
   - **Type and Networking**: Deixe padrão
   - **Authentication Method**: Use Strong Password Encryption
   - **Accounts and Roles**: Defina senha para root (anote a senha!)
   - **Windows Service**: Instale como serviço Windows
   - **Apply Configuration**: Clique em "Execute"

4. **Finalização**
   - Marque "Start the MySQL Server at System Startup"
   - Clique em "Finish"

### Método 2: XAMPP (Alternativo - Inclui PHP e Apache)

1. **Baixe XAMPP**
   - Acesse: https://www.apachefriends.org/download.html
   - Baixe a versão para Windows

2. **Instale XAMPP**
   - Execute o instalador
   - Escolha pasta de instalação (ex: C:\xampp)
   - Marque componentes: Apache, MySQL, PHP

3. **Inicie MySQL**
   - Abra XAMPP Control Panel
   - Clique em "Start" ao lado de MySQL

## 🔧 Configuração do MySQL

### Verificar se MySQL está rodando

Abra o Prompt de Comando como Administrador e execute:

```cmd
net start mysql
```

Se aparecer "O serviço MySQL já foi iniciado", está funcionando.

### Acessar MySQL Shell

```cmd
mysql -u root -p
```

Digite a senha que você configurou durante a instalação.

### Criar banco de dados para GalaxyPanel

No MySQL Shell, execute:

```sql
-- Criar banco de dados
CREATE DATABASE galaxypanel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Criar usuário (opcional, mas recomendado)
CREATE USER 'galaxy'@'localhost' IDENTIFIED BY 'sua_senha_segura';

-- Dar permissões
GRANT ALL PRIVILEGES ON galaxypanel.* TO 'galaxy'@'localhost';

-- Recarregar privilégios
FLUSH PRIVILEGES;

-- Sair
EXIT;
```

## ⚙️ Configuração do GalaxyPanel

### Editar arquivo .env

Abra o arquivo `backend/.env` e configure:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root          # ou 'galaxy' se criou o usuário
DB_PASSWORD=          # sua senha (vazia se não definiu senha)
DB_NAME=galaxypanel
DB_CONNECTION_LIMIT=10
```

### Testar conexão

Execute no terminal:

```bash
npm run check-db
```

Se aparecer "✅ Banco de dados está pronto para as migrações!", está tudo certo.

## 🚀 Executar Migrações

```bash
npm run migrate
```

## 🔍 Solução de Problemas

### Erro: "mysql is not recognized"

Adicione MySQL ao PATH do Windows:

1. **Windows 10/11:**
   - Pesquisa: "Editar variáveis de ambiente do sistema"
   - Clique em "Variáveis de Ambiente"
   - Em "Variáveis do Sistema", selecione "Path"
   - Clique em "Editar"
   - Adicione: `C:\Program Files\MySQL\MySQL Server 8.0\bin\`
   - Reinicie o terminal

### Erro: "Access denied for user"

1. Acesse MySQL como root:
   ```cmd
   mysql -u root -p
   ```

2. Altere a senha ou crie usuário:
   ```sql
   -- Alterar senha do root
   ALTER USER 'root'@'localhost' IDENTIFIED BY 'nova_senha';

   -- Ou criar novo usuário
   CREATE USER 'galaxy'@'localhost' IDENTIFIED BY 'sua_senha';
   GRANT ALL PRIVILEGES ON galaxypanel.* TO 'galaxy'@'localhost';
   FLUSH PRIVILEGES;
   ```

### Erro: "Port 3306 already in use"

Outro programa está usando a porta 3306:

1. Pare serviços conflitantes:
   ```cmd
   net stop mysql
   ```

2. Ou mude a porta no MySQL:
   - Edite `my.ini` (geralmente em `C:\ProgramData\MySQL\MySQL Server 8.0\my.ini`)
   - Mude `port=3306` para `port=3307`
   - Reinicie MySQL
   - Atualize `DB_PORT=3307` no `.env`

### Verificar serviços MySQL

```cmd
# Ver status
sc query mysql

# Iniciar
net start mysql

# Parar
net stop mysql
```

## 📊 Verificar Instalação

Execute estes comandos para verificar se tudo está funcionando:

```bash
# Testar conexão
npm run check-db

# Executar migrações
npm run migrate

# Ver status das migrações
npm run migrate:status

# Iniciar aplicação
npm start
```

## 🎯 Próximos Passos

Após configurar MySQL com sucesso:

1. ✅ Banco de dados criado
2. ✅ Migrações executadas
3. ✅ GalaxyPanel funcionando

Acesse:
- 🌐 Frontend: http://localhost:5173
- 🔧 Backend: http://localhost:3000
- 💚 Health: http://localhost:3000/health

## 📞 Suporte

Se ainda tiver problemas:

1. Verifique se MySQL está rodando: `net start mysql`
2. Teste conexão: `npm run check-db`
3. Verifique credenciais no `backend/.env`
4. Reinicie serviços e terminal

Para mais ajuda, consulte a documentação oficial do MySQL: https://dev.mysql.com/doc/
