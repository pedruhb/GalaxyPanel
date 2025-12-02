// Script para criar a tabela audit_logs com a estrutura correta
require('dotenv').config();
const mysql = require('mysql2/promise');

async function createAuditTable() {
  let connection;

  try {
    // Conectar ao banco de dados
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'pedro_galaxypanel',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔧 Criando tabela audit_logs...\n');

    // Dropar tabela existente se houver
    try {
      await connection.execute('DROP TABLE IF EXISTS audit_logs');
      console.log('✅ Tabela antiga removida');
    } catch (dropError) {
      console.log('⚠️ Erro ao remover tabela antiga:', dropError.message);
    }

    // Criar nova tabela com estrutura completa
    const createTableSQL = `
      CREATE TABLE audit_logs (
        id INT PRIMARY KEY AUTO_INCREMENT,
        user_id INT NULL,
        user_type ENUM('admin', 'reseller', 'user') NOT NULL DEFAULT 'admin',
        user_name VARCHAR(255) NULL,
        action VARCHAR(100) NOT NULL,
        resource_type VARCHAR(50) NOT NULL,
        resource_id VARCHAR(100) NULL,
        resource_name VARCHAR(255) NULL,
        description TEXT NOT NULL,
        old_values JSON NULL,
        new_values JSON NULL,
        ip_address VARCHAR(45) NULL,
        user_agent TEXT NULL,
        session_id VARCHAR(255) NULL,
        reseller_id INT NULL,
        reseller_name VARCHAR(255) NULL,
        severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
        status ENUM('success', 'failed', 'warning') DEFAULT 'success',
        metadata JSON NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        INDEX idx_user_id (user_id),
        INDEX idx_user_type (user_type),
        INDEX idx_action (action),
        INDEX idx_resource_type (resource_type),
        INDEX idx_resource_id (resource_id),
        INDEX idx_reseller_id (reseller_id),
        INDEX idx_severity (severity),
        INDEX idx_status (status),
        INDEX idx_created_at (created_at),
        INDEX idx_ip_address (ip_address),

        FOREIGN KEY (user_id) REFERENCES administrators(id) ON DELETE SET NULL,
        FOREIGN KEY (reseller_id) REFERENCES reseller_accounts(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `;

    await connection.execute(createTableSQL);
    console.log('✅ Tabela audit_logs criada com sucesso!');

    // Verificar se foi criada corretamente
    const [tables] = await connection.execute("SHOW TABLES LIKE 'audit_logs'");
    if (tables.length > 0) {
      console.log('✅ Confirmação: Tabela existe no banco');

      // Verificar colunas
      const [columns] = await connection.execute("DESCRIBE audit_logs");
      const columnNames = columns.map(col => col.Field);
      console.log(`📊 Colunas criadas: ${columnNames.length}`);
      console.log(`   - Incluindo: ${columnNames.slice(0, 5).join(', ')}...`);

      // Verificar colunas críticas
      const criticalColumns = ['created_at', 'updated_at', 'user_type'];
      const hasAllCritical = criticalColumns.every(col => columnNames.includes(col));

      if (hasAllCritical) {
        console.log('✅ Todas as colunas críticas estão presentes');
      } else {
        console.log('❌ Algumas colunas críticas estão faltando');
      }
    }

    // Inserir alguns dados de teste
    console.log('\n📝 Inserindo dados de teste...');
    const testData = [
      {
        user_id: 1,
        user_type: 'admin',
        user_name: 'admin',
        action: 'LOGIN',
        resource_type: 'auth',
        description: 'Administrador fez login no sistema',
        ip_address: '127.0.0.1',
        severity: 'low',
        status: 'success'
      },
      {
        user_id: 1,
        user_type: 'admin',
        user_name: 'admin',
        action: 'VIEW_DASHBOARD',
        resource_type: 'dashboard',
        description: 'Administrador visualizou o dashboard',
        ip_address: '127.0.0.1',
        severity: 'low',
        status: 'success'
      }
    ];

    for (const data of testData) {
      await connection.execute(`
        INSERT INTO audit_logs (
          user_id, user_type, user_name, action, resource_type,
          description, ip_address, severity, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `, [
        data.user_id, data.user_type, data.user_name, data.action,
        data.resource_type, data.description, data.ip_address,
        data.severity, data.status
      ]);
    }

    console.log('✅ Dados de teste inseridos');

    // Verificar dados inseridos
    const [count] = await connection.execute('SELECT COUNT(*) as total FROM audit_logs');
    console.log(`📈 Total de registros: ${count[0].total}`);

  } catch (error) {
    console.error('❌ Erro ao criar tabela audit_logs:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

createAuditTable();
