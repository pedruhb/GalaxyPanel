import { Database } from '@/config/database'

export const migration_016_fix_api_keys_foreign_key = {
  name: '016_fix_api_keys_foreign_key',
  up: async (db: Database): Promise<void> => {
    console.log('Executando migration 016: Corrigindo foreign key da tabela user_api_keys')

    // Remover a foreign key constraint existente
    try {
      await db.queryPanel(`
        ALTER TABLE user_api_keys
        DROP FOREIGN KEY user_api_keys_ibfk_1
      `)
      console.log('Foreign key removida com sucesso')
    } catch (error) {
      console.log('Foreign key já foi removida ou não existe:', error.message)
    }

    // Adicionar coluna user_type para identificar o tipo de usuário
    try {
      await db.queryPanel(`
        ALTER TABLE user_api_keys
        ADD COLUMN user_type ENUM('admin', 'client', 'reseller') DEFAULT 'admin' AFTER user_id
      `)
      console.log('Coluna user_type adicionada')
    } catch (error) {
      console.log('Coluna user_type já existe:', error.message)
    }

    // Criar índices para melhor performance
    try {
      await db.queryPanel(`
        ALTER TABLE user_api_keys
        ADD INDEX idx_user_type (user_type),
        ADD INDEX idx_user_type_user_id (user_type, user_id)
      `)
      console.log('Índices criados')
    } catch (error) {
      console.log('Índices já existem:', error.message)
    }

    console.log('Migration 016 executada com sucesso')
  },

  down: async (db: Database): Promise<void> => {
    console.log('Revertendo migration 016')

    // Remover índices
    try {
      await db.queryPanel(`
        ALTER TABLE user_api_keys
        DROP INDEX idx_user_type,
        DROP INDEX idx_user_type_user_id
      `)
    } catch (error) {
      console.log('Erro ao remover índices:', error.message)
    }

    // Remover coluna user_type
    try {
      await db.queryPanel(`
        ALTER TABLE user_api_keys
        DROP COLUMN user_type
      `)
    } catch (error) {
      console.log('Erro ao remover coluna user_type:', error.message)
    }

    // Recriar foreign key para administrators
    try {
      await db.queryPanel(`
        ALTER TABLE user_api_keys
        ADD CONSTRAINT user_api_keys_ibfk_1
        FOREIGN KEY (user_id) REFERENCES administrators(id) ON DELETE CASCADE
      `)
    } catch (error) {
      console.log('Erro ao recriar foreign key:', error.message)
    }

    console.log('Migration 016 revertida')
  }
}
