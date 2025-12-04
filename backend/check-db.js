#!/usr/bin/env node

// Carregar dotenv primeiro
require('dotenv').config({ path: './.env' });

const mysql = require('mysql2/promise');

async function checkDatabase() {
  console.log('🔍 Verificando conexão com banco de dados...\n');
  console.log('📖 Sistema atualizado: Agora usa uma única conexão root com acesso global.');
  console.log('   - Usuário root acessa o banco do painel e bancos dos clientes dinamicamente.');
  console.log('   - Variáveis: DB_ROOT_USER, DB_ROOT_PASSWORD, DB_PANEL_DATABASE\n');

  // Carregar configurações do .env
  require('dotenv').config({ path: './.env' });

  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_ROOT_USER || 'root',
    password: process.env.DB_ROOT_PASSWORD || '',
    database: process.env.DB_PANEL_DATABASE || 'galaxy_panel',
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT) || 10
  };

  console.log('📋 Configurações do banco (conexão root):');
  console.log(`   Host: ${config.host}:${config.port}`);
  console.log(`   Usuário Root: ${config.user}`);
  console.log(`   Banco do Painel: ${config.database}`);
  console.log(`   Senha Root: ${config.password ? '***definida***' : '***vazia***'}\n`);

  try {
    // Tentar conectar sem especificar banco
    const testConfig = { ...config };
    delete testConfig.database;

    console.log('🔌 Testando conexão com MariaDB/MySQL...');
    const connection = await mysql.createConnection(testConfig);
    console.log('✅ Conexão com MariaDB/MySQL estabelecida!');

    // Verificar permissões do usuário root
    console.log('🔍 Verificando permissões do usuário root...');
    try {
      const [grants] = await connection.execute('SHOW GRANTS FOR CURRENT_USER');
      const hasGlobalPrivileges = grants.some(function(grant) {
        return grant[`Grants for ${config.user}@localhost`] && grant[`Grants for ${config.user}@localhost`].includes('*.*');
      });

      if (hasGlobalPrivileges) {
        console.log('✅ Usuário root tem permissões globais (acesso a todos os bancos).');
      } else {
        console.log('⚠️  Usuário root não tem permissões globais completas.');
        console.log('💡 Execute: GRANT ALL PRIVILEGES ON *.* TO \'galaxy_root\'@\'localhost\' WITH GRANT OPTION;');
        console.log('💡 Execute: FLUSH PRIVILEGES;');
      }
    } catch (error) {
      console.log('⚠️  Não foi possível verificar permissões do usuário root (continuando...).');
    }

    // Verificar se o banco existe
    const [rows] = await connection.execute(`SHOW DATABASES LIKE '${config.database}'`);
    if (rows.length === 0) {
      console.log(`\n⚠️  Banco de dados '${config.database}' não existe.`);
      console.log('📝 Criando banco de dados...');

      await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
      console.log(`✅ Banco '${config.database}' criado com sucesso!`);
    } else {
      console.log(`✅ Banco '${config.database}' já existe.`);
    }

    // Testar conexão com o banco específico
    await connection.changeUser({ database: config.database });
    console.log('✅ Conexão com banco de dados estabelecida!');

    // Verificar se tabela de migrations existe
    const [tables] = await connection.execute('SHOW TABLES LIKE "migrations"');
    if (tables.length === 0) {
      console.log('📋 Tabela de migrations não existe (será criada automaticamente).');
    } else {
      console.log('✅ Tabela de migrations existe.');
    }

    await connection.end();

    console.log('\n🎉 Banco de dados está pronto para as migrações!');
    console.log('\n💡 Execute: npm run migrate');
    console.log('\n🔗 Sistema de conexão:');
    console.log('   - Uma conexão root para acesso global a todos os bancos');
    console.log('   - Banco do painel: galaxy_panel');
    console.log('   - Bancos dos clientes: acessados dinamicamente via USE database_name');

  } catch (error) {
    console.log('\n❌ Erro na conexão com banco de dados:');
    console.log(`   ${error.message}`);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 Soluções possíveis:');
      console.log('   1. Instale o MySQL Server');
      console.log('   2. Inicie o serviço MySQL');
      console.log('   3. Verifique se a porta 3306 está livre');
      console.log('   4. Configure as credenciais corretas no arquivo backend/.env');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n🔧 Soluções possíveis:');
      console.log('   1. Verifique usuário e senha root no arquivo backend/.env');
      console.log('   2. Crie o usuário root MySQL com permissões globais adequadas');
      console.log('   3. Execute: CREATE USER \'galaxy_root\'@\'localhost\' IDENTIFIED BY \'sua_senha_root\';');
      console.log('   4. Execute: GRANT ALL PRIVILEGES ON *.* TO \'galaxy_root\'@\'localhost\' WITH GRANT OPTION;');
      console.log('   5. Execute: FLUSH PRIVILEGES;');
    }

    console.log('\n📖 Para instalar MariaDB/MySQL no Windows:');
    console.log('   MariaDB: https://mariadb.org/download/');
    console.log('   MySQL: https://dev.mysql.com/downloads/installer/');
    console.log('   XAMPP (MariaDB): https://www.apachefriends.org/download.html');
    console.log('');
    console.log('   Passos:');
    console.log('   1. Baixe e instale MariaDB/MySQL');
    console.log('   2. Configure senha root (ou deixe vazia para desenvolvimento)');
    console.log('   3. Adicione ao PATH do sistema');
    console.log('   4. Inicie o serviço: net start mysql');

    process.exit(1);
  }
}

checkDatabase();
