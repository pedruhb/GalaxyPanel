import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Executando migration: Atualização da estrutura para compatibilidade com frontend')

    // Atualizar tabela plans para incluir campos do frontend
    await db.queryPanel(`
      ALTER TABLE plans
      ADD COLUMN IF NOT EXISTS nome VARCHAR(255) DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS codigo_hestiacp VARCHAR(255) DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS espaco INT DEFAULT 0,
      ADD COLUMN IF NOT EXISTS memoria_ram_emulador INT DEFAULT 0,
      ADD COLUMN IF NOT EXISTS status ENUM('ativo', 'inativo') DEFAULT 'ativo'
    `)

    // Migrar dados existentes para os novos campos
    await db.queryPanel(`
      UPDATE plans SET
        nome = name,
        codigo_hestiacp = hestia_name,
        espaco = disk_space,
        memoria_ram_emulador = 512, -- valor padrão
        status = CASE WHEN is_active = 1 THEN 'ativo' ELSE 'inativo' END
      WHERE nome IS NULL OR nome = ''
    `)

    // Atualizar tabela reseller_plans para incluir campos do frontend
    await db.queryPanel(`
      ALTER TABLE reseller_plans
      ADD COLUMN IF NOT EXISTS nome VARCHAR(100) DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS espaco INT DEFAULT 0,
      ADD COLUMN IF NOT EXISTS memoria_ram INT DEFAULT 0,
      ADD COLUMN IF NOT EXISTS max_servidores INT DEFAULT 0,
      ADD COLUMN IF NOT EXISTS status ENUM('ativo', 'inativo') DEFAULT 'ativo'
    `)

    // Migrar dados existentes para os novos campos
    await db.queryPanel(`
      UPDATE reseller_plans SET
        nome = name,
        espaco = max_disk_space,
        memoria_ram = 1024, -- valor padrão
        max_servidores = max_hotels,
        status = CASE WHEN is_active = 1 THEN 'ativo' ELSE 'inativo' END
      WHERE nome IS NULL OR nome = ''
    `)

    // Atualizar tabela cms para incluir campos adicionais do frontend
    await db.queryPanel(`
      ALTER TABLE cms
      ADD COLUMN IF NOT EXISTS versao VARCHAR(50) DEFAULT '1.0',
      ADD COLUMN IF NOT EXISTS tamanho VARCHAR(50) DEFAULT '0 MB',
      ADD COLUMN IF NOT EXISTS data_upload TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      ADD COLUMN IF NOT EXISTS status ENUM('ativo', 'inativo') DEFAULT 'ativo',
      ADD COLUMN IF NOT EXISTS is_default BOOLEAN DEFAULT FALSE
    `)

    // Inserir dados de teste para plans se não existirem
    await db.queryPanel(`
      INSERT IGNORE INTO plans (nome, codigo_hestiacp, espaco, memoria_ram_emulador, status, description, price, is_active)
      VALUES
      ('Básico', 'basic_plan', 1024, 512, 'ativo', 'Plano básico para pequenos hotéis', 9.99, 1),
      ('Profissional', 'pro_plan', 2048, 1024, 'ativo', 'Plano profissional com mais recursos', 19.99, 1),
      ('Premium', 'premium_plan', 5120, 2048, 'ativo', 'Plano premium completo', 39.99, 1)
    `)

    // Inserir dados de teste para cms se não existirem
    await db.queryPanel(`
      INSERT IGNORE INTO cms (type, name, filename, versao, tamanho, status, file_path, config_path, config_content)
      VALUES
      ('cosmic', 'Cosmic CMS v2.0', 'cosmic.tar', '2.0', '15.2 MB', 'ativo', '/uploads/cms/cosmic.tar', '/config/cosmic.php', '<?php\n// Configuração Cosmic\n$config = [];'),
      ('brain', 'Brain CMS v1.5', 'brain.tar', '1.5', '12.8 MB', 'ativo', '/uploads/cms/brain.tar', '/config/brain.php', '<?php\n// Configuração Brain\n$config = [];')
    `)

    Logger.info('Migration concluída: Atualização da estrutura para compatibilidade com frontend')
  } catch (error) {
    Logger.error('Erro na migration:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Revertendo migration: Atualização da estrutura para compatibilidade com frontend')

    // Remover colunas adicionadas
    await db.queryPanel('ALTER TABLE plans DROP COLUMN IF EXISTS nome')
    await db.queryPanel('ALTER TABLE plans DROP COLUMN IF EXISTS codigo_hestiacp')
    await db.queryPanel('ALTER TABLE plans DROP COLUMN IF EXISTS espaco')
    await db.queryPanel('ALTER TABLE plans DROP COLUMN IF EXISTS memoria_ram_emulador')
    await db.queryPanel('ALTER TABLE plans DROP COLUMN IF EXISTS status')

    await db.queryPanel('ALTER TABLE reseller_plans DROP COLUMN IF EXISTS nome')
    await db.queryPanel('ALTER TABLE reseller_plans DROP COLUMN IF EXISTS espaco')
    await db.queryPanel('ALTER TABLE reseller_plans DROP COLUMN IF EXISTS memoria_ram')
    await db.queryPanel('ALTER TABLE reseller_plans DROP COLUMN IF EXISTS max_servidores')
    await db.queryPanel('ALTER TABLE reseller_plans DROP COLUMN IF EXISTS status')

    await db.queryPanel('ALTER TABLE cms DROP COLUMN IF EXISTS versao')
    await db.queryPanel('ALTER TABLE cms DROP COLUMN IF EXISTS tamanho')
    await db.queryPanel('ALTER TABLE cms DROP COLUMN IF EXISTS data_upload')
    await db.queryPanel('ALTER TABLE cms DROP COLUMN IF EXISTS status')

    Logger.info('Migration revertida: Atualização da estrutura para compatibilidade com frontend')
  } catch (error) {
    Logger.error('Erro ao reverter migration:', error)
    throw error
  }
}
