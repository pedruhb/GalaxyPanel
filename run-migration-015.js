#!/usr/bin/env node

// Script para executar a migração 015 (adicionar cms_id aos servidores)
const { up } = require('./backend/src/migrations/015_add_cms_id_to_servers.ts')

async function runMigration() {
  console.log('🚀 Executando migração 015: Adicionando cms_id aos servidores...\n')

  try {
    await up()
    console.log('\n✅ Migração 015 executada com sucesso!')
    console.log('📋 O sistema agora usa cms_id ao invés de cms_type.')
    console.log('🔄 Todos os servidores foram migrados automaticamente.')
  } catch (error) {
    console.error('\n❌ Erro ao executar migração:', error.message)
    process.exit(1)
  }
}

if (require.main === module) {
  runMigration()
}

module.exports = { runMigration }
