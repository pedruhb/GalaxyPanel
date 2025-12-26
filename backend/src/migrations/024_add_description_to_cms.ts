import Database from '../config/database'

export async function up(db: Database): Promise<void> {
  console.log('🔄 Executando migration: add_description_to_cms')

  try {
    // Verificar se a coluna já existe
    const columns = await db.queryPanel(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME = 'description'
    `)

    if (columns && columns.length > 0) {
      console.log('✅ Coluna description já existe na tabela cms')
      return
    }

    // Adicionar coluna description
    await db.queryPanel(`
      ALTER TABLE cms
      ADD COLUMN description TEXT NULL
      AFTER size
    `)

    console.log('✅ Coluna description adicionada à tabela cms')

  } catch (error) {
    console.error('❌ Erro ao executar migration add_description_to_cms:', error)
    throw error
  }
}

export async function down(db: Database): Promise<void> {
  console.log('🔄 Revertendo migration: add_description_to_cms')

  try {
    // Verificar se a coluna existe
    const columns = await db.queryPanel(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME = 'description'
    `)

    if (!columns || columns.length === 0) {
      console.log('✅ Coluna description não existe na tabela cms')
      return
    }

    // Remover coluna description
    await db.queryPanel(`
      ALTER TABLE cms
      DROP COLUMN description
    `)

    console.log('✅ Coluna description removida da tabela cms')

  } catch (error) {
    console.error('❌ Erro ao reverter migration add_description_to_cms:', error)
    throw error
  }
}
