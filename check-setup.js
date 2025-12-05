#!/usr/bin/env node

const mysql = require('mysql2/promise')
const fs = require('fs')

console.log('🔍 Verificando configuração do GalaxyPanel v2...\n')

async function checkSetup() {
  const checks = {
    database: false,
    tables: false,
    admin: false,
    plans: false,
    env: false,
    build: false
  }

  try {
    // 1. Verificar arquivo .env
    console.log('📄 Verificando arquivo .env...')
    if (fs.existsSync('backend/.env')) {
      console.log('✅ Arquivo .env encontrado')
      checks.env = true
    } else {
      console.log('❌ Arquivo .env não encontrado')
    }

    // 2. Verificar build
    console.log('\n🔨 Verificando build...')
    if (fs.existsSync('backend/dist/index.js')) {
      console.log('✅ Build encontrado')
      checks.build = true
    } else {
      console.log('⚠️  Build não encontrado (execute: cd backend && npm run build)')
    }

    // 3. Verificar banco de dados
    console.log('\n🗄️  Verificando banco de dados...')
    let connection

    try {
      connection = await mysql.createConnection({
        host: 'localhost',
        user: 'galaxy_root',
        password: '',
        database: 'galaxypanel',
        port: 3306
      })

      console.log('✅ Conexão com banco estabelecida')

      // 4. Verificar tabelas
      console.log('\n📊 Verificando tabelas...')
      const [tables] = await connection.execute('SHOW TABLES')
      const tableNames = tables.map(row => Object.values(row)[0])

      const requiredTables = [
        'administrators', 'plans', 'reseller_accounts', 'reseller_plans',
        'servers', 'cms', 'database_releases', 'badges', 'user_sessions',
        'audit_logs', 'admin_api_keys', 'backups'
      ]

      const missingTables = requiredTables.filter(table => !tableNames.includes(table))

      if (missingTables.length === 0) {
        console.log('✅ Todas as tabelas encontradas')
        checks.tables = true
      } else {
        console.log('⚠️  Tabelas faltando:', missingTables.join(', '))
      }

      // 5. Verificar admin
      console.log('\n👤 Verificando administrador...')
      const [admins] = await connection.execute('SELECT COUNT(*) as count FROM administrators')
      if (admins[0].count > 0) {
        console.log('✅ Administrador encontrado')
        checks.admin = true
      } else {
        console.log('⚠️  Nenhum administrador encontrado')
      }

      // 6. Verificar planos
      console.log('\n📋 Verificando planos...')
      const [plans] = await connection.execute('SELECT COUNT(*) as count FROM plans')
      if (plans[0].count > 0) {
        console.log(`✅ ${plans[0].count} planos encontrados`)
        checks.plans = true
      } else {
        console.log('⚠️  Nenhum plano encontrado')
      }

      checks.database = true

    } catch (error) {
      console.log('❌ Erro na conexão com banco:', error.message)
      console.log('💡 Execute: npm run auto-setup')
    } finally {
      if (connection) {
        await connection.end()
      }
    }

  } catch (error) {
    console.error('❌ Erro na verificação:', error.message)
  }

  // Resultado final
  console.log('\n' + '='.repeat(50))
  console.log('📊 RESULTADO DA VERIFICAÇÃO:')
  console.log('='.repeat(50))

  const allGood = Object.values(checks).every(check => check)

  Object.entries(checks).forEach(([key, value]) => {
    const status = value ? '✅' : '❌'
    const name = key.charAt(0).toUpperCase() + key.slice(1).replace('_', ' ')
    console.log(`${status} ${name}`)
  })

  console.log('='.repeat(50))

  if (allGood) {
    console.log('🎉 TUDO CERTO! GalaxyPanel está configurado corretamente.')
    console.log('\n🚀 Execute: npm run start:dev')
    console.log('🌐 Frontend: http://localhost:5173')
    console.log('🔗 API: http://localhost:3000')
    console.log('👤 Admin: admin / admin123')
  } else {
    console.log('⚠️  Alguns itens precisam ser configurados.')
    console.log('\n🔧 Execute: npm run auto-setup')
  }

  console.log('='.repeat(50))
}

// Executar se chamado diretamente
if (require.main === module) {
  checkSetup()
}

module.exports = { checkSetup }
