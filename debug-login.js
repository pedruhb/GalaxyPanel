// Script para debugar problema de login
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function debugLogin() {
  console.log('🔍 Debug Login - GalaxyPanel');
  console.log('==============================\n');

  const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'galaxypanel',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'galaxypanel'
  };

  let connection;

  try {
    // Conectar ao banco
    console.log('📡 Conectando ao banco de dados...');
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ Conexão estabelecida!\n');

    // Verificar se tabela existe
    console.log('📋 Verificando tabela administrators...');
    const [tables] = await connection.execute(
      "SHOW TABLES LIKE 'administrators'"
    );

    if (tables.length === 0) {
      console.log('❌ Tabela administrators não existe!\n');
      return;
    }
    console.log('✅ Tabela administrators existe\n');

    // Verificar estrutura da tabela
    console.log('🔧 Verificando estrutura da tabela...');
    const [columns] = await connection.execute(
      "DESCRIBE administrators"
    );
    console.log('Colunas encontradas:');
    columns.forEach(col => {
      console.log(`   - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? '(NOT NULL)' : ''}`);
    });
    console.log('');

    // Verificar se há usuários
    console.log('👥 Verificando usuários na tabela...');
    const [users] = await connection.execute(
      "SELECT id, username, email, role, is_active FROM administrators LIMIT 5"
    );

    if (users.length === 0) {
      console.log('❌ Nenhum usuário encontrado na tabela administrators!\n');
      console.log('💡 Execute as migrações para criar usuários: npm run migrate');
      return;
    }

    console.log(`✅ ${users.length} usuário(s) encontrado(s):`);
    users.forEach(user => {
      console.log(`   - ID: ${user.id}, Username: ${user.username}, Email: ${user.email}, Role: ${user.role}, Active: ${user.is_active}`);
    });
    console.log('');

    // Testar login com usuário específico
    if (users.length > 0) {
      const testUser = users[0];
      console.log(`🧪 Testando login para usuário: ${testUser.username}`);
      console.log('   (Digite uma senha quando solicitado...)');

      const readline = require('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
      });

      rl.question('Digite a senha para testar: ', async (password) => {
        try {
          // Buscar hash da senha
          const [userData] = await connection.execute(
            "SELECT password FROM administrators WHERE username = ?",
            [testUser.username]
          );

          if (userData.length === 0) {
            console.log('❌ Usuário não encontrado para teste');
            rl.close();
            return;
          }

          const hashedPassword = userData[0].password;
          console.log(`📝 Hash da senha no banco: ${hashedPassword.substring(0, 20)}...`);

          // Testar comparação
          const isValid = await bcrypt.compare(password, hashedPassword);
          console.log(`🔐 Senha válida: ${isValid ? '✅ SIM' : '❌ NÃO'}`);

          if (!isValid) {
            console.log('\n💡 Possíveis problemas:');
            console.log('   - Senha incorreta');
            console.log('   - Hash corrompido');
            console.log('   - Algoritmo de hash diferente');
          }

        } catch (error) {
          console.log('❌ Erro ao testar senha:', error.message);
        }

        rl.close();
        await connection.end();
      });
    }

  } catch (error) {
    console.log('❌ Erro na conexão:', error.message);
  }
}

debugLogin();
