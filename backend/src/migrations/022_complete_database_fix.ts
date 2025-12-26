import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('🔧 Aplicando correções completas do banco de dados...')

    // === RESELLER_PLANS ===
    Logger.info('Corrigindo tabela reseller_plans...')

    try {
      await db.queryPanel('ALTER TABLE reseller_plans DROP COLUMN IF EXISTS nome')
      Logger.info('✅ Removida coluna duplicada: nome')
    } catch (error) {
      Logger.info('⚠️ Coluna nome não existe ou já foi removida')
    }

    try {
      await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN espaco disk_space INT NOT NULL')
      Logger.info('✅ Renomeada coluna: espaco -> disk_space')
    } catch (error) {
      Logger.info('⚠️ Coluna espaco já foi renomeada ou não existe')
    }

    try {
      await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN memoria_ram ram_memory INT NOT NULL')
      Logger.info('✅ Renomeada coluna: memoria_ram -> ram_memory')
    } catch (error) {
      Logger.info('⚠️ Coluna memoria_ram já foi renomeada ou não existe')
    }

    try {
      await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN max_servidores max_hotels INT NOT NULL')
      Logger.info('✅ Renomeada coluna: max_servidores -> max_hotels')
    } catch (error) {
      Logger.info('⚠️ Coluna max_servidores já foi renomeada ou não existe')
    }

    // === PLANS ===
    Logger.info('Corrigindo tabela plans...')

    try {
      await db.queryPanel('ALTER TABLE plans DROP COLUMN IF EXISTS nome')
      Logger.info('✅ Removida coluna duplicada: nome (plans)')
    } catch (error) {
      Logger.info('⚠️ Coluna nome (plans) não existe ou já foi removida')
    }

    try {
      await db.queryPanel('ALTER TABLE plans DROP COLUMN IF EXISTS espaco')
      Logger.info('✅ Removida coluna duplicada: espaco (plans)')
    } catch (error) {
      Logger.info('⚠️ Coluna espaco (plans) não existe ou já foi removida')
    }

    try {
      await db.queryPanel('ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL')
      Logger.info('✅ Renomeada coluna: codigo_hestiacp -> hestia_code')
    } catch (error) {
      Logger.info('⚠️ Coluna codigo_hestiacp já foi renomeada ou não existe')
    }

    try {
      await db.queryPanel('ALTER TABLE plans CHANGE COLUMN memoria_ram_emulador emulator_ram INT NOT NULL')
      Logger.info('✅ Renomeada coluna: memoria_ram_emulador -> emulator_ram')
    } catch (error) {
      Logger.info('⚠️ Coluna memoria_ram_emulador já foi renomeada ou não existe')
    }

    // === SERVERS ===
    Logger.info('Corrigindo tabela servers...')

    try {
      await db.queryPanel('ALTER TABLE servers CHANGE COLUMN cliente_email client_email VARCHAR(255) NOT NULL')
      Logger.info('✅ Renomeada coluna: cliente_email -> client_email')
    } catch (error) {
      Logger.info('⚠️ Coluna cliente_email já foi renomeada ou não existe')
    }

    try {
      await db.queryPanel('ALTER TABLE servers CHANGE COLUMN porta_tcp tcp_port INT NOT NULL')
      Logger.info('✅ Renomeada coluna: porta_tcp -> tcp_port')
    } catch (error) {
      Logger.info('⚠️ Coluna porta_tcp já foi renomeada ou não existe')
    }

    try {
      await db.queryPanel('ALTER TABLE servers CHANGE COLUMN porta_mus mus_port INT NOT NULL')
      Logger.info('✅ Renomeada coluna: porta_mus -> mus_port')
    } catch (error) {
      Logger.info('⚠️ Coluna porta_mus já foi renomeada ou não existe')
    }

    try {
      await db.queryPanel('ALTER TABLE servers CHANGE COLUMN porta_nitro nitro_port INT NOT NULL')
      Logger.info('✅ Renomeada coluna: porta_nitro -> nitro_port')
    } catch (error) {
      Logger.info('⚠️ Coluna porta_nitro já foi renomeada ou não existe')
    }

    Logger.info('✅ Correções completas do banco aplicadas com sucesso!')

  } catch (error) {
    Logger.error('Erro ao aplicar correções completas do banco:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Revertendo correções completas do banco...')

    // Reverter servers
    try {
      await db.queryPanel('ALTER TABLE servers CHANGE COLUMN client_email cliente_email VARCHAR(255) NOT NULL')
      Logger.info('Revertida coluna: client_email -> cliente_email')
    } catch (error) {
      Logger.info('Coluna client_email não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE servers CHANGE COLUMN tcp_port porta_tcp INT NOT NULL')
      Logger.info('Revertida coluna: tcp_port -> porta_tcp')
    } catch (error) {
      Logger.info('Coluna tcp_port não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE servers CHANGE COLUMN mus_port porta_mus INT NOT NULL')
      Logger.info('Revertida coluna: mus_port -> porta_mus')
    } catch (error) {
      Logger.info('Coluna mus_port não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE servers CHANGE COLUMN nitro_port porta_nitro INT NOT NULL')
      Logger.info('Revertida coluna: nitro_port -> porta_nitro')
    } catch (error) {
      Logger.info('Coluna nitro_port não existe ou já foi revertida')
    }

    // Reverter plans
    try {
      await db.queryPanel('ALTER TABLE plans CHANGE COLUMN hestia_code codigo_hestiacp VARCHAR(50) NOT NULL')
      Logger.info('Revertida coluna: hestia_code -> codigo_hestiacp')
    } catch (error) {
      Logger.info('Coluna hestia_code não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE plans CHANGE COLUMN emulator_ram memoria_ram_emulador INT NOT NULL')
      Logger.info('Revertida coluna: emulator_ram -> memoria_ram_emulador')
    } catch (error) {
      Logger.info('Coluna emulator_ram não existe ou já foi revertida')
    }

    // Reverter reseller_plans
    try {
      await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN disk_space espaco INT NOT NULL')
      Logger.info('Revertida coluna: disk_space -> espaco')
    } catch (error) {
      Logger.info('Coluna disk_space não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN ram_memory memoria_ram INT NOT NULL')
      Logger.info('Revertida coluna: ram_memory -> memoria_ram')
    } catch (error) {
      Logger.info('Coluna ram_memory não existe ou já foi revertida')
    }

    try {
      await db.queryPanel('ALTER TABLE reseller_plans CHANGE COLUMN max_hotels max_servidores INT NOT NULL')
      Logger.info('Revertida coluna: max_hotels -> max_servidores')
    } catch (error) {
      Logger.info('Coluna max_hotels não existe ou já foi revertida')
    }

    Logger.info('Correções completas do banco revertidas!')
  } catch (error) {
    Logger.error('Erro ao reverter correções completas do banco:', error)
    throw error
  }
}