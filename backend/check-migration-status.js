const Database = require('./dist/config/database').default;
const Logger = require('./dist/utils/logger').Logger;

async function checkMigrationStatus() {
  const db = Database.getInstance();

  try {
    Logger.info('Verificando status das migrations...');

    // Verificar estrutura da tabela servers
    console.log('\n=== ESTRUTURA DA TABELA SERVERS ===');
    const [serverColumns] = await db.query(`
      SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'servers'
      ORDER BY ORDINAL_POSITION
    `);

    console.log('Colunas da tabela servers:');
    serverColumns.forEach(col => {
      console.log(`  - ${col.COLUMN_NAME}: ${col.COLUMN_TYPE} ${col.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL'} ${col.COLUMN_DEFAULT ? `DEFAULT ${col.COLUMN_DEFAULT}` : ''}`);
    });

    // Verificar se cms_id existe
    const cmsIdColumn = serverColumns.find(col => col.COLUMN_NAME === 'cms_id');
    console.log(`\nColuna cms_id existe: ${cmsIdColumn ? 'SIM' : 'NÃO'}`);

    // Verificar foreign keys da tabela servers
    console.log('\n=== FOREIGN KEYS DA TABELA SERVERS ===');
    const [serverConstraints] = await db.query(`
      SELECT CONSTRAINT_NAME, CONSTRAINT_TYPE, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'servers'
        AND REFERENCED_TABLE_NAME IS NOT NULL
    `);

    console.log('Constraints da tabela servers:');
    serverConstraints.forEach(constraint => {
      console.log(`  - ${constraint.CONSTRAINT_NAME} (${constraint.CONSTRAINT_TYPE}): ${constraint.COLUMN_NAME} -> ${constraint.REFERENCED_TABLE_NAME}.${constraint.REFERENCED_COLUMN_NAME}`);
    });

    // Verificar estrutura da tabela cms
    console.log('\n=== ESTRUTURA DA TABELA CMS ===');
    const [cmsColumns] = await db.query(`
      SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
      ORDER BY ORDINAL_POSITION
    `);

    console.log('Colunas da tabela cms:');
    cmsColumns.forEach(col => {
      console.log(`  - ${col.COLUMN_NAME}: ${col.COLUMN_TYPE} ${col.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL'} ${col.COLUMN_DEFAULT ? `DEFAULT ${col.COLUMN_DEFAULT}` : ''}`);
    });

    // Verificar dados da tabela cms
    const [cmsData] = await db.query('SELECT COUNT(*) as total FROM cms');
    console.log(`\nTotal de registros na tabela cms: ${cmsData[0].total}`);

    if (cmsData[0].total > 0) {
      const [cmsRecords] = await db.query('SELECT id, type, name, is_active FROM cms ORDER BY id');
      console.log('Registros da tabela cms:');
      cmsRecords.forEach(record => {
        console.log(`  - ID ${record.id}: ${record.type} - ${record.name} (${record.is_active ? 'ATIVO' : 'INATIVO'})`);
      });
    }

    // Verificar tabela de migrations se existir
    console.log('\n=== STATUS DAS MIGRATIONS ===');
    try {
      const [migrationTable] = await db.query(`
        SELECT TABLE_NAME
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'migrations'
      `);

      if (migrationTable.length > 0) {
        const [executedMigrations] = await db.query('SELECT migration_name, executed_at FROM migrations ORDER BY executed_at DESC LIMIT 10');
        console.log('Últimas migrations executadas:');
        executedMigrations.forEach(migration => {
          console.log(`  - ${migration.migration_name}: ${migration.executed_at}`);
        });
      } else {
        console.log('Tabela de migrations não encontrada');
      }
    } catch (error) {
      console.log('Erro ao verificar tabela de migrations:', error.message);
    }

    Logger.info('Verificação de status concluída');

  } catch (error) {
    Logger.error('Erro ao verificar status:', error);
  } finally {
    process.exit(0);
  }
}

checkMigrationStatus();
