<?php

if (!defined("PHB_HK")) die("Arquivo bloqueado.");

class PHBDatabase
{
    public static function CheckDB()
    {

        //// Cria tabelas
        PHBDatabase::criarTabela("CREATE TABLE IF NOT EXISTS `planos_permissoes` (`id` INT(11) NULL DEFAULT NULL, `login` ENUM('0','1') NULL DEFAULT '1' COLLATE 'latin1_swedish_ci') COLLATE='latin1_swedish_ci' ENGINE=InnoDB;"); // Permissões

        /* Insere dados de permissões */

        /// Log's
        PHBDatabase::addPermissao("logs_conversas", 1);
        PHBDatabase::addPermissao("logs_console", 1);
        PHBDatabase::addPermissao("logs_login", 1);
        PHBDatabase::addPermissao("logs_comprasdequarto", 1);
        PHBDatabase::addPermissao("logs_pay", 1);
        PHBDatabase::addPermissao("logs_staffs", 1);
        PHBDatabase::addPermissao("logs_trocas", 1);
        PHBDatabase::addPermissao("logs_raros", 1);
        PHBDatabase::addPermissao("logs_painel", 1);
        PHBDatabase::addPermissao("logs_marketplace", 1);
        PHBDatabase::addPermissao("logs_escolhermobis", 1);
        PHBDatabase::addPermissao("logs_trocadenome", 1);
        PHBDatabase::addPermissao("logs_eventos", 1);

        /// Gerenciamento
        PHBDatabase::addPermissao("gerenciamento_catalogo_paginas", 1);
        PHBDatabase::addPermissao("gerenciamento_catalogo_items", 1);
        PHBDatabase::addPermissao("gerenciamento_catalogo_paginas_apagar", 1);
        PHBDatabase::addPermissao("gerenciamento_hospedarimagem", 1);
        PHBDatabase::addPermissao("gerenciamento_catalogo_paginas_editar", 1);
        PHBDatabase::addPermissao("gerenciamento_catalogo_item_editar", 1);
        PHBDatabase::addPermissao("gerenciamento_catalogo_item_apagar", 1);
        PHBDatabase::addPermissao("gerenciamento_enviaralertastaff", 1);
        PHBDatabase::addPermissao("gerenciamento_textos", 1);
        PHBDatabase::addPermissao("gerenciamento_textos_editar", 1);
        PHBDatabase::addPermissao("gerenciamento_addmobis", 1);
        PHBDatabase::addPermissao("gerenciamento_emulador", 1);
        PHBDatabase::addPermissao("gerenciamento_arquivos", 1);
        PHBDatabase::addPermissao("gerenciamento_bancodedados", 1);
        PHBDatabase::addPermissao("gerenciamento_permissoes", 1);
        PHBDatabase::addPermissao("gerenciamento_permissoes_editar", 1);
        PHBDatabase::addPermissao("gerenciamento_permissoespainel", 1);
        PHBDatabase::addPermissao("gerenciamento_permissoespainel_editar", 1);
        PHBDatabase::addPermissao("gerenciamento_configuracoespainel", 1);
        PHBDatabase::addPermissao("gerenciamento_configuracoesemulador", 1);
        PHBDatabase::addPermissao("gerenciamento_emuladorplugins", 0);
        PHBDatabase::addPermissao("gerenciamento_backups", 0);
        PHBDatabase::addPermissao("gerenciamento_plugins", 0);
        PHBDatabase::addPermissao("gerenciamento_addplugins", 0);
        PHBDatabase::addPermissao("gerenciamento_dominios", 1);
        PHBDatabase::addPermissao("gerenciamento_adicionardominio", 1);
        PHBDatabase::addPermissao("gerenciamento_dns", 1);
        PHBDatabase::addPermissao("gerenciamento_dnsadd", 1);
        PHBDatabase::addPermissao("gerenciamento_trocarsenha", 1);
        PHBDatabase::addPermissao("gerenciamento_catalogo_hospedaricone", 0);

        /// Emblema
        PHBDatabase::addPermissao("emblema_hospedar", 1);
        PHBDatabase::addPermissao("emblema_hospedados", 1);
        PHBDatabase::addPermissao("emblema_editar", 1);
        PHBDatabase::addPermissao("emblema_apagar", 1);

        /// Filtro
        PHBDatabase::addPermissao("mod_filtro", 1);
        PHBDatabase::addPermissao("mod_filtro_adicionar", 1);
        PHBDatabase::addPermissao("mod_filtro_apagar", 1);
        PHBDatabase::addPermissao("mod_bans", 1);
        PHBDatabase::addPermissao("mod_bans_apagar", 1);
        PHBDatabase::addPermissao("mod_ip", 1);
        PHBDatabase::addPermissao("mod_contasip", 1);

        /// Usuários
        PHBDatabase::addPermissao("usuarios_buscar", 1);
        PHBDatabase::addPermissao("usuarios_emblemas", 1);
        PHBDatabase::addPermissao("usuarios_emblemas_apagar", 1);
        PHBDatabase::addPermissao("usuarios_quartos", 1);
        PHBDatabase::addPermissao("usuarios_editar", 1);
        PHBDatabase::addPermissao("usuarios_informacoes", 1);
        PHBDatabase::addPermissao("usuarios_editar_rank", 1);
        PHBDatabase::addPermissao("usuarios_editar_creditos", 1);
        PHBDatabase::addPermissao("usuarios_online", 1);
        PHBDatabase::addPermissao("usuarios_staffs", 1);
        PHBDatabase::addPermissao("usuarios_inventario", 1);
        PHBDatabase::addPermissao("usuarios_items", 1);
        PHBDatabase::addPermissao("usuarios_grupos", 1);
        PHBDatabase::addPermissao("usuarios_ltds", 1);
        PHBDatabase::addPermissao("usuarios_fakes", 1);
        PHBDatabase::addPermissao("usuarios_darcreditos", 1);

        /// Raros
        PHBDatabase::addPermissao("raros_adicionar", 1);
        PHBDatabase::addPermissao("raros_adicionados", 1);
        PHBDatabase::addPermissao("raros_adicionados_apagar", 1);
        PHBDatabase::addPermissao("raros_editar", 1);
        PHBDatabase::addPermissao("raros_apagar", 1);

        /// Relatórios
        PHBDatabase::addPermissao("relatorio_onlines", 1);
        PHBDatabase::addPermissao("relatorio_eventos", 1);

        /// VIP's
        PHBDatabase::addPermissao("vips_adicionar", 1);
        PHBDatabase::addPermissao("vips_usuarios", 1);
        PHBDatabase::addPermissao("vips_usuarios_editar", 1);
        PHBDatabase::addPermissao("vips_logs", 1);
        PHBDatabase::addPermissao("vips_usuarios_remover", 1);

        /// Reinstalação
        PHBDatabase::addPermissao("reinstalacao_cms", 1);
        PHBDatabase::addPermissao("reinstalacao_db", 1);
        PHBDatabase::addPermissao("reinstalacao_player", 1);
        PHBDatabase::addPermissao("reinstalacao_emu", 1);
        PHBDatabase::addPermissao("reinstalacao_hk", 1);
        PHBDatabase::addPermissao("reinstalacao_catalogo", 1);
        PHBDatabase::addPermissao("reinstalacao_configurarcms", 1);

        PHBDatabase::addPermissao("gerenciamento_configuracoes_hk", 1);
        PHBDatabase::addPermissao("gerenciamento_configuracoes_cms", 1);

    }

