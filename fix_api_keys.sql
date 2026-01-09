-- Script para corrigir a estrutura da tabela user_api_keys
-- Executar este script diretamente no MySQL

-- Remover a foreign key constraint existente
SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'user_api_keys'
    AND CONSTRAINT_NAME = 'user_api_keys_ibfk_1'
);

SET @sql = IF(@constraint_exists > 0,
    'ALTER TABLE user_api_keys DROP FOREIGN KEY user_api_keys_ibfk_1',
    'SELECT "Foreign key já foi removida ou não existe" as message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Adicionar coluna user_type se não existir
SET @column_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'user_api_keys'
    AND COLUMN_NAME = 'user_type'
);

SET @sql = IF(@column_exists = 0,
    'ALTER TABLE user_api_keys ADD COLUMN user_type ENUM(\'admin\', \'client\', \'reseller\') DEFAULT \'admin\' AFTER user_id',
    'SELECT "Coluna user_type já existe" as message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Criar índices se não existirem
SET @index1_exists = (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'user_api_keys'
    AND INDEX_NAME = 'idx_user_type'
);

SET @index2_exists = (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'user_api_keys'
    AND INDEX_NAME = 'idx_user_type_user_id'
);

SET @sql = IF(@index1_exists = 0,
    'ALTER TABLE user_api_keys ADD INDEX idx_user_type (user_type)',
    'SELECT "Índice idx_user_type já existe" as message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(@index2_exists = 0,
    'ALTER TABLE user_api_keys ADD INDEX idx_user_type_user_id (user_type, user_id)',
    'SELECT "Índice idx_user_type_user_id já existe" as message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SELECT 'Migration 016 executada com sucesso!' as result;
