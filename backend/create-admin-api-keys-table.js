const mysql = require('mysql2/promise');

async function createAdminApiKeysTable() {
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

    // Criar tabela admin_api_keys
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

    console.log('✅ Tabela admin_api_keys criada');

    // Gerar chave API
    const apiKey = generateApiKey();

    // Inserir chave principal
    await connection.execute(`
      INSERT INTO admin_api_keys (name, api_key, permissions, is_active, created_at, updated_at)
      VALUES (?, ?, ?, TRUE, NOW(), NOW())
    `, [
      'Principal',
      apiKey,
      JSON.stringify([
        'admin.full_access',
        'servers.manage',
        'resellers.manage',
        'users.manage',
        'plans.manage',
        'audit.view',
        'system.monitor'
      ])
    ]);

    console.log('✅ Chave API principal criada:', apiKey.substring(0, 20) + '...');

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

function generateApiKey() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = 'galaxy_api_key_';
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

createAdminApiKeysTable();
