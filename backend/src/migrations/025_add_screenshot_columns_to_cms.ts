import Database from '../config/database'

export async function up(db: Database): Promise<void> {
  console.log('🔄 Executando migration: add_screenshot_columns_to_cms')

  try {
    const screenshotColumns = ['screenshot4', 'screenshot5', 'screenshot6', 'screenshot7', 'screenshot8', 'screenshot9', 'screenshot10']

    for (const column of screenshotColumns) {
      // Verificar se a coluna já existe
      const columns = await db.queryPanel(`
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'cms'
          AND COLUMN_NAME = '${column}'
      `)

      if (columns && columns.length > 0) {
        console.log(`✅ Coluna ${column} já existe na tabela cms`)
        continue
      }

      // Adicionar coluna
      await db.queryPanel(`
        ALTER TABLE cms
        ADD COLUMN ${column} VARCHAR(500) NULL
      `)

      console.log(`✅ Coluna ${column} adicionada à tabela cms`)
    }

  } catch (error) {
    console.error('❌ Erro ao executar migration add_screenshot_columns_to_cms:', error)
    throw error
  }
}

export async function down(db: Database): Promise<void> {
  console.log('🔄 Revertendo migration: add_screenshot_columns_to_cms')

  try {
    const screenshotColumns = ['screenshot4', 'screenshot5', 'screenshot6', 'screenshot7', 'screenshot8', 'screenshot9', 'screenshot10']

    for (const column of screenshotColumns) {
      // Verificar se a coluna existe
      const columns = await db.queryPanel(`
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'cms'
          AND COLUMN_NAME = '${column}'
      `)

      if (!columns || columns.length === 0) {
        console.log(`✅ Coluna ${column} não existe na tabela cms`)
        continue
      }

      // Remover coluna
      await db.queryPanel(`
        ALTER TABLE cms
        DROP COLUMN ${column}
      `)

      console.log(`✅ Coluna ${column} removida da tabela cms`)
    }

  } catch (error) {
    console.error('❌ Erro ao reverter migration add_screenshot_columns_to_cms:', error)
    throw error
  }
}
