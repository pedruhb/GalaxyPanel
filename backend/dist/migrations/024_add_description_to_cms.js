"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
async function up(db) {
    console.log('🔄 Executando migration: add_description_to_cms');
    try {
        // Verificar se a coluna já existe
        const columns = await db.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME = 'description'
    `);
        if (columns && columns.length > 0) {
            console.log('✅ Coluna description já existe na tabela cms');
            return;
        }
        // Adicionar coluna description
        await db.query(`
      ALTER TABLE cms
      ADD COLUMN description TEXT NULL
      AFTER size
    `);
        console.log('✅ Coluna description adicionada à tabela cms');
    }
    catch (error) {
        console.error('❌ Erro ao executar migration add_description_to_cms:', error);
        throw error;
    }
}
async function down(db) {
    console.log('🔄 Revertendo migration: add_description_to_cms');
    try {
        // Verificar se a coluna existe
        const columns = await db.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'cms'
        AND COLUMN_NAME = 'description'
    `);
        if (!columns || columns.length === 0) {
            console.log('✅ Coluna description não existe na tabela cms');
            return;
        }
        // Remover coluna description
        await db.query(`
      ALTER TABLE cms
      DROP COLUMN description
    `);
        console.log('✅ Coluna description removida da tabela cms');
    }
    catch (error) {
        console.error('❌ Erro ao reverter migration add_description_to_cms:', error);
        throw error;
    }
}
//# sourceMappingURL=024_add_description_to_cms.js.map