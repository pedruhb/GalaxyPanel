-- Executar estes comandos SQL no banco de dados para corrigir as colunas

-- 1. Corrigir tabela reseller_plans
ALTER TABLE reseller_plans CHANGE COLUMN espaco disk_space INT NOT NULL;
ALTER TABLE reseller_plans CHANGE COLUMN memoria_ram ram_memory INT NOT NULL;
ALTER TABLE reseller_plans CHANGE COLUMN max_servidores max_hotels INT NOT NULL;

-- Remover colunas duplicadas se existirem
ALTER TABLE reseller_plans DROP COLUMN IF EXISTS nome;

-- 2. Corrigir tabela plans
ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL;
ALTER TABLE plans CHANGE COLUMN memoria_ram_emulador emulator_ram INT NOT NULL;

-- Remover colunas duplicadas se existirem
ALTER TABLE plans DROP COLUMN IF EXISTS nome;
ALTER TABLE plans DROP COLUMN IF EXISTS espaco;

-- 3. Verificar resultado
SELECT 'RESELLER_PLANS:' as table_name;
DESCRIBE reseller_plans;

SELECT 'PLANS:' as table_name;
DESCRIBE plans;
