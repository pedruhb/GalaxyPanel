#!/usr/bin/env node

import Database from '../config/database'
import Logger from '../utils/logger'

// Importar migrations que precisam ser executadas
import migration013 from '../migrations/013_plan_fields_english'
import migration014 from '../migrations/014_reseller_plan_fields_english'
import migration017 from '../migrations/017_servers_fields_english'

async function forceMigrate() {
  const db = Database.getInstance()

  try {
    Logger.info('🔄 FORÇANDO EXECUÇÃO DAS MIGRATIONS DE PADRONIZAÇÃO...')

    await db.connect(require('../config/database').databaseConfig)

    // Executar migrations na ordem correta
    Logger.info('📋 Executando migration 013 (plans)...')
    await migration013.up(db)

    Logger.info('📋 Executando migration 014 (reseller_plans)...')
    await migration014.up(db)

    Logger.info('📋 Executando migration 017 (servers)...')
    await migration017.up(db)

    Logger.info('✅ TODAS AS MIGRATIONS EXECUTADAS COM SUCESSO!')

    // Verificar resultado
    Logger.info('🔍 Verificando colunas após migração...')

    const [resellerPlans] = await db.query('DESCRIBE reseller_plans')
    Logger.info('RESELLER_PLANS columns:', (resellerPlans as any[]).map(c => c.Field))

    const [plans] = await db.query('DESCRIBE plans')
    Logger.info('PLANS columns:', (plans as any[]).map(c => c.Field))

    const [servers] = await db.query('DESCRIBE servers')
    Logger.info('SERVERS columns:', (servers as any[]).map(c => c.Field))

  } catch (error) {
    Logger.error('❌ ERRO NA MIGRAÇÃO FORÇADA:', error)
    process.exit(1)
  } finally {
    await db.disconnect()
    process.exit(0)
  }
}

forceMigrate()
