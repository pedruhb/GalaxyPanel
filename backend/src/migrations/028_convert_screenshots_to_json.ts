import Database from '@/config/database'
import { Logger } from '@/utils/logger'

export async function up(db: Database): Promise<void> {
  Logger.info('Migration 028: Converting screenshots to JSON array')

  try {
    // Verificar se a coluna screenshots já existe (rollback anterior)
    const [existingColumn] = await db.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME = 'screenshots'
    `)

    if (existingColumn.length === 0) {
      // Adicionar nova coluna screenshots como JSON
      await db.query(`
        ALTER TABLE cms
        ADD COLUMN screenshots JSON DEFAULT ('[]') AFTER size
      `)
      Logger.info('Added screenshots JSON column')
    } else {
      Logger.info('Screenshots JSON column already exists')
    }

    // Migrar dados das colunas antigas para a nova coluna JSON usando uma procedure temporária
    await db.query(`
      DELIMITER //
      CREATE PROCEDURE migrate_screenshots()
      BEGIN
        DECLARE done INT DEFAULT FALSE;
        DECLARE cms_id INT;
        DECLARE s1, s2, s3, s4, s5, s6, s7, s8, s9, s10 VARCHAR(500);
        DECLARE cur CURSOR FOR SELECT id, screenshot1, screenshot2, screenshot3, screenshot4, screenshot5, screenshot6, screenshot7, screenshot8, screenshot9, screenshot10 FROM cms;
        DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

        OPEN cur;

        read_loop: LOOP
          FETCH cur INTO cms_id, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10;
          IF done THEN
            LEAVE read_loop;
          END IF;

          -- Criar array JSON com valores não nulos
          SET @json_array = '[]';
          SET @items = '';

          IF s1 IS NOT NULL AND s1 != '' THEN SET @items = CONCAT(@items, IF(@items != '', ',', ''), '"', REPLACE(s1, '"', '\\"'), '"'); END IF;
          IF s2 IS NOT NULL AND s2 != '' THEN SET @items = CONCAT(@items, IF(@items != '', ',', ''), '"', REPLACE(s2, '"', '\\"'), '"'); END IF;
          IF s3 IS NOT NULL AND s3 != '' THEN SET @items = CONCAT(@items, IF(@items != '', ',', ''), '"', REPLACE(s3, '"', '\\"'), '"'); END IF;
          IF s4 IS NOT NULL AND s4 != '' THEN SET @items = CONCAT(@items, IF(@items != '', ',', ''), '"', REPLACE(s4, '"', '\\"'), '"'); END IF;
          IF s5 IS NOT NULL AND s5 != '' THEN SET @items = CONCAT(@items, IF(@items != '', ',', ''), '"', REPLACE(s5, '"', '\\"'), '"'); END IF;
          IF s6 IS NOT NULL AND s6 != '' THEN SET @items = CONCAT(@items, IF(@items != '', ',', ''), '"', REPLACE(s6, '"', '\\"'), '"'); END IF;
          IF s7 IS NOT NULL AND s7 != '' THEN SET @items = CONCAT(@items, IF(@items != '', ',', ''), '"', REPLACE(s7, '"', '\\"'), '"'); END IF;
          IF s8 IS NOT NULL AND s8 != '' THEN SET @items = CONCAT(@items, IF(@items != '', ',', ''), '"', REPLACE(s8, '"', '\\"'), '"'); END IF;
          IF s9 IS NOT NULL AND s9 != '' THEN SET @items = CONCAT(@items, IF(@items != '', ',', ''), '"', REPLACE(s9, '"', '\\"'), '"'); END IF;
          IF s10 IS NOT NULL AND s10 != '' THEN SET @items = CONCAT(@items, IF(@items != '', ',', ''), '"', REPLACE(s10, '"', '\\"'), '"'); END IF;

          IF @items != '' THEN
            SET @json_array = CONCAT('[', @items, ']');
          END IF;

          UPDATE cms SET screenshots = @json_array WHERE id = cms_id;
        END LOOP;

        CLOSE cur;
      END //
      DELIMITER ;
    `)

    // Executar a procedure
    await db.query(`CALL migrate_screenshots()`)

    // Remover a procedure
    await db.query(`DROP PROCEDURE IF EXISTS migrate_screenshots`)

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
    // Verificar se as colunas antigas já existem
    const [existingColumns] = await db.query(`
      SELECT COUNT(*) as count
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME IN ('screenshot1', 'screenshot2', 'screenshot3')
    `)

    if (existingColumns[0].count < 3) {
      // Recriar colunas antigas
      const columnsToAdd = [
        'screenshot1', 'screenshot2', 'screenshot3', 'screenshot4', 'screenshot5',
        'screenshot6', 'screenshot7', 'screenshot8', 'screenshot9', 'screenshot10'
      ]

      for (const column of columnsToAdd) {
        await db.query(`ALTER TABLE cms ADD COLUMN ${column} VARCHAR(500) DEFAULT NULL`)
      }
      Logger.info('Added screenshot columns')
    } else {
      Logger.info('Screenshot columns already exist')
    }

    // Migrar dados da coluna JSON de volta para as colunas separadas usando procedure
    await db.query(`
      DELIMITER //
      CREATE PROCEDURE revert_screenshots()
      BEGIN
        DECLARE done INT DEFAULT FALSE;
        DECLARE cms_id INT;
        DECLARE json_data JSON;
        DECLARE cur CURSOR FOR SELECT id, screenshots FROM cms;
        DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

        OPEN cur;

        read_loop: LOOP
          FETCH cur INTO cms_id, json_data;
          IF done THEN
            LEAVE read_loop;
          END IF;

          -- Extrair valores do JSON
          UPDATE cms SET
            screenshot1 = JSON_UNQUOTE(JSON_EXTRACT(json_data, '$[0]')),
            screenshot2 = JSON_UNQUOTE(JSON_EXTRACT(json_data, '$[1]')),
            screenshot3 = JSON_UNQUOTE(JSON_EXTRACT(json_data, '$[2]')),
            screenshot4 = JSON_UNQUOTE(JSON_EXTRACT(json_data, '$[3]')),
            screenshot5 = JSON_UNQUOTE(JSON_EXTRACT(json_data, '$[4]')),
            screenshot6 = JSON_UNQUOTE(JSON_EXTRACT(json_data, '$[5]')),
            screenshot7 = JSON_UNQUOTE(JSON_EXTRACT(json_data, '$[6]')),
            screenshot8 = JSON_UNQUOTE(JSON_EXTRACT(json_data, '$[7]')),
            screenshot9 = JSON_UNQUOTE(JSON_EXTRACT(json_data, '$[8]')),
            screenshot10 = JSON_UNQUOTE(JSON_EXTRACT(json_data, '$[9]'))
          WHERE id = cms_id;
        END LOOP;

        CLOSE cur;
      END //
      DELIMITER ;
    `)

    // Executar a procedure
    await db.query(`CALL revert_screenshots()`)

    // Remover a procedure
    await db.query(`DROP PROCEDURE IF EXISTS revert_screenshots`)

    // Remover coluna screenshots
    await db.query(`ALTER TABLE cms DROP COLUMN screenshots`)

    Logger.info('Migration 028 down: Screenshots reverted to separate columns successfully')
  } catch (error) {
    Logger.error('Migration 028 down failed:', error)
    throw error
  }
}

