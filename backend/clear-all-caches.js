// Script para limpar o cache de todos os serviços
const CMSService = require('./dist/services/CMSService').CMSService;
const ServerService = require('./dist/services/ServerService').ServerService;
const DatabaseService = require('./dist/services/DatabaseService').DatabaseService;

async function clearAllCaches() {
  try {
    console.log('🧹 Limpando caches de todos os serviços...\n');

    // CMS Cache
    try {
      const cmsService = new CMSService();
      cmsService.clearCache();
      console.log('✅ Cache do CMS limpo');
    } catch (error) {
      console.log('⚠️ Erro ao limpar cache do CMS:', error.message);
    }

    // Server Cache
    try {
      const serverService = new ServerService();
      serverService.clearCache();
      console.log('✅ Cache do Server limpo');
    } catch (error) {
      console.log('⚠️ Erro ao limpar cache do Server:', error.message);
    }

    // Database Cache
    try {
      const databaseService = new DatabaseService();
      databaseService.clearCache();
      console.log('✅ Cache do Database limpo');
    } catch (error) {
      console.log('⚠️ Erro ao limpar cache do Database:', error.message);
    }

    console.log('\n🎉 Todos os caches foram limpos com sucesso!');
    console.log('📝 As próximas requisições buscarão dados frescos do banco.');

  } catch (error) {
    console.error('❌ Erro geral ao limpar caches:', error.message);
  }

  // Sair do processo
  process.exit(0);
}

clearAllCaches();
