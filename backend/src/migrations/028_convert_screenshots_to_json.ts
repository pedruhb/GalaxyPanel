// Migration: Convert screenshots to JSON array
// This migration converts multiple screenshot columns to a single JSON array column

export async function up(db: any): Promise<void> {
  console.log('🔄 Executando migration: convert_screenshots_to_json')

  try {
    // Verificar se a coluna screenshots já existe
    const existingColumn = await db.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME = 'screenshots'
    `)

    if (!existingColumn || existingColumn.length === 0) {
      // Adicionar nova coluna screenshots como TEXT (mais compatível)
      await db.query(`
        ALTER TABLE cms
        ADD COLUMN screenshots TEXT DEFAULT ('[]') AFTER size
      `)
      console.log('✅ Coluna screenshots adicionada')
    } else {
      console.log('⚠️ Coluna screenshots já existe')
    }

    // Migrar dados linha por linha para garantir segurança
    const cmsRows = await db.query(`
      SELECT id, screenshot1, screenshot2, screenshot3, screenshot4, screenshot5,
             screenshot6, screenshot7, screenshot8, screenshot9, screenshot10
      FROM cms
    `)

    console.log(`📊 Migrando ${cmsRows.length} registros CMS...`)

    for (const row of cmsRows) {
      const screenshots = []

      // Adicionar screenshots não nulos ao array
      for (let i = 1; i <= 10; i++) {
        const screenshot = row[`screenshot${i}`]
        if (screenshot && String(screenshot).trim() !== '') {
          screenshots.push(String(screenshot))
        }
      }

      // Atualizar a linha com o JSON array
      await db.query(
        'UPDATE cms SET screenshots = ? WHERE id = ?',
        [JSON.stringify(screenshots), row.id]
      )
    }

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
    const existingColumns = await db.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME IN ('screenshot1', 'screenshot2', 'screenshot3')
    `)

    if (!existingColumns || existingColumns.length < 3) {
      // Recriar colunas antigas
      const columnsToAdd = [
        'screenshot1', 'screenshot2', 'screenshot3', 'screenshot4', 'screenshot5',
        'screenshot6', 'screenshot7', 'screenshot8', 'screenshot9', 'screenshot10'
      ]

      for (const column of columnsToAdd) {
        try {
          await db.query(`ALTER TABLE cms ADD COLUMN ${column} VARCHAR(500) DEFAULT NULL`)
          console.log(`✅ Coluna ${column} recriada`)
        } catch (error) {
          console.log(`⚠️ Coluna ${column} já existe ou erro ao criar:`, error.message)
        }
      }
    } else {
      console.log('⚠️ Colunas screenshot já existem')
    }

    // Reverter dados usando queries diretas
    // Primeiro, extrair valores do JSON para cada posição
    const positions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    const columnNames = positions.map(i => `screenshot${i}`)

    // Usar uma abordagem mais simples: atualizar cada linha individualmente
    const cmsRows = await db.query(`SELECT id, screenshots FROM cms`)

    if (!cmsRows || cmsRows.length === 0) {
      console.log('⚠️ Nenhum registro CMS encontrado para reverter')
    } else {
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
