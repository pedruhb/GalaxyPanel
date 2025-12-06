-- Corrigir colunas da tabela reseller_plans
ALTER TABLE reseller_plans CHANGE COLUMN espaco disk_space INT NOT NULL;
ALTER TABLE reseller_plans CHANGE COLUMN memoria_ram ram_memory INT NOT NULL;
ALTER TABLE reseller_plans CHANGE COLUMN max_servidores max_hotels INT NOT NULL;

-- Corrigir colunas da tabela plans
ALTER TABLE plans CHANGE COLUMN codigo_hestiacp hestia_code VARCHAR(50) NOT NULL;
ALTER TABLE plans CHANGE COLUMN memoria_ram_emulador emulator_ram INT NOT NULL;

-- Remover colunas duplicadas em português (se existirem)
ALTER TABLE reseller_plans DROP COLUMN IF EXISTS nome;
ALTER TABLE plans DROP COLUMN IF EXISTS nome;
ALTER TABLE plans DROP COLUMN IF EXISTS espaco;
