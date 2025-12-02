const mysql = require('mysql2/promise');

async function checkMigrations() {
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

    // Verificar se a tabela de migrações existe
    const [tables] = await connection.execute("SHOW TABLES LIKE 'migrations'");
    console.log('📋 Tabela migrations existe:', tables.length > 0);

    if (tables.length > 0) {
      // Verificar migrações executadas
      const [migrations] = await connection.execute('SELECT * FROM migrations ORDER BY executed_at DESC');
      console.log('📊 Migrações executadas:');
      migrations.forEach(mig => {
        console.log(`  - ${mig.id}: ${mig.executed_at}`);
      });

      // Verificar especificamente admin_api_keys
      const [adminApiKeys] = await connection.execute("SELECT * FROM migrations WHERE id = 'admin_api_keys'");
      console.log('🔍 Status da migração admin_api_keys:', adminApiKeys.length > 0 ? 'Executada' : 'Não executada');
    }

    // Verificar se a tabela admin_api_keys existe
    const [adminTables] = await connection.execute("SHOW TABLES LIKE 'admin_api_keys'");
    console.log('📋 Tabela admin_api_keys existe:', adminTables.length > 0);

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkMigrations();
