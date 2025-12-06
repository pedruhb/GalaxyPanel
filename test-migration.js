// Teste da migration 022
const mysql = require('mysql2/promise');

async function testMigration() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'galaxy_panel'
    });

    console.log('🔍 Testando migration 022...\n');

    // Simular a lógica da migration
    console.log('=== RESELLER_PLANS ===');
    const [resellerColumns] = await connection.execute('DESCRIBE reseller_plans');
    console.log('Colunas atuais:', resellerColumns.map(c => c.Field));

    // Verificar quais colunas precisam ser corrigidas
    const portugueseCols = ['nome', 'espaco', 'memoria_ram', 'max_servidores'];
    const hasPortuguese = portugueseCols.some(col =>
      resellerColumns.some(c => c.Field === col)
    );
    console.log('Tem colunas em português:', hasPortuguese);

    console.log('\n=== PLANS ===');
    const [plansColumns] = await connection.execute('DESCRIBE plans');
    console.log('Colunas atuais:', plansColumns.map(c => c.Field));

    const plansPortugueseCols = ['nome', 'codigo_hestiacp', 'espaco', 'memoria_ram_emulador'];
    const hasPlansPortuguese = plansPortugueseCols.some(col =>
      plansColumns.some(c => c.Field === col)
    );
    console.log('Tem colunas em português:', hasPlansPortuguese);

    console.log('\n=== SERVERS ===');
    const [serversColumns] = await connection.execute('DESCRIBE servers');
    console.log('Colunas atuais:', serversColumns.map(c => c.Field));

    const serversPortugueseCols = ['cliente_email', 'porta_tcp', 'porta_mus', 'porta_nitro'];
    const hasServersPortuguese = serversPortugueseCols.some(col =>
      serversColumns.some(c => c.Field === col)
    );
    console.log('Tem colunas em português:', hasServersPortuguese);

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

testMigration();
