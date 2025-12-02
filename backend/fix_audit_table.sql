-- Script para corrigir a tabela audit_logs adicionando colunas faltantes
-- Execute este script no banco de dados MySQL

USE pedro_galaxypanel;

-- Adicionar colunas faltantes se não existirem
ALTER TABLE audit_logs
ADD COLUMN IF NOT EXISTS user_type ENUM('admin', 'reseller', 'user') NOT NULL DEFAULT 'admin' AFTER user_id,
ADD COLUMN IF NOT EXISTS user_name VARCHAR(255) NULL AFTER user_type,
ADD COLUMN IF NOT EXISTS reseller_id INT NULL AFTER user_name,
ADD COLUMN IF NOT EXISTS reseller_name VARCHAR(255) NULL AFTER reseller_id,
ADD COLUMN IF NOT EXISTS severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium' AFTER reseller_name,
ADD COLUMN IF NOT EXISTS status ENUM('success', 'failed', 'warning') DEFAULT 'success' AFTER severity,
ADD COLUMN IF NOT EXISTS metadata JSON NULL AFTER status,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER metadata,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at;

-- Adicionar índices se não existirem
ALTER TABLE audit_logs
ADD INDEX IF NOT EXISTS idx_user_type (user_type),
ADD INDEX IF NOT EXISTS idx_reseller_id (reseller_id),
ADD INDEX IF NOT EXISTS idx_severity (severity),
ADD INDEX IF NOT EXISTS idx_status (status);

-- Adicionar foreign keys se não existirem
-- Primeiro verificar se as constraints já existem
SET @constraint_exists = (
    SELECT COUNT(*)
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
    AND TABLE_NAME = 'audit_logs'
    AND CONSTRAINT_NAME = 'audit_logs_ibfk_1'
);

SET @constraint_exists_2 = (
    SELECT COUNT(*)
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
    AND TABLE_NAME = 'audit_logs'
    AND CONSTRAINT_NAME = 'audit_logs_ibfk_2'
);

-- Adicionar foreign keys apenas se não existirem
SET @sql = IF(@constraint_exists = 0,
    'ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_ibfk_1 FOREIGN KEY (user_id) REFERENCES administrators(id) ON DELETE SET NULL',
    'SELECT "Foreign key audit_logs_ibfk_1 already exists"'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql2 = IF(@constraint_exists_2 = 0,
    'ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_ibfk_2 FOREIGN KEY (reseller_id) REFERENCES reseller_accounts(id) ON DELETE SET NULL',
    'SELECT "Foreign key audit_logs_ibfk_2 already exists"'
);
PREPARE stmt2 FROM @sql2;
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;

SELECT 'Tabela audit_logs corrigida com sucesso!' as status;