# 🗄️ CONFIGURAÇÃO DO BANCO DE DADOS - GALAXY PANEL

## 📋 Visão Geral

O Galaxy Panel utiliza **duas conexões MySQL**:
1. **Usuário do painel** - Para operações normais do sistema
2. **Usuário root** - Para acessar bancos dos clientes (`usuario_h`)

## ⚙️ Configuração Necessária

### 1. Criar Usuário Root no MySQL

Execute estes comandos no MySQL:

```sql
-- Criar usuário com privilégios globais
CREATE USER 'galaxy_root'@'localhost' IDENTIFIED BY 'your_secure_root_password';

-- Conceder todos os privilégios
GRANT ALL PRIVILEGES ON *.* TO 'galaxy_root'@'localhost' WITH GRANT OPTION;

-- Aplicar mudanças
FLUSH PRIVILEGES;

-- Verificar privilégios
SHOW GRANTS FOR 'galaxy_root'@'localhost';
```

### 2. Configurar Arquivo .env

```bash
# Copie o env.example e configure:

# Database Configuration - Usuário do painel (usado pelos serviços)
DB_HOST=localhost
DB_PORT=3306
DB_USER=galaxy
DB_PASSWORD=your_database_password
DB_NAME=galaxy_panel
DB_CONNECTION_LIMIT=10

# Database Configuration - Root (para acessar TODOS os bancos)
DB_ROOT_USER=galaxy_root
DB_ROOT_PASSWORD=your_secure_root_password
```

## 🏗️ Estrutura dos Bancos

### Banco do Painel (`galaxy_panel`)
- Tabelas do sistema
- Configurações
- Usuários administrativos
- Logs de auditoria

### Bancos dos Clientes (`usuario_h`)
- `usuario_h` (ex: `teste_h`, `admin_h`)
- Dados do hotel (usuários, quartos, itens)
- Estatísticas do jogo
- Configurações específicas

## 🔄 Como Funciona

### Conexão Única com Acesso Total
```
Aplicação → MySQL Root User → galaxy_panel + cliente_h + admin_h + ...
```

### Operações nos Bancos dos Clientes
```javascript
// Mudar dinamicamente entre bancos
await connection.query(`USE \`${userDatabase}\``);

// Executar queries no banco específico
const users = await connection.query('SELECT * FROM users');
```

## 🛡️ Segurança

### ⚠️ Importante
- **Nunca exponha** as credenciais do usuário root
- **Use apenas internamente** para acesso aos bancos dos clientes
- **Monitore** o uso do usuário root
- **Restrinja** o acesso ao MySQL apenas do localhost

### 🔒 Boas Práticas
- Use senhas fortes e complexas
- Configure `bind-address = 127.0.0.1` no MySQL
- Desabilite acesso remoto ao MySQL
- Faça backup regular dos bancos

## 🚀 Reinicialização de Database

### Método Otimizado
O sistema utiliza **comandos MySQL diretos** para reinicialização:

#### Processo:
1. **Parar Emulador** - Evita conflitos durante a reinicialização
2. **Dropar Todas as Tabelas** - Remove estrutura existente
3. **Importar SQL** - Usa `mysql` command line para importação rápida
4. **Reiniciar Emulador** - Restaura funcionamento do servidor

#### Comando de Importação:
```bash
mysql -hlocalhost -P3306 -ugalaxy_root -pSENHA galaxy_user_h < arquivo.sql
```

#### Benefícios:
- **Performance** - Muito mais rápido que importar via código
- **Confiabilidade** - Usa ferramentas nativas do MySQL
- **Compatibilidade** - Suporta arquivos SQL grandes
- **Fallback** - Método alternativo se comando falhar

### API Endpoint
```javascript
POST /api/reinstall/database
{
  "sqlFile": "database-release-1.0.sql"  // opcional
}
```

## 📊 Monitoramento

### Queries de Verificação
```sql
-- Ver usuários conectados
SHOW PROCESSLIST;

-- Ver bancos existentes
SHOW DATABASES;

-- Ver privilégios do usuário root
SHOW GRANTS FOR 'galaxy_root'@'localhost';

-- Ver tabelas de um banco específico
USE galaxy_user_h;
SHOW TABLES;
```

## 🚨 Troubleshooting

### Erro: "Access denied for user"
- Verifique se o usuário foi criado corretamente
- Confirme que GRANT foi executado
- FLUSH PRIVILEGES foi executado?

### Erro: "Can't connect to MySQL server"
- MySQL está rodando?
- Porta 3306 está aberta?
- bind-address está correto?

### Erro: "Unknown database"
- O banco foi criado pelo HestiaCP?
- O padrão `usuario_h` está sendo seguido?

## 📝 Notas Técnicas

- **HestiaCP cria bancos** com padrão `usuario_h`
- **Aplicação usa root** para acessar todos os bancos
- **Queries são isoladas** por banco usando `USE database_name`
- **Conexão persistente** para melhor performance
- **Pool de conexões** para múltiplas operações simultâneas
