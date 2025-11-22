-- ============================================
-- GalaxyPanel v2 - Inicialização do Banco
-- ============================================

-- Criar banco se não existir
CREATE DATABASE IF NOT EXISTS `galaxypanel` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Usar o banco
USE `galaxypanel`;

-- Criar usuário da aplicação se não existir
CREATE USER IF NOT EXISTS 'galaxypanel'@'%' IDENTIFIED BY 'galaxypanel_pass';
GRANT ALL PRIVILEGES ON `galaxypanel`.* TO 'galaxypanel'@'%';
FLUSH PRIVILEGES;

-- Configurações adicionais
SET GLOBAL sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_AUTO_CREATE_USER,NO_ENGINE_SUBSTITUTION';
SET GLOBAL max_connections = 1000;
SET GLOBAL innodb_buffer_pool_size = 134217728; -- 128MB
SET GLOBAL innodb_log_file_size = 33554432; -- 32MB

-- Logs
SELECT 'GalaxyPanel database initialized successfully!' as message;
