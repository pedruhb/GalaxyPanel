// Migration: Convert screenshots to JSON array
// This migration converts multiple screenshot columns to a single JSON array column

export async function up(db: any): Promise<void> {
  console.log('🔄 Executando migration: convert_screenshots_to_json')

  try {
    // Verificar se a coluna screenshots já existe
    const [existingColumn] = await db.query(`
      SELECT COUNT(*) as count
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME = 'screenshots'
    `)

    if (existingColumn[0].count === 0) {
      // Adicionar nova coluna screenshots como TEXT (mais compatível)
      await db.query(`
        ALTER TABLE cms
        ADD COLUMN screenshots TEXT DEFAULT ('[]') AFTER size
      `)
      console.log('✅ Coluna screenshots adicionada')
    } else {
      console.log('⚠️ Coluna screenshots já existe')
    }

    // Migrar dados usando uma query simples e direta
    await db.query(`
      UPDATE cms
      SET screenshots = CONCAT(
        '[',
        COALESCE(
          CONCAT(
            CASE WHEN screenshot1 IS NOT NULL AND screenshot1 != '' THEN CONCAT('"', REPLACE(screenshot1, '"', '\\"'), '"') ELSE NULL END,
            CASE WHEN screenshot2 IS NOT NULL AND screenshot2 != '' THEN CONCAT(',', '"', REPLACE(screenshot2, '"', '\\"'), '"') ELSE '' END,
            CASE WHEN screenshot3 IS NOT NULL AND screenshot3 != '' THEN CONCAT(',', '"', REPLACE(screenshot3, '"', '\\"'), '"') ELSE '' END,
            CASE WHEN screenshot4 IS NOT NULL AND screenshot4 != '' THEN CONCAT(',', '"', REPLACE(screenshot4, '"', '\\"'), '"') ELSE '' END,
            CASE WHEN screenshot5 IS NOT NULL AND screenshot5 != '' THEN CONCAT(',', '"', REPLACE(screenshot5, '"', '\\"'), '"') ELSE '' END,
            CASE WHEN screenshot6 IS NOT NULL AND screenshot6 != '' THEN CONCAT(',', '"', REPLACE(screenshot6, '"', '\\"'), '"') ELSE '' END,
            CASE WHEN screenshot7 IS NOT NULL AND screenshot7 != '' THEN CONCAT(',', '"', REPLACE(screenshot7, '"', '\\"'), '"') ELSE '' END,
            CASE WHEN screenshot8 IS NOT NULL AND screenshot8 != '' THEN CONCAT(',', '"', REPLACE(screenshot8, '"', '\\"'), '"') ELSE '' END,
            CASE WHEN screenshot9 IS NOT NULL AND screenshot9 != '' THEN CONCAT(',', '"', REPLACE(screenshot9, '"', '\\"'), '"') ELSE '' END,
            CASE WHEN screenshot10 IS NOT NULL AND screenshot10 != '' THEN CONCAT(',', '"', REPLACE(screenshot10, '"', '\\"'), '"') ELSE '' END
          ),
          ''
        ),
        ']'
      )
    `)

    console.log('✅ Dados migrados para JSON array')

    // Remover colunas antigas uma por uma
    const columnsToDrop = [
      'screenshot1', 'screenshot2', 'screenshot3', 'screenshot4', 'screenshot5',
      'screenshot6', 'screenshot7', 'screenshot8', 'screenshot9', 'screenshot10'
    ]

    for (const column of columnsToDrop) {
      try {
        await db.query(`ALTER TABLE cms DROP COLUMN ${column}`)
        console.log(`✅ Coluna ${column} removida`)
      } catch (error) {
        console.log(`⚠️ Não foi possível remover coluna ${column}:`, error.message)
      }
    }

    console.log('🎉 Migration 028 concluída com sucesso!')
  } catch (error) {
    console.error('❌ Migration 028 falhou:', error)
    throw error
  }
}

export async function down(db: any): Promise<void> {
  console.log('🔄 Revertendo migration: convert_screenshots_to_json')

  try {
    // Verificar se as colunas antigas existem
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
        console.log(`✅ Coluna ${column} recriada`)
      }
    } else {
      console.log('⚠️ Colunas screenshot já existem')
    }

    // Reverter dados usando queries diretas
    // Primeiro, extrair valores do JSON para cada posição
    const positions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    const columnNames = positions.map(i => `screenshot${i}`)

    // Usar uma abordagem mais simples: atualizar cada linha individualmente
    const [cmsRows] = await db.query(`SELECT id, screenshots FROM cms`)

    for (const row of cmsRows) {
      let screenshots = []
      try {
        screenshots = JSON.parse(row.screenshots || '[]')
      } catch (error) {
        console.log(`⚠️ Erro ao fazer parse do JSON para CMS ${row.id}:`, error.message)
        screenshots = []
      }

      // Preparar valores para UPDATE
      const values = positions.map(i => screenshots[i - 1] || null)

      await db.query(`
        UPDATE cms SET
          screenshot1 = ?, screenshot2 = ?, screenshot3 = ?, screenshot4 = ?,
          screenshot5 = ?, screenshot6 = ?, screenshot7 = ?, screenshot8 = ?,
          screenshot9 = ?, screenshot10 = ?
        WHERE id = ?
      `, [...values, row.id])
    }

    console.log('✅ Dados revertidos para colunas separadas')

    // Remover coluna screenshots
    await db.query(`ALTER TABLE cms DROP COLUMN screenshots`)
    console.log('✅ Coluna screenshots removida')

    console.log('🎉 Revert migration 028 concluída com sucesso!')
  } catch (error) {
    console.error('❌ Revert migration 028 falhou:', error)
    throw error
  }
}

