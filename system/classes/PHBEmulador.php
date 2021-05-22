<?php

if (!defined("PHB_HK")) die("Arquivo bloqueado.");

class PHBEmulador
{

    public static function configurarEmulador($id_servidor){

        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();
        $pasta = $_SERVER['DOCUMENT_ROOT'] . "/system/emuladores/" . $server['usuario'] . "/";
        $fp = fopen($pasta . "config.ini", "w");
        fwrite($fp, PHBEmulador::gerarConfig($id_servidor));
        fclose($fp);
    }
    
    public static function apagarEmulador($id_servidor)
    {

        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();
        $pasta = $_SERVER['DOCUMENT_ROOT'] . "/system/emuladores/" . $server['usuario'] . "/";

        if (is_dir($pasta)) {
            $iterator = new RecursiveDirectoryIterator($pasta, FilesystemIterator::SKIP_DOTS);
            $rec_iterator = new RecursiveIteratorIterator($iterator, RecursiveIteratorIterator::CHILD_FIRST);
            foreach ($rec_iterator as $file) {
                $file->isFile() ? unlink($file->getPathname()) : @rmdir($file->getPathname());
            }
            @rmdir($pasta);
        }
    }

    public static function copiarEmulador($id_servidor)
    {

        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();
        $pasta = $_SERVER['DOCUMENT_ROOT'] . "/system/emuladores/" . $server['usuario'] . "/";
        $pasta_original = $_SERVER['DOCUMENT_ROOT'] . "/system/emulador_original/";

        @mkdir($pasta);
        @mkdir($pasta . "plugins");
        @mkdir($pasta . "ssl");

        if (
            copy($pasta_original . "Habbo.jar", $pasta . "Habbo.jar") &&
            copy($pasta_original . "allandesign.ini", $pasta . "allandesign.ini") &&
            copy($pasta_original . "Arcturus.exe", $pasta . "Arcturus.exe") &&
            copy($pasta_original . "ligar.bat", $pasta . "ligar.bat") &&
            copy($pasta_original . "run.bat", $pasta . "run.bat") &&
            copy($pasta_original . "/plugins/Apollyon-swf-exploit-fix.jar", $pasta . "/plugins/Apollyon-swf-exploit-fix.jar") &&
            copy($pasta_original . "/plugins/CopyRooms.jar", $pasta . "/plugins/CopyRooms.jar") &&
            copy($pasta_original . "/plugins/CustomWired-1.0-PREVIEW.jar", $pasta . "/plugins/CustomWired-1.0-PREVIEW.jar") &&
            copy($pasta_original . "/plugins/NitroWebsockets-3.0.jar", $pasta . "/plugins/NitroWebsockets-3.0.jar") &&
            copy($pasta_original . "/plugins/galaxyservers-1.jar", $pasta . "/plugins/galaxyservers-1.jar") &&
            copy($pasta_original . "/ssl/cert.pem", $pasta . "/ssl/cert.pem") && 
            copy($pasta_original . "/ssl/privkey.pem", $pasta . "/ssl/privkey.pem")
        ) {

            $fp = fopen($pasta . "config.ini", "w");
            fwrite($fp, PHBEmulador::gerarConfig($id_servidor));
            fclose($fp);

            $fp = fopen($pasta . "run.bat", "w");
            fwrite($fp, "title \"".$server['usuario']." - ".$server['hotel_url']." ".$server['hotel_nome']."\" && cd \"".$pasta."\" && java -Dfile.encoding=UTF-8 -jar Habbo.jar");
            fclose($fp);

            PHBEmulador::updateEmuNitroPort($id_servidor);
            
            return true;
        } else
            return false;
    }

    public static function gerarConfig($id_servidor)
    {
        global $dbp;
        global $config;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $emuconfig = "#Database Configuration." . "\n";
        $emuconfig .= "\n";
        $emuconfig .= "db.hostname=" . $config['VestaServerIP'] . "\n";
        $emuconfig .= "db.port=3306" . "\n";
        $emuconfig .= "db.database=" . $server['usuario'] . "_h" . "\n";
        $emuconfig .= "db.username=" . $server['usuario'] . "_h" . "\n";
        $emuconfig .= "db.password=" . $server['senha'] . "\n";
        $emuconfig .= "db.params=" . "\n";
        $emuconfig .= "db.pool.minsize=25" . "\n";
        $emuconfig .= "db.pool.maxsize=100" . "\n";
        $emuconfig .= "\n";
        $emuconfig .= "#Game Configuration." . "\n";
        $emuconfig .= "\n";
        $emuconfig .= "#Host IP. Most likely just 0.0.0.0 Use 127.0.0.1 if you want to play on LAN." . "\n";
        $emuconfig .= "game.host=" . $config['EmuladorIP'] ."\n";
        $emuconfig .= "game.port=" . $server['porta_tcp'] . "\n";
        $emuconfig .= "\n";
        $emuconfig .= "#RCON Configuration." . "\n";
        $emuconfig .= "\n";
        $emuconfig .= "#RCON Host IP. Leave this at 127.0.0.1 if you're running your website on the same server as the emulator." . "\n";
        $emuconfig .= "rcon.host=" . $config['EmuladorIP'] ."\n";
        $emuconfig .= "rcon.port=" . $server['porta_mus'] . "" . "\n";
        $emuconfig .= "rcon.allowed=" . $config['EmuladorIP'] ."\n";
        $emuconfig .= "\n";
        $emuconfig .= "enc.enabled=true" . "\n";
        $emuconfig .= "enc.e=3" . "\n";
        $emuconfig .= "enc.n=86851dd364d5c5cece3c883171cc6ddc5760779b992482bd1e20dd296888df91b33b936a7b93f06d29e8870f703a216257dec7c81de0058fea4cc5116f75e6efc4e9113513e45357dc3fd43d4efab5963ef178b78bd61e81a14c603b24c8bcce0a12230b320045498edc29282ff0603bc7b7dae8fc1b05b52b2f301a9dc783b7" . "\n";
        $emuconfig .= "enc.d=59ae13e243392e89ded305764bdd9e92e4eafa67bb6dac7e1415e8c645b0950bccd26246fd0d4af37145af5fa026c0ec3a94853013eaae5ff1888360f4f9449ee023762ec195dff3f30ca0b08b8c947e3859877b5d7dced5c8715c58b53740b84e11fbc71349a27c31745fcefeeea57cff291099205e230e0c7c27e8e1c0512b" . "\n";

        return $emuconfig;
    }

    public static function updateEmuNitroPort($id_servidor)
    {
        global $dbp;
        global $config;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $myServer = $getServer->fetch();

        /// Inicia conexão MYSQL com o banco de dados do Hotel.
        try {
            $db = new PDO('mysql:host=' . $config['VestaServerIP'] . ';dbname=' . $myServer['usuario'] . '_h;charset=utf8', $myServer['usuario'] . '_h', $myServer['senha']);
        } catch (PDOException $e) {
            die("Erro ao obter uma conexão com o servidor MySQL de seu hotel<br> " . $e);
        }

        $updatePort = $db->prepare("UPDATE `emulator_settings` SET `value`= :porta WHERE `key`='ws.nitro.port';");
        $updatePort->bindValue(":porta", $myServer['porta_nitro']);
        $updatePort->execute();
        
    }
}
