// Script para verificar colunas no banco
const mysql = require('mysql2/promise');

async function checkColumns() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'galaxy_panel',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔍 Verificando colunas das tabelas...\n');

    // Verificar tabela servers
    console.log('📋 Tabela: servers');
    const [serversColumns] = await connection.execute('DESCRIBE servers');
    serversColumns.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type}`);
    });

    console.log('\n📋 Tabela: reseller_plans');
    const [resellerColumns] = await connection.execute('DESCRIBE reseller_plans');
    resellerColumns.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type}`);
    });

    console.log('\n📋 Tabela: plans');
    const [plansColumns] = await connection.execute('DESCRIBE plans');
    plansColumns.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type}`);
    });

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkColumns();
