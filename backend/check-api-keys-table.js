const mysql = require('mysql2/promise');

async function checkApiKeysTable() {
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
    if (tables.length > 0) {
      console.log('✅ Tabela admin_api_keys existe');

      // Verificar conteúdo da tabela
      const [rows] = await connection.execute('SELECT * FROM admin_api_keys');
      console.log(`📊 Registros na tabela: ${rows.length}`);
      if (rows.length > 0) {
        console.log('📋 Conteúdo:');
        rows.forEach(row => {
          console.log(`  - ID: ${row.id}, Name: ${row.name}, Active: ${row.is_active}`);
        });
      }
    } else {
      console.log('❌ Tabela admin_api_keys NÃO existe');

      // Tentar criar a tabela
      console.log('🔧 Criando tabela admin_api_keys...');
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS admin_api_keys (
          id INT PRIMARY KEY AUTO_INCREMENT,
          name VARCHAR(100) NOT NULL,
          api_key VARCHAR(255) NOT NULL UNIQUE,
          permissions JSON DEFAULT ('[]'),
          is_active BOOLEAN DEFAULT TRUE,
          last_used_at TIMESTAMP NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_api_key (api_key),
          INDEX idx_active (is_active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      console.log('✅ Tabela criada com sucesso');
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkApiKeysTable();
