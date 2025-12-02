// Script para verificar se a tabela audit_logs existe e tem todas as colunas necessárias
require('dotenv').config();
const mysql = require('mysql2/promise');

async function checkAuditTable() {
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

    console.log('🔍 Verificando tabela audit_logs...\n');

    // Verificar se a tabela existe
    const [tables] = await connection.execute(
      "SHOW TABLES LIKE 'audit_logs'"
    );

    if (tables.length === 0) {
      console.log('❌ Tabela audit_logs NÃO existe!');
      console.log('📋 Execute: npm run migrate');
      return;
    }

    console.log('✅ Tabela audit_logs existe');

    // Verificar estrutura da tabela
    const [columns] = await connection.execute(
      "DESCRIBE audit_logs"
    );

    console.log('\n📊 Colunas encontradas:');
    const columnNames = columns.map(col => col.Field);
    console.log(columnNames.join(', '));

    // Colunas obrigatórias
    const requiredColumns = [
      'id', 'user_id', 'user_type', 'user_name', 'action',
      'resource_type', 'resource_id', 'resource_name', 'description',
      'old_values', 'new_values', 'ip_address', 'user_agent', 'session_id',
      'reseller_id', 'reseller_name', 'severity', 'status', 'metadata',
      'created_at', 'updated_at'
    ];

    console.log('\n🔍 Verificando colunas obrigatórias:');
    const missingColumns = requiredColumns.filter(col => !columnNames.includes(col));

    if (missingColumns.length > 0) {
      console.log('❌ Colunas faltando:', missingColumns.join(', '));
      console.log('📋 Execute o script SQL: mysql -u root -p pedro_galaxypanel < fix_audit_table.sql');
    } else {
      console.log('✅ Todas as colunas obrigatórias existem');
    }

    // Verificar se há dados
    const [rows] = await connection.execute(
      "SELECT COUNT(*) as total FROM audit_logs"
    );

    console.log(`\n📈 Total de registros na tabela: ${rows[0].total}`);

    // Testar uma query simples
    console.log('\n🧪 Testando query de auditoria...');
    try {
      const [testRows] = await connection.execute(
        "SELECT id, action, description, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 1"
      );
      console.log('✅ Query executada com sucesso');
      if (testRows.length > 0) {
        console.log('📝 Último registro:', {
          id: testRows[0].id,
          action: testRows[0].action,
          description: testRows[0].description.substring(0, 50) + '...',
          created_at: testRows[0].created_at
        });
      }
    } catch (queryError) {
      console.log('❌ Erro na query de teste:', queryError.message);
    }

  } catch (error) {
    console.error('❌ Erro ao verificar tabela audit_logs:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkAuditTable();
