<?php
set_time_limit(0);
if (isset($_POST['api']) && $_POST['api'] != "") {

    define('PHB_HK', 1);
    require_once $_SERVER['DOCUMENT_ROOT'] . '/system/config.php';

    /// Cria uma conexão com o banco de dados
    try {
        $dbp = new PDO('mysql:host=' . $database['host'] . ':' . $database['porta'] . ';dbname=' . $database['db'] . ';charset=utf8', $database['usuario'], $database['senha']);
    } catch (PDOException $e) {
        die("Erro de conexão com o servidor MySQL do GalaxyPanel."); /// Erro de conexão com o servidor Mysql Painel
        return;
    }

    /// Obtém configurações extras do banco de dados na variável config
    $getConfigs = $dbp->prepare("SELECT * FROM configuracoes");
    $getConfigs->execute();
    while ($dbConfig = $getConfigs->fetch()) {
        $config[$dbConfig['chave']] = $dbConfig['valor'];
    }

    if ($config['AdminApiKey'] == $_POST['api']) {

        if (!isset($_POST['email']))
            die("Email do cliente não informado.");

        if (!isset($_POST['usuario']))
            die("Usuário não informado.");

        if (!isset($_POST['senha']))
            die("Senha não informada.");

        if (!isset($_POST['senha']))
            die("Senha não informada.");

        if (!isset($_POST['url']))
            die("Link do hotel não informado.");

        if (!isset($_POST['plano']))
            die("Plano não informado.");

        $checkUser = $dbp->prepare("SELECT id FROM servidores WHERE usuario = :usuario");
        $checkUser->bindValue(":usuario", $_POST['usuario']);
        $checkUser->execute();

        if ($checkUser->rowCount() == 0) {

            require_once $_SERVER['DOCUMENT_ROOT'] . '/system/classes/PHBTools.php';
            require_once $_SERVER['DOCUMENT_ROOT'] . '/system/classes/PHBVestaCP.php';
            require_once $_SERVER['DOCUMENT_ROOT'] . '/system/classes/PHBCmsConfig.php';
            require_once $_SERVER['DOCUMENT_ROOT'] . '/system/classes/PHBDatabase.php';
            require_once $_SERVER['DOCUMENT_ROOT'] . '/system/classes/PHBEmulador.php';

            $_POST['url'] = PHBTools::limpardominio($_POST['url']);
            $_POST['usuario'] = str_replace(" ", "", str_replace("_", "", $_POST['usuario']));

            $checkUrl = $dbp->prepare("SELECT id FROM servidores WHERE hotel_url = :hotel_url");
            $checkUrl->bindValue(":hotel_url", $_POST['url']);
            $checkUrl->execute();

            if ($checkUrl->rowCount() == 0) {

                $pegaPlano = $dbp->prepare("SELECT vesta_nome FROM planos WHERE id = :id");
                $pegaPlano->bindValue(":id", $_POST['plano']);
                $pegaPlano->execute();
                $plano = $pegaPlano->fetch();

                if ($plano['vesta_nome'] == null || $plano['vesta_nome'] == "")
                    die("Plano inválido!");

                $nitroPort = PHBTools::getNextNitroPort();
                $insereHotel = $dbp->prepare("INSERT INTO `servidores` (`cliente_email`, `usuario`, `senha`, `plano`, `hotel_url`, `hotel_nome`, `porta_tcp`, `porta_mus`, `porta_nitro`, `data_criacao`) VALUES (:email, :usuario, :senha, :plano, :hurl, :nome, :tcp, :mus, :nitro, :dat);");
                $insereHotel->bindValue(":email", $_POST['email']);
                $insereHotel->bindValue(":usuario", $_POST['usuario']);
                $insereHotel->bindValue(":senha", $_POST['senha']);
                $insereHotel->bindValue(":plano", $_POST['plano']);
                $insereHotel->bindValue(":hurl", $_POST['url']);
                $insereHotel->bindValue(":nome", $_POST['nome']);
                $insereHotel->bindValue(":tcp", PHBTools::getNextTcpPort());
                $insereHotel->bindValue(":mus", PHBTools::getNextMusPort());
                $insereHotel->bindValue(":nitro", $nitroPort);
                $insereHotel->bindValue(":dat", time());
                $insereHotel->execute();
                $serverId = $dbp->lastInsertId();

                if (!PHBVestaCP::criarConta($_POST['usuario'], $_POST['senha'], $_POST['email'], $plano['vesta_nome'])) {
                    echo 'Erro ao criar conta de hospedagem!';
                    $deletaServer = $dbp->prepare("DELETE FROM servidores WHERE id = :id");
                    $deletaServer->bindValue(":id", $serverId);
                    $deletaServer->execute();
                    return;
                }

                if (PHBVestaCP::addDominio($serverId, $_POST['url']) == 0) {
                } else {
                    echo 'Erro ao adicionar domínio na hospedagem!';
                }

                if (!PHBVestaCP::criarDatabase($serverId, "h"))
                    echo 'Erro ao criar banco de dados!';

                if (!PHBTools::enviarArquivoSSH($serverId, $_SERVER['DOCUMENT_ROOT'] . '/system/cms/brain.tar', "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/cms.tar"))
                    echo 'Erro ao enviar CMS!';

                PHBDatabase::importarSql($serverId,  $_SERVER['DOCUMENT_ROOT'] . "/system/database.sql");

                PHBTools::descompactarTarSSH($serverId, "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/cms.tar", "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/");

                PHBTools::apagarArquivoSSH($serverId, "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/cms.tar");

                PHBCmsConfig::configuraBrainCmsDbSSH($serverId);

                /// Cria pasta da câmera
                @mkdir("C:\inetpub\wwwroot\CDN\camera\\" . $serverId);
                @mkdir("C:\inetpub\wwwroot\CDN\camera\\" . $serverId . "\\thumbnails");

                /// Instala HK
                PHBTools::criarPastaSSH($serverId, "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/adminpan/");
                PHBTools::enviarArquivoSSH($serverId, $_SERVER['DOCUMENT_ROOT'] . '/system/cms/hk.tar', "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/hk.tar");
                PHBTools::descompactarTarSSH($serverId, "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/hk.tar", "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/adminpan/");
                PHBTools::apagarArquivoSSH($serverId, "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/hk.tar");

                try {
                    $db = new PDO('mysql:host=' . $config['VestaServerIP'] . ';dbname=' . $_POST['usuario'] . '_h;charset=utf8', $_POST['usuario'] . '_h', $_POST['senha']);
                } catch (PDOException $e) {
                    echo "Erro ao obter uma conexão com o servidor MySQL do hotel";
                }

                $updatePort = $db->prepare("UPDATE `emulator_settings` SET `value`= :porta WHERE `key`='ws.nitro.port';");
                $updatePort->bindValue(":porta", $nitroPort);
                $updatePort->execute();

                $updateCameraFolder = $db->prepare("UPDATE `emulator_settings` SET `value` = :folder WHERE `emulator_settings`.`key` = 'imager.location.output.camera';");
                $updateCameraFolder->bindValue(":folder", "C:\inetpub\wwwroot\CDN\camera\\" . $serverId . "\\");
                $updateCameraFolder->execute();

                $updateCameraThumbFolder = $db->prepare("UPDATE `emulator_settings` SET `value` = :folder WHERE `emulator_settings`.`key` = 'imager.location.output.thumbnail';");
                $updateCameraThumbFolder->bindValue(":folder", "C:\inetpub\wwwroot\CDN\camera\\" . $serverId . "\\thumbnails\\");
                $updateCameraThumbFolder->execute();

                $updateCameraUrl = $db->prepare("UPDATE `emulator_settings` SET `value` = :folder WHERE `emulator_settings`.`key` = 'camera.url';");
                $updateCameraUrl->bindValue(":folder", "https://cdn.galaxyservers.host/camera/" . $serverId . "/");
                $updateCameraUrl->execute();

                $updateWhitelist = $db->prepare("UPDATE `emulator_settings` SET `value` = '*' WHERE `emulator_settings`.`key` = 'websockets.whitelist';");
                $updateWhitelist->execute();

                PHBEmulador::copiarEmulador($serverId);

                die("success");
            } else {
                die("Já existe um hotel com esse domínio!");
            }
        } else {
            die('Já existe um hotel com esse usuário!');
        }
    } else {
        die("Api Key inválida!");
        return;
    }
} else {
    die("Api Key não informada!");
    return;
}
