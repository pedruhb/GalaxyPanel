// Migration: Convert screenshots to JSON array
// This migration converts multiple screenshot columns to a single JSON array column

export async function up(db: any): Promise<void> {
  console.log('🔄 Executando migration: convert_screenshots_to_json')

  try {
    // Verificar se a coluna screenshots já existe
    const existingColumn = await db.queryPanel(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME = 'screenshots'
    `)

    if (!existingColumn || existingColumn.length === 0) {
      // Adicionar nova coluna screenshots como TEXT (mais compatível)
      await db.queryPanel(`
        ALTER TABLE cms
        ADD COLUMN screenshots TEXT DEFAULT ('[]') AFTER size
      `)
      console.log('✅ Coluna screenshots adicionada')
    } else {
      console.log('⚠️ Coluna screenshots já existe')
    }

    // Verificar se as colunas screenshot1-10 ainda existem
    const oldColumns = await db.queryPanel(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME IN ('screenshot1', 'screenshot2', 'screenshot3', 'screenshot4', 'screenshot5',
                           'screenshot6', 'screenshot7', 'screenshot8', 'screenshot9', 'screenshot10')
    `)

    const existingOldColumns = oldColumns.map((col: any) => col.COLUMN_NAME)

    if (existingOldColumns.length > 0) {
      console.log(`📊 Encontradas ${existingOldColumns.length} colunas antigas para migrar`)

      // Construir SELECT dinâmico apenas com colunas que existem
      const selectColumns = ['id', ...existingOldColumns].join(', ')

      // Migrar dados linha por linha para garantir segurança
      const cmsRows = await db.queryPanel(`
        SELECT ${selectColumns}
        FROM cms
      `)

      console.log(`📊 Migrando ${cmsRows.length} registros CMS...`)

      for (const row of cmsRows) {
        const screenshots = []

        // Adicionar screenshots não nulos ao array (apenas das colunas que existem)
        for (const colName of existingOldColumns) {
          const screenshot = row[colName]
          if (screenshot && String(screenshot).trim() !== '') {
            screenshots.push(String(screenshot))
          }
        }

        // Verificar se já tem dados na coluna screenshots
        const currentScreenshots = row.screenshots
        let finalScreenshots = screenshots

        if (currentScreenshots) {
          try {
            const parsed = JSON.parse(currentScreenshots)
            if (Array.isArray(parsed) && parsed.length > 0) {
              // Se já tem dados, mesclar (evitar duplicatas)
              const merged = [...new Set([...parsed, ...screenshots])]
              finalScreenshots = merged
              console.log(`⚠️ CMS ${row.id} já tinha screenshots, mesclando dados`)
            }
          } catch (e) {
            // Se não conseguir fazer parse, usar apenas os novos
            console.log(`⚠️ CMS ${row.id} tinha screenshots inválidos, usando apenas novos`)
          }
        }

        // Atualizar a linha com o JSON array
        await db.queryPanel(
          'UPDATE cms SET screenshots = ? WHERE id = ?',
          [JSON.stringify(finalScreenshots), row.id]
        )
      }

      console.log('✅ Dados migrados para JSON array')

      // Remover colunas antigas uma por uma
      for (const column of existingOldColumns) {
        try {
          await db.queryPanel(`ALTER TABLE cms DROP COLUMN ${column}`)
          console.log(`✅ Coluna ${column} removida`)
        } catch (error: any) {
          console.log(`⚠️ Não foi possível remover coluna ${column}:`, error.message)
        }
      }
    } else {
      console.log('✅ Colunas screenshot1-10 já foram removidas, migração já estava completa')

      // Garantir que todos os registros têm screenshots válidos
      const cmsRows = await db.queryPanel(`SELECT id, screenshots FROM cms`)

      for (const row of cmsRows) {
        if (!row.screenshots || row.screenshots.trim() === '' || row.screenshots === '[]') {
          await db.queryPanel(
            'UPDATE cms SET screenshots = ? WHERE id = ?',
            [JSON.stringify([]), row.id]
          )
        } else {
          // Validar JSON
          try {
            JSON.parse(row.screenshots)
          } catch (e) {
            console.log(`⚠️ Corrigindo JSON inválido para CMS ${row.id}`)
            await db.queryPanel(
              'UPDATE cms SET screenshots = ? WHERE id = ?',
              [JSON.stringify([]), row.id]
            )
          }
        }
      }

      console.log('✅ Validação de dados concluída')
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
    const existingColumns = await db.queryPanel(`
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
          await db.queryPanel(`ALTER TABLE cms ADD COLUMN ${column} VARCHAR(500) DEFAULT NULL`)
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
      const cmsRows = await db.queryPanel(`SELECT id, screenshots FROM cms`)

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

        await db.queryPanel(`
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
    await db.queryPanel(`ALTER TABLE cms DROP COLUMN screenshots`)
    console.log('✅ Coluna screenshots removida')

    console.log('🎉 Revert migration 028 concluída com sucesso!')
  } catch (error) {
    console.error('❌ Revert migration 028 falhou:', error)
    throw error
  }
}
