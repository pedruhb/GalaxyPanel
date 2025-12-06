import Database from '../config/database'
import Logger from '../utils/logger'

export default {
  name: '018_plans_hestia_code',

  async up(db: Database): Promise<void> {
    Logger.info('Ensuring plans table hestia_code column is correctly named...')

    // Check if column exists with old name and rename it
    try {
      await db.query('DESCRIBE plans codigo_hestiacp')
      Logger.info('Found codigo_hestiacp column, renaming to hestia_code...')
      await db.query('ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL')
    } catch (error) {
      Logger.info('codigo_hestiacp column not found or already renamed')
    }

    // Verify the column exists with correct name
    try {
      await db.query('DESCRIBE plans hestia_code')
      Logger.info('hestia_code column verified successfully')
    } catch (error) {
      Logger.error('hestia_code column missing after migration attempt')
      throw error
    }

    Logger.info('Plans table hestia_code column migration completed successfully!')
  },

  async down(db: Database): Promise<void> {
    Logger.info('Reverting plans table hestia_code column...')

    // Check if column exists with new name and rename it back
    try {
      await db.query('DESCRIBE plans hestia_code')
      Logger.info('Found hestia_code column, reverting to codigo_hestiacp...')
      await db.query('ALTER TABLE plans CHANGE COLUMN hestia_code codigo_hestiacp VARCHAR(50) NOT NULL')
    } catch (error) {
      Logger.info('hestia_code column not found or already reverted')
    }

    Logger.info('Plans table hestia_code column reverted successfully!')
  }
}
