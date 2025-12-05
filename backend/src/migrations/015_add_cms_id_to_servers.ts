import Database from '../config/database'
import { Logger } from '../utils/logger'

export async function up(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Executando migração 015: Adicionando cms_id aos servidores')

    // Adicionar coluna cms_id
    await db.query(`
      ALTER TABLE servers
      ADD COLUMN cms_id INT NULL DEFAULT NULL,
      ADD CONSTRAINT fk_servers_cms_id FOREIGN KEY (cms_id) REFERENCES cms(id) ON DELETE SET NULL
    `)

    // Migrar dados existentes: definir cms_id baseado no cms_type
    // Para servidores com cms_type = 'cosmic', buscar o primeiro CMS com name LIKE '%cosmic%'
    // Para servidores com cms_type = 'brain', buscar o primeiro CMS com name LIKE '%brain%'

    // Primeiro, buscar CMS disponíveis
    const [cmsList] = await db.query('SELECT id, name FROM cms WHERE is_active = TRUE ORDER BY id ASC')

    // Para cada tipo de CMS, definir o cms_id
    for (const cms of cmsList) {
      if (cms.name.toLowerCase().includes('cosmic')) {
        await db.query('UPDATE servers SET cms_id = ? WHERE cms_type = "cosmic" AND cms_id IS NULL', [cms.id])
      } else if (cms.name.toLowerCase().includes('brain')) {
        await db.query('UPDATE servers SET cms_id = ? WHERE cms_type = "brain" AND cms_id IS NULL', [cms.id])
      }
    }

    // Para servidores sem cms_type definido, definir como cosmic (primeiro CMS cosmic encontrado)
    const [cosmicCms] = await db.query('SELECT id FROM cms WHERE name LIKE "%cosmic%" AND is_active = TRUE ORDER BY id ASC LIMIT 1')
    if (cosmicCms.length > 0) {
      await db.query('UPDATE servers SET cms_id = ? WHERE (cms_type IS NULL OR cms_type = "") AND cms_id IS NULL', [cosmicCms[0].id])
    }

    Logger.info('Migração 015 concluída com sucesso')
  } catch (error) {
    Logger.error('Erro na migração 015:', error)
    throw error
  }
}

export async function down(): Promise<void> {
  const db = Database.getInstance()

  try {
    Logger.info('Revertendo migração 015: Removendo cms_id dos servidores')

    // Remover a foreign key e coluna
    await db.query('ALTER TABLE servers DROP FOREIGN KEY fk_servers_cms_id')
    await db.query('ALTER TABLE servers DROP COLUMN cms_id')

    Logger.info('Migração 015 revertida com sucesso')
  } catch (error) {
    Logger.error('Erro ao reverter migração 015:', error)
    throw error
  }
}
