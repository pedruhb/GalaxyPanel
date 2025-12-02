const mysql = require('mysql2/promise');

async function check() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'galaxypanel'
  });

  try {
    const [result] = await conn.execute('SELECT COUNT(*) as total, SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) as active_count FROM admin_messages');
    console.log('Total messages:', result[0].total);
    console.log('Active messages:', result[0].active_count);

    const [msgs] = await conn.execute('SELECT title, target, active FROM admin_messages LIMIT 5');
    console.log('Sample messages:');
    msgs.forEach((msg, i) => {
      console.log(`${i+1}. ${msg.title} (${msg.target}) - Active: ${msg.active}`);
    });
  } catch (error) {
    console.error('Error:', error.message);
  }

  await conn.end();
}

check().catch(console.error);
