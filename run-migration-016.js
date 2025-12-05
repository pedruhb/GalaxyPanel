#!/usr/bin/env node

// Script para executar a migração 016 (corrigir estrutura da tabela cms)
const { up } = require('./backend/src/migrations/016_fix_cms_table_structure.ts')

async function runMigration() {
  console.log('🚀 Executando migração 016: Corrigindo estrutura da tabela cms...\n')

  try {
    await up()
    console.log('\n✅ Migração 016 executada com sucesso!')
    console.log('📋 Estrutura da tabela cms verificada/corrigida.')
    console.log('📊 Dados de exemplo inseridos se necessário.')
  } catch (error) {
    console.error('\n❌ Erro ao executar migração:', error.message)
    process.exit(1)
  }
}

if (require.main === module) {
  runMigration()
}

module.exports = { runMigration }
