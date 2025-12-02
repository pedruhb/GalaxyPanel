// Script para verificar o status das migrations
require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function checkMigrationsStatus() {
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

    console.log('🔍 Verificando status das migrations...\n');

    // Verificar se a tabela de migrations existe
    const [migrationTables] = await connection.execute(
      "SHOW TABLES LIKE 'migrations'"
    );

    if (migrationTables.length === 0) {
      console.log('❌ Tabela migrations NÃO existe!');
      console.log('📋 Isso significa que o sistema de migrations não foi inicializado');
      console.log('🔧 Execute primeiro: npm run migrate (isso vai criar a tabela migrations)');
      return;
    }

    console.log('✅ Tabela migrations existe');

    // Verificar migrations executadas
    const [executedMigrations] = await connection.execute(
      "SELECT * FROM migrations ORDER BY executed_at DESC"
    );

    console.log(`\n📊 Total de migrations executadas: ${executedMigrations.length}`);

    if (executedMigrations.length > 0) {
      console.log('\n📋 Últimas migrations executadas:');
      executedMigrations.slice(0, 5).forEach(migration => {
        console.log(`  - ${migration.name} (${migration.executed_at})`);
      });
    }

    // Verificar se migration 005_audit_system foi executada
    const auditMigration = executedMigrations.find(m => m.name.includes('005_audit_system'));

    if (auditMigration) {
      console.log(`\n✅ Migration 005_audit_system EXECUTADA em: ${auditMigration.executed_at}`);
    } else {
      console.log('\n❌ Migration 005_audit_system NÃO foi executada!');
      console.log('📋 Execute: npm run migrate');
    }

    // Verificar tabelas relacionadas ao audit
    const auditTables = ['audit_logs', 'audit_settings', 'impersonation_sessions'];
    console.log('\n🏗️ Verificando tabelas de auditoria:');

    for (const tableName of auditTables) {
      const [tables] = await connection.execute(
        `SHOW TABLES LIKE '${tableName}'`
      );

      if (tables.length > 0) {
        console.log(`  ✅ ${tableName} - existe`);

        // Contar registros
        try {
          const [count] = await connection.execute(`SELECT COUNT(*) as total FROM ${tableName}`);
          console.log(`     📊 Registros: ${count[0].total}`);
        } catch (countError) {
          console.log(`     ⚠️ Erro ao contar registros: ${countError.message}`);
        }
      } else {
        console.log(`  ❌ ${tableName} - NÃO existe`);
      }
    }

    // Verificar estrutura da tabela audit_logs se existir
    const [auditLogsExists] = await connection.execute(
      "SHOW TABLES LIKE 'audit_logs'"
    );

    if (auditLogsExists.length > 0) {
      console.log('\n🔍 Verificando estrutura da tabela audit_logs:');

      const [columns] = await connection.execute(
        "DESCRIBE audit_logs"
      );

      const columnNames = columns.map(col => col.Field);
      console.log(`  📊 Colunas: ${columnNames.join(', ')}`);

      const requiredColumns = ['created_at', 'updated_at', 'user_type'];
      const missingColumns = requiredColumns.filter(col => !columnNames.includes(col));

      if (missingColumns.length > 0) {
        console.log(`  ❌ Colunas faltando: ${missingColumns.join(', ')}`);
        console.log('  📋 Execute: mysql -u root -p pedro_galaxypanel < fix_audit_table.sql');
      } else {
        console.log('  ✅ Todas as colunas obrigatórias existem');
      }
    }

  } catch (error) {
    console.error('❌ Erro ao verificar migrations:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkMigrationsStatus();
