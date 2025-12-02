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

    // Usar banco galaxypanel
    await connection.execute('USE galaxypanel');
    console.log('✅ Usando banco galaxypanel');

    console.log('✅ Conectado ao banco de dados');

    // Verificar se já existem dados
    const [resellers] = await connection.execute('SELECT COUNT(*) as total FROM reseller_accounts');
    const [servers] = await connection.execute('SELECT COUNT(*) as total FROM servers');

    if (resellers[0].total > 0) {
      console.log(`✅ Já existem ${resellers[0].total} revendedores`);
    } else {
      // Inserir revenda de teste
      await connection.execute(`
        INSERT INTO reseller_accounts (username, email, password, plan_id, is_active, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
      `, ['revendedor1', 'rev1@teste.com', '$2b$10$hash', 1, 1, 1]);
      console.log('✅ Revenda criada');
    }

    if (servers[0].total > 0) {
      console.log(`✅ Já existem ${servers[0].total} servidores`);
    } else {
      // Inserir servidor de teste
      await connection.execute(`
        INSERT INTO servers (
          client_email, username, password, is_suspended, plan_id,
          hotel_name, hotel_url, cms_type, tcp_port, mus_port, nitro_port,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `, [
        'cliente@teste.com', 'teste_hotel', '$2b$10$hash', false, 1,
        'Hotel Teste Galaxy', 'teste.galaxyservers.com', 'cosmic', 30000, 30001, 30002
      ]);
      console.log('✅ Servidor criado');
    }

    // Inserir servidor de teste
    await connection.execute(`
      INSERT INTO servers (
        client_email, username, password, is_suspended, plan_id,
        hotel_name, hotel_url, cms_type, tcp_port, mus_port, nitro_port,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `, [
      'cliente@teste.com', 'teste_hotel', '$2b$10$hash', false, 1,
      'Hotel Teste Galaxy', 'teste.galaxyservers.com', 'cosmic', 30000, 30001, 30002
    ]);
    if (servers[0].total > 0) {
      console.log(`✅ Já existem ${servers[0].total} servidores`);
    }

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
