const mysql = require('mysql2/promise');

async function testDB() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'galaxypanel'
  });

  try {
    // Verificar tabela administrators
    console.log('=== ADMINISTRATORS ===');
    const [admins] = await conn.execute('SELECT id, username FROM administrators LIMIT 5');
    console.log('Admins encontrados:', admins.length);
    admins.forEach(admin => console.log(`ID: ${admin.id}, Username: ${admin.username}`));

    // Verificar tabela admin_messages
    console.log('\n=== ADMIN_MESSAGES ===');
    try {
      const [messages] = await conn.execute('DESCRIBE admin_messages');
      console.log('Tabela admin_messages existe. Estrutura:');
      messages.forEach(col => console.log(`- ${col.Field}: ${col.Type}`));

      const [msgData] = await conn.execute('SELECT COUNT(*) as total FROM admin_messages');
      console.log(`Total de mensagens: ${msgData[0].total}`);
    } catch (error) {
      console.log('Erro na tabela admin_messages:', error.message);
    }

  } catch (error) {
    console.error('Erro geral:', error);
  } finally {
    await conn.end();
  }
}

testDB().catch(console.error);
