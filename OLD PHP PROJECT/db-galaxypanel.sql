-- --------------------------------------------------------
-- Servidor:                     127.0.0.1
-- Versão do servidor:           8.0.31 - MySQL Community Server - GPL
-- OS do Servidor:               Win64
-- HeidiSQL Versão:              12.1.0.6537
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

-- Copiando estrutura para tabela vestacp.administradores
CREATE TABLE IF NOT EXISTS `administradores` (
  `id` int NOT NULL AUTO_INCREMENT,
  `usuario` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `senha` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.administradores: ~2 rows (aproximadamente)
INSERT INTO `administradores` (`id`, `usuario`, `senha`) VALUES
	(1, 'admin', '$2y$10$.WroEw5g6Ri3WfL7UMkvwe.2TWx/8Ihdsz6vZ0PdWuSENH2frf.X.'),
	(2, 'PHB', '$2y$10$GbkDCx0BGOwJSawjwLriWuTtwUOLEzXe5zcsRX.7agn9xwbhxDsou');

-- Copiando estrutura para tabela vestacp.cms
CREATE TABLE IF NOT EXISTS `cms` (
  `id` int NOT NULL AUTO_INCREMENT,
  `tipo` enum('cosmic','brain') CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT 'brain',
  `nome` varchar(255) DEFAULT NULL,
  `nome_arquivo` varchar(255) DEFAULT NULL,
  `print1` varchar(255) DEFAULT NULL,
  `print2` varchar(255) DEFAULT NULL,
  `print3` varchar(255) DEFAULT NULL,
  `plano_minimo` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Copiando dados para a tabela vestacp.cms: ~2 rows (aproximadamente)
INSERT INTO `cms` (`id`, `tipo`, `nome`, `nome_arquivo`, `print1`, `print2`, `print3`, `plano_minimo`) VALUES
	(1, 'brain', 'BrainCMS', 'brain.tar', 'https://i.gyazo.com/918db2db4686e7a56e34dad7542dc95f.png', 'https://i.gyazo.com/344e09c1051afeb679d0d944a0ab7ac7.png', NULL, '1'),
	(2, 'cosmic', 'Cosmic CMS', 'cosmic.tar', NULL, NULL, NULL, '1');

-- Copiando estrutura para tabela vestacp.configuracoes
CREATE TABLE IF NOT EXISTS `configuracoes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `chave` varchar(50) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `valor` varchar(50) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=latin1 ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.configuracoes: ~13 rows (aproximadamente)
INSERT INTO `configuracoes` (`id`, `chave`, `valor`) VALUES
	(1, 'VestaServerIP', '54.39.228.181'),
	(2, 'VestaUsername', 'admin'),
	(3, 'VestaPassword', 'HKKdJ3f184'),
	(4, 'VestaServerSSHPort', '22'),
	(5, 'RootSSHUser', 'root'),
	(6, 'RootSSHPass', 'iJyeMJlP!Eah'),
	(7, 'EmuladorIP', '51.222.103.229'),
	(8, 'NomeHotel', 'GalaxyPanel'),
	(9, 'PathMysqlBinFolder', 'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin'),
	(10, 'AvatarImageURL', NULL),
	(11, 'TemaHK', 'dark'),
	(12, 'WebsiteKeywords', NULL),
	(13, 'Favicon', '');

-- Copiando estrutura para tabela vestacp.emblemas
CREATE TABLE IF NOT EXISTS `emblemas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `habbo_id` int DEFAULT NULL,
  `codigo` varchar(50) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `nome` varchar(50) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `descricao` varchar(50) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `data` int DEFAULT NULL,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=latin1 ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.emblemas: ~0 rows (aproximadamente)

-- Copiando estrutura para tabela vestacp.emulator_settings
CREATE TABLE IF NOT EXISTS `emulator_settings` (
  `value` varchar(255) DEFAULT NULL,
  `key` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Copiando dados para a tabela vestacp.emulator_settings: ~4 rows (aproximadamente)
INSERT INTO `emulator_settings` (`value`, `key`) VALUES
	(NULL, 'ws.nitro.port'),
	(NULL, 'imager.location.output.camera'),
	(NULL, 'imager.location.output.thumbnail'),
	(NULL, 'camera.url');

-- Copiando estrutura para tabela vestacp.logs
CREATE TABLE IF NOT EXISTS `logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `servidor` int NOT NULL DEFAULT '0',
  `ip` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `log` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `data` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=latin1 ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.logs: ~3 rows (aproximadamente)
INSERT INTO `logs` (`id`, `servidor`, `ip`, `log`, `data`) VALUES
	(8, 1, '143.208.109.38', 'Entrou no painel de controle.', 1665754473),
	(9, 1, '143.208.109.38', 'Configurou a CMS', 1665756685),
	(10, 5, '179.66.197.242', 'Entrou no painel de controle.', 1666496995),
	(11, 5, '179.66.197.242', 'Reinstalou a CMS.', 1666518268),
	(12, 5, '179.66.197.242', 'Reinstalou a CMS.', 1666518305),
	(13, 5, '179.66.197.242', 'Reinstalou a CMS.', 1666518823),
	(14, 5, '179.66.197.242', 'Reinstalou a CMS.', 1666519341),
	(15, 5, '179.66.197.242', 'Ligou o emulador.', 1666519735),
	(16, 5, '179.66.197.242', 'Ligou o emulador.', 1666520225),
	(17, 5, '179.66.197.242', 'Reinstalou a CMS.', 1666586092),
	(18, 5, '179.66.197.242', 'Reinstalou a CMS.', 1666586299),
	(19, 5, '179.66.197.242', 'Ligou o emulador.', 1666592140),
	(20, 5, '179.66.197.242', 'Ligou o emulador.', 1666592235);

-- Copiando estrutura para tabela vestacp.logs_admin
CREATE TABLE IF NOT EXISTS `logs_admin` (
  `id` int NOT NULL AUTO_INCREMENT,
  `servidor` int NOT NULL DEFAULT '0',
  `ip` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `log` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `data` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=latin1 ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.logs_admin: ~24 rows (aproximadamente)
INSERT INTO `logs_admin` (`id`, `servidor`, `ip`, `log`, `data`) VALUES
	(1, 1, '143.208.109.38', 'Entrou no painel de controle.', 1665572834),
	(2, 1, '186.248.143.148', 'Entrou no painel de controle.', 1665578680),
	(3, 1, '143.208.109.38', 'Entrou no painel de controle.', 1665579369),
	(4, 1, '186.251.67.179', 'Entrou no painel de controle.', 1665582791),
	(5, 1, '143.208.109.38', 'Entrou no painel de controle.', 1665609459),
	(6, 1, '143.208.109.38', 'Entrou no painel de controle.', 1665614917),
	(7, 1, '143.208.109.38', 'Apagou o hotel 2', 1665618131),
	(8, 1, '186.248.143.148', 'Entrou no painel de controle.', 1665620174),
	(9, 1, '143.208.109.38', 'Entrou no painel de controle.', 1665626445),
	(10, 1, '143.208.109.38', 'Entrou no painel de controle.', 1665666768),
	(11, 1, '186.248.143.148', 'Entrou no painel de controle.', 1665668119),
	(12, 1, '143.208.109.38', 'Entrou no painel de controle.', 1665716976),
	(13, 1, '143.208.109.38', 'Entrou no painel de controle.', 1665751398),
	(14, 1, '143.208.109.38', 'Apagou o hotel 4', 1665751798),
	(15, 1, '143.208.109.38', 'Apagou o hotel 3', 1665751804),
	(16, 1, '143.208.109.38', 'Apagou o hotel 5', 1665751916),
	(17, 1, '143.208.109.38', 'Apagou o hotel 7', 1665752357),
	(18, 1, '143.208.109.38', 'Apagou o hotel 1', 1665752361),
	(19, 1, '143.208.109.38', 'Entrou no painel de controle.', 1665752746),
	(20, 1, '186.248.143.148', 'Entrou no painel de controle.', 1665759809),
	(21, 1, '143.208.109.46', 'Entrou no painel de controle.', 1666128293),
	(22, 1, '143.208.109.46', 'Entrou no painel de controle.', 1666136788),
	(23, 2, '::1', 'Entrou no painel de controle.', 1666496471),
	(24, 2, '::1', 'Apagou o hotel 4', 1666496849);

-- Copiando estrutura para tabela vestacp.phb_hk_news
CREATE TABLE IF NOT EXISTS `phb_hk_news` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `image` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `author` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=latin1 ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.phb_hk_news: ~0 rows (aproximadamente)

-- Copiando estrutura para tabela vestacp.planos
CREATE TABLE IF NOT EXISTS `planos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `vesta_nome` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `espaco` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=latin1 ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.planos: ~1 rows (aproximadamente)
INSERT INTO `planos` (`id`, `nome`, `vesta_nome`, `espaco`) VALUES
	(1, 'HabboI', 'HabboI', NULL);

-- Copiando estrutura para tabela vestacp.planos_permissoes
CREATE TABLE IF NOT EXISTS `planos_permissoes` (
  `id` int DEFAULT NULL,
  `login` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `logs_conversas` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_console` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_login` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_comprasdequarto` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_pay` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_staffs` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_trocas` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_raros` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_painel` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_marketplace` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_escolhermobis` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_trocadenome` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `logs_eventos` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_catalogo_paginas` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_catalogo_items` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_catalogo_paginas_apagar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_hospedarimagem` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_catalogo_paginas_editar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_catalogo_item_editar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_catalogo_item_apagar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_enviaralertastaff` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_textos` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_textos_editar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_addmobis` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_emulador` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_arquivos` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_bancodedados` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_permissoes` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_permissoes_editar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_permissoespainel` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_permissoespainel_editar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_configuracoespainel` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_configuracoesemulador` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_emuladorplugins` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_backups` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_plugins` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_addplugins` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `gerenciamento_dominios` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `gerenciamento_dns` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `gerenciamento_dnsadd` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `gerenciamento_trocarsenha` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `gerenciamento_catalogo_hospedaricone` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '0',
  `emblema_hospedar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `emblema_hospedados` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `emblema_editar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `emblema_apagar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `mod_filtro` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `mod_filtro_adicionar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `mod_filtro_apagar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `mod_bans` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `mod_bans_apagar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `mod_ip` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `mod_contasip` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_buscar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_emblemas` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_emblemas_apagar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_quartos` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_editar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_informacoes` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_editar_rank` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_editar_creditos` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_online` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_staffs` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_inventario` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_items` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_grupos` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_ltds` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_fakes` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `usuarios_darcreditos` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `raros_adicionar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `raros_adicionados` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `raros_adicionados_apagar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `raros_editar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `raros_apagar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `relatorio_onlines` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `relatorio_eventos` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `vips_adicionar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `vips_usuarios` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `vips_usuarios_editar` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `vips_logs` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `vips_usuarios_remover` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `reinstalacao_cms` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `reinstalacao_db` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `reinstalacao_player` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `reinstalacao_emu` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `reinstalacao_hk` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `reinstalacao_catalogo` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `reinstalacao_configurarcms` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `gerenciamento_configuracoes_hk` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `gerenciamento_configuracoes_cms` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1',
  `gerenciamento_adicionardominio` enum('0','1') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=latin1 ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.planos_permissoes: ~1 rows (aproximadamente)
INSERT INTO `planos_permissoes` (`id`, `login`, `logs_conversas`, `logs_console`, `logs_login`, `logs_comprasdequarto`, `logs_pay`, `logs_staffs`, `logs_trocas`, `logs_raros`, `logs_painel`, `logs_marketplace`, `logs_escolhermobis`, `logs_trocadenome`, `logs_eventos`, `gerenciamento_catalogo_paginas`, `gerenciamento_catalogo_items`, `gerenciamento_catalogo_paginas_apagar`, `gerenciamento_hospedarimagem`, `gerenciamento_catalogo_paginas_editar`, `gerenciamento_catalogo_item_editar`, `gerenciamento_catalogo_item_apagar`, `gerenciamento_enviaralertastaff`, `gerenciamento_textos`, `gerenciamento_textos_editar`, `gerenciamento_addmobis`, `gerenciamento_emulador`, `gerenciamento_arquivos`, `gerenciamento_bancodedados`, `gerenciamento_permissoes`, `gerenciamento_permissoes_editar`, `gerenciamento_permissoespainel`, `gerenciamento_permissoespainel_editar`, `gerenciamento_configuracoespainel`, `gerenciamento_configuracoesemulador`, `gerenciamento_emuladorplugins`, `gerenciamento_backups`, `gerenciamento_plugins`, `gerenciamento_addplugins`, `gerenciamento_dominios`, `gerenciamento_dns`, `gerenciamento_dnsadd`, `gerenciamento_trocarsenha`, `gerenciamento_catalogo_hospedaricone`, `emblema_hospedar`, `emblema_hospedados`, `emblema_editar`, `emblema_apagar`, `mod_filtro`, `mod_filtro_adicionar`, `mod_filtro_apagar`, `mod_bans`, `mod_bans_apagar`, `mod_ip`, `mod_contasip`, `usuarios_buscar`, `usuarios_emblemas`, `usuarios_emblemas_apagar`, `usuarios_quartos`, `usuarios_editar`, `usuarios_informacoes`, `usuarios_editar_rank`, `usuarios_editar_creditos`, `usuarios_online`, `usuarios_staffs`, `usuarios_inventario`, `usuarios_items`, `usuarios_grupos`, `usuarios_ltds`, `usuarios_fakes`, `usuarios_darcreditos`, `raros_adicionar`, `raros_adicionados`, `raros_adicionados_apagar`, `raros_editar`, `raros_apagar`, `relatorio_onlines`, `relatorio_eventos`, `vips_adicionar`, `vips_usuarios`, `vips_usuarios_editar`, `vips_logs`, `vips_usuarios_remover`, `reinstalacao_cms`, `reinstalacao_db`, `reinstalacao_player`, `reinstalacao_emu`, `reinstalacao_hk`, `reinstalacao_catalogo`, `reinstalacao_configurarcms`, `gerenciamento_configuracoes_hk`, `gerenciamento_configuracoes_cms`, `gerenciamento_adicionardominio`) VALUES
	(1, '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1');

-- Copiando estrutura para tabela vestacp.rooms
CREATE TABLE IF NOT EXISTS `rooms` (
  `id` int NOT NULL AUTO_INCREMENT,
  `users` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.rooms: ~0 rows (aproximadamente)

-- Copiando estrutura para tabela vestacp.servidores
CREATE TABLE IF NOT EXISTS `servidores` (
  `id` int NOT NULL AUTO_INCREMENT,
  `cliente_email` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `usuario` varchar(50) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `senha` varchar(50) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `bloqueado` enum('sim','nao') CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT 'nao',
  `plano` varchar(50) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `hotel_nome` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `hotel_url` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `cms` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `porta_tcp` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `porta_mus` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `porta_nitro` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  `data_criacao` varchar(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci DEFAULT NULL,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE KEY `usuario` (`usuario`) USING BTREE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=latin1 ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.servidores: ~4 rows (aproximadamente)
INSERT INTO `servidores` (`id`, `cliente_email`, `usuario`, `senha`, `bloqueado`, `plano`, `hotel_nome`, `hotel_url`, `cms`, `porta_tcp`, `porta_mus`, `porta_nitro`, `data_criacao`) VALUES
	(1, 'sandbox@gmail.com', 'sandbox', 'sandbox', NULL, '1', 'Sandbox', 'sandbox.in', 'cosmic', '3500', '3501', '3502', '1665752381'),
	(2, 'teste@gmail.com', 'teste', 'teste', NULL, '1', 'Teste', 'testenovo.com', NULL, '3503', '3504', '3505', '1665752551'),
	(3, 'hotel@gmail.com', 'hotel', 'hotel', NULL, '1', 'Hotel', 'hotel.com', NULL, '3506', '3507', '3508', '1665752763'),
	(5, 'testeh@test.com', 'testeh', 'teste123456', 'nao', '1', 'TesteHotel', 'testehotel.crazzy.host', 'cosmic', '3509', '3510', '3511', '1666496857');

-- Copiando estrutura para tabela vestacp.users
CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `senha` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `online` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci ROW_FORMAT=DYNAMIC;

-- Copiando dados para a tabela vestacp.users: ~1 rows (aproximadamente)
INSERT INTO `users` (`id`, `username`, `senha`, `online`) VALUES
	(1, 'demo', '$2y$10$.WroEw5g6Ri3WfL7UMkvwe.2TWx/8Ihdsz6vZ0PdWuSENH2frf.X.', NULL);

-- Copiando estrutura para tabela vestacp.website_settings
CREATE TABLE IF NOT EXISTS `website_settings` (
  `value` varchar(255) DEFAULT NULL,
  `key` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Copiando dados para a tabela vestacp.website_settings: ~0 rows (aproximadamente)

-- Copiando estrutura para tabela vestacp.website_settings_currencys
CREATE TABLE IF NOT EXISTS `website_settings_currencys` (
  `amount` varchar(255) DEFAULT NULL,
  `type` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Copiando dados para a tabela vestacp.website_settings_currencys: ~0 rows (aproximadamente)

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