    private static function addPermissao($nome, $padrao)
    {
     /*    global $dbp;
        $insere = $dbp->prepare("ALTER TABLE `planos_permissoes` ADD COLUMN " . $nome . " ENUM('0','1') NULL DEFAULT '" . $padrao . "'");;
        @$insere->execute(); */
    }

    private static function criarTabela($sql)
    {
        /* global $dbp;
        $insere = $dbp->prepare($sql);
        @$insere->execute(); */
    }

    public static function importarSql(int $servidor, string $caminho_sql)
    {
        global $dbp;
        global $config;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $servidor);
        $getServer->execute();
        $myServer = $getServer->fetch();

        /// Inicia conexão MYSQL com o banco de dados do Hotel.
        try {
            $db = new PDO('mysql:host=' . $config['VestaServerIP'] . ':3306;dbname=' . $myServer['usuario'] . '_h;charset=utf8', $myServer['usuario'] . '_h', $myServer['senha']);
        } catch (PDOException $e) {
            echo $e;
            return false;
        }

        if (!file_exists($caminho_sql)) {
            return false;
        } else {
            $command = 'cd "'.$config['PathMysqlBinFolder'].'" && mysql'
                . ' --host=' . $config['VestaServerIP']
                . ' --user=' . $myServer['usuario'] . '_h'
                . ' --password=' . $myServer['senha']
                . ' --database=' . $myServer['usuario'] . '_h'
                . ' --execute="SOURCE ' .  $caminho_sql;

             shell_exec($command);
             return true;
        }
    }
}
