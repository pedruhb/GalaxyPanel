// Script para limpar o cache do CMS
const CMSService = require('./dist/services/CMSService').CMSService;

async function clearCMSCache() {
  try {
    console.log('🧹 Limpando cache do CMS...');

    const cmsService = new CMSService();

    // Limpar cache
    cmsService.clearCache();

    console.log('✅ Cache do CMS limpo com sucesso!');
    console.log('📊 Status do cache:', {
      enabled: cmsService.cacheEnabled,
      size: cmsService.cache.size,
      ttl: cmsService.cacheTTL
    });

  } catch (error) {
    console.error('❌ Erro ao limpar cache do CMS:', error.message);
  }

  // Sair do processo
  process.exit(0);
}

clearCMSCache();
