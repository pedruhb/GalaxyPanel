const mysql = require('mysql2/promise');

async function insertTestData() {
  let connection;

  try {
    // Configurar conexão com o banco (sem especificar database primeiro)
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306
    });

    // Verificar bancos disponíveis
    const [databases] = await connection.execute('SHOW DATABASES');
    console.log('📋 Bancos disponíveis:', databases.map(db => db.Database));

    // Tentar usar um banco existente ou criar o galaxy_panel
    try {
      await connection.execute('USE galaxy_panel');
      console.log('✅ Usando banco galaxy_panel');
    } catch (error) {
      console.log('❌ Banco galaxy_panel não existe, criando...');
      await connection.execute('CREATE DATABASE galaxy_panel');
      await connection.execute('USE galaxy_panel');
      console.log('✅ Banco galaxy_panel criado');
    }

    console.log('✅ Conectado ao banco de dados');

    // Inserir revenda de teste
    await connection.execute(`
      INSERT INTO reseller_accounts (username, email, plan_id, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, NOW(), NOW())
    `, ['revendedor1', 'rev1@teste.com', 1, 1]);
    console.log('✅ Revenda criada');

    // Inserir servidor de teste
    await connection.execute(`
      INSERT INTO servers (
        usuario, cliente_email, hotel_nome, hotel_url, plano_id,
        dono_tipo, bloqueado, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `, [
      'teste_hotel', 'cliente@teste.com', 'Hotel Teste Galaxy', 'teste.galaxyservers.com', 1,
      'admin', 'no'
    ]);
    console.log('✅ Servidor criado');

    // Inserir logs de auditoria
    await connection.execute(`
      INSERT INTO audit_logs (user_id, user_type, user_name, action, resource_type, resource_id, description, severity, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `, [1, 'admin', 'admin', 'CREATE', 'server', 1, 'Criou servidor teste_hotel', 'low', 'success']);

    await connection.execute(`
      INSERT INTO audit_logs (user_id, user_type, user_name, action, resource_type, resource_id, description, severity, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `, [1, 'admin', 'admin', 'LOGIN', 'auth', null, 'Login realizado com sucesso', 'low', 'success']);

    console.log('✅ Logs de auditoria criados');

    // Inserir emblemas
    await connection.execute(`
      INSERT INTO badges (server_id, code, title, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, NOW(), NOW())
    `, [1, 'ADM', 'Administrador', 'Emblema de administrador']);

    await connection.execute(`
      INSERT INTO badges (server_id, code, title, description, created_at, updated_at)
      VALUES (?, ?, ?, ?, NOW(), NOW())
    `, [1, 'VIP', 'VIP', 'Emblema VIP']);

    console.log('✅ Emblemas criados');

    console.log('🎉 Dados de teste inseridos com sucesso!');
    console.log('📊 Agora o dashboard deve mostrar dados reais.');

  } catch (error) {
    console.error('❌ Erro ao inserir dados de teste:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

insertTestData();
