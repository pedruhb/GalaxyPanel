const mysql = require('mysql2/promise');

async function checkTables() {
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

    // Listar todas as tabelas
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('📋 Tabelas existentes:');
    tables.forEach(table => {
      console.log(`  - ${Object.values(table)[0]}`);
    });

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkTables();
