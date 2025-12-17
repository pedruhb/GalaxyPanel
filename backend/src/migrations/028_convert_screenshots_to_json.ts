import Database from '@/config/database'
import { Logger } from '@/utils/logger'

export async function up(db: Database): Promise<void> {
  Logger.info('Migration 028: Converting screenshots to JSON array')

  try {
    // Adicionar nova coluna screenshots como JSON
    await db.query(`
      ALTER TABLE cms
      ADD COLUMN screenshots JSON DEFAULT ('[]') AFTER size
    `)

    // Migrar dados das colunas antigas para a nova coluna JSON
    await db.query(`
      UPDATE cms
      SET screenshots = JSON_ARRAY(
        COALESCE(screenshot1, NULL),
        COALESCE(screenshot2, NULL),
        COALESCE(screenshot3, NULL),
        COALESCE(screenshot4, NULL),
        COALESCE(screenshot5, NULL),
        COALESCE(screenshot6, NULL),
        COALESCE(screenshot7, NULL),
        COALESCE(screenshot8, NULL),
        COALESCE(screenshot9, NULL),
        COALESCE(screenshot10, NULL)
      )
    `)

    // Remover colunas antigas
    const columnsToDrop = [
      'screenshot1', 'screenshot2', 'screenshot3', 'screenshot4', 'screenshot5',
      'screenshot6', 'screenshot7', 'screenshot8', 'screenshot9', 'screenshot10'
    ]

    for (const column of columnsToDrop) {
      try {
        await db.query(`ALTER TABLE cms DROP COLUMN ${column}`)
        Logger.info(`Dropped column: ${column}`)
      } catch (error) {
        Logger.warn(`Could not drop column ${column}:`, error)
      }
    }

    Logger.info('Migration 028: Screenshots converted to JSON array successfully')
  } catch (error) {
    Logger.error('Migration 028 failed:', error)
    throw error
  }
}

export async function down(db: Database): Promise<void> {
  Logger.info('Migration 028 down: Reverting screenshots to separate columns')

  try {
    // Recriar colunas antigas
    const columnsToAdd = [
      'screenshot1', 'screenshot2', 'screenshot3', 'screenshot4', 'screenshot5',
      'screenshot6', 'screenshot7', 'screenshot8', 'screenshot9', 'screenshot10'
    ]

    for (const column of columnsToAdd) {
      await db.query(`ALTER TABLE cms ADD COLUMN ${column} VARCHAR(500) DEFAULT NULL`)
    }

    // Migrar dados da coluna JSON de volta para as colunas separadas
    await db.query(`
      UPDATE cms
      SET
        screenshot1 = JSON_UNQUOTE(JSON_EXTRACT(screenshots, '$[0]')),
        screenshot2 = JSON_UNQUOTE(JSON_EXTRACT(screenshots, '$[1]')),
        screenshot3 = JSON_UNQUOTE(JSON_EXTRACT(screenshots, '$[2]')),
        screenshot4 = JSON_UNQUOTE(JSON_EXTRACT(screenshots, '$[3]')),
        screenshot5 = JSON_UNQUOTE(JSON_EXTRACT(screenshots, '$[4]')),
        screenshot6 = JSON_UNQUOTE(JSON_EXTRACT(screenshots, '$[5]')),
        screenshot7 = JSON_UNQUOTE(JSON_EXTRACT(screenshots, '$[6]')),
        screenshot8 = JSON_UNQUOTE(JSON_EXTRACT(screenshots, '$[7]')),
        screenshot9 = JSON_UNQUOTE(JSON_EXTRACT(screenshots, '$[8]')),
        screenshot10 = JSON_UNQUOTE(JSON_EXTRACT(screenshots, '$[9]'))
    `)

    // Remover coluna screenshots
    await db.query(`ALTER TABLE cms DROP COLUMN screenshots`)

    Logger.info('Migration 028 down: Screenshots reverted to separate columns successfully')
  } catch (error) {
    Logger.error('Migration 028 down failed:', error)
    throw error
  }
}

