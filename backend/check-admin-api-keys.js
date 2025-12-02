const mysql = require('mysql2/promise');

async function checkAdminApiKeys() {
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

    // Verificar se a tabela existe
    const [tables] = await connection.execute("SHOW TABLES LIKE 'admin_api_keys'");
    console.log('📋 Tabela admin_api_keys existe:', tables.length > 0);

    if (tables.length > 0) {
      // Verificar conteúdo da tabela
      const [rows] = await connection.execute('SELECT COUNT(*) as count FROM admin_api_keys');
      console.log('📊 Registros na tabela:', rows[0].count);

      if (rows[0].count > 0) {
        // Mostrar os registros
        const [keys] = await connection.execute('SELECT id, name, LEFT(api_key, 20) as api_key_prefix, is_active FROM admin_api_keys');
        console.log('🔑 Chaves API encontradas:');
        keys.forEach(key => {
          console.log(`  - ${key.name}: ${key.api_key_prefix}... (ativo: ${key.is_active})`);
        });
      }
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkAdminApiKeys();
