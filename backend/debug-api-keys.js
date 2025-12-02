const mysql = require('mysql2/promise');

async function debugApiKeys() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'galaxy_panel',
      port: 3306
    });

    console.log('✅ Conectado ao banco galaxy_panel');

    // Verificar estrutura da tabela
    const [columns] = await connection.execute('DESCRIBE admin_api_keys');
    console.log('📋 Estrutura da tabela:');
    columns.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type} (${col.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
    });

    // Verificar dados brutos
    const [rows] = await connection.execute('SELECT * FROM admin_api_keys');
    console.log('\n📊 Dados brutos:');
    rows.forEach((row, index) => {
      console.log(`Registro ${index + 1}:`);
      Object.keys(row).forEach(key => {
        console.log(`  ${key}: ${row[key]} (${typeof row[key]})`);
      });
    });

    // Testar a query do controlador
    console.log('\n🔍 Testando query do controlador...');
    const sql = `
      SELECT id, name, api_key, permissions, is_active, last_used_at, created_at, updated_at
      FROM admin_api_keys
      ORDER BY created_at DESC
    `;

    const [result] = await connection.execute(sql);
    console.log('Query executada com sucesso');

    // Simular processamento do controlador
    console.log('\n⚙️ Simulando processamento do controlador...');
    const apiKeys = result.map(row => {
      console.log(`Processando registro ID: ${row.id}`);
      console.log(`Permissions raw: ${row.permissions} (${typeof row.permissions})`);

      let permissions = [];
      try {
        permissions = row.permissions ? JSON.parse(row.permissions) : [];
        console.log(`Permissions parsed: ${JSON.stringify(permissions)}`);
      } catch (e) {
        console.log(`❌ Erro ao fazer parse de permissions: ${e.message}`);
        permissions = [];
      }

      return {
        id: row.id,
        name: row.name,
        api_key: row.api_key,
        permissions: permissions,
        is_active: row.is_active === 1,
        last_used_at: row.last_used_at,
        created_at: row.created_at,
        updated_at: row.updated_at
      };
    });

    console.log('\n✅ Processamento concluído com sucesso');
    console.log('Resultado final:', JSON.stringify(apiKeys, null, 2));

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

debugApiKeys();
