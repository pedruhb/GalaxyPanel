// Script para testar a migration 015 localmente
const Database = require('./dist/config/database').default;
const Logger = require('./dist/utils/logger').Logger;

async function testMigration015() {
  const db = Database.getInstance();

  try {
    Logger.info('Testando migration 015...');

    // Simular a lógica da migration
    const cmsList = await db.query('SELECT id, name FROM cms WHERE is_active = TRUE ORDER BY id ASC');
    Logger.info('Resultado da query cmsList:', typeof cmsList, Array.isArray(cmsList), cmsList?.length);

    if (Array.isArray(cmsList) && cmsList.length > 0) {
      Logger.info(`Encontrados ${cmsList.length} CMS ativos`);

      for (const cms of cmsList) {
        Logger.info(`CMS: ${cms.id} - ${cms.name}`);
        if (cms.name && typeof cms.name === 'string') {
          if (cms.name.toLowerCase().includes('cosmic')) {
            Logger.info(`Encontrado CMS cosmic: ${cms.id}`);
          } else if (cms.name.toLowerCase().includes('brain')) {
            Logger.info(`Encontrado CMS brain: ${cms.id}`);
          }
        }
      }
    } else {
      Logger.warn('cmsList não é um array válido ou está vazio');
    }

    // Testar cosmicCms query
    const cosmicCms = await db.query('SELECT id FROM cms WHERE name LIKE "%cosmic%" AND is_active = TRUE ORDER BY id ASC LIMIT 1');
    Logger.info('Resultado da query cosmicCms:', typeof cosmicCms, Array.isArray(cosmicCms), cosmicCms?.length);

    if (Array.isArray(cosmicCms) && cosmicCms.length > 0) {
      Logger.info(`CMS cosmic encontrado: ${cosmicCms[0].id}`);
    } else {
      Logger.warn('cosmicCms não é um array válido ou está vazio');
    }

    Logger.info('Teste da migration 015 concluído com sucesso');

  } catch (error) {
    Logger.error('Erro no teste da migration 015:', error);
  } finally {
    process.exit(0);
  }
}

testMigration015();
