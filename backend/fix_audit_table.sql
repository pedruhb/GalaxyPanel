-- Script para corrigir a tabela audit_logs
-- Execute este script no servidor MySQL para adicionar a coluna user_type faltante

USE galaxypanel;

-- Adicionar coluna user_type se não existir
ALTER TABLE audit_logs
ADD COLUMN IF NOT EXISTS user_type ENUM('admin', 'reseller', 'user') NOT NULL DEFAULT 'admin' AFTER user_id;

-- Adicionar coluna user_name se não existir
ALTER TABLE audit_logs
ADD COLUMN IF NOT EXISTS user_name VARCHAR(255) NULL AFTER user_type;

-- Adicionar coluna reseller_id se não existir
ALTER TABLE audit_logs
ADD COLUMN IF NOT EXISTS reseller_id INT NULL AFTER user_name;

-- Adicionar coluna reseller_name se não existir
ALTER TABLE audit_logs
ADD COLUMN IF NOT EXISTS reseller_name VARCHAR(255) NULL AFTER reseller_id;

-- Adicionar índices se não existirem
ALTER TABLE audit_logs
ADD INDEX IF NOT EXISTS idx_user_type (user_type),
ADD INDEX IF NOT EXISTS idx_reseller_id (reseller_id);

-- Verificar estrutura da tabela
DESCRIBE audit_logs;

SELECT 'Tabela audit_logs corrigida com sucesso!' as status;
