<?php

if (!defined("PHB_HK")) die("Arquivo bloqueado.");

class PHBVestaCP
{


    public static function obtemInformacoesUsuario(int $id_servidor)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-list-user',
            'arg1' => $server['usuario'],
            'arg2' => "json"
        );

        return PHBVestaCP::sendCurl($postvars);
    }

    public static function criarDominioDns(int $id_servidor, string $dominio)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-add-dns-domain',
            'returncode' => 'yes',
            'arg1' => $server['usuario'],
            'arg2' => $dominio,
            'arg3' => $config['VestaServerIP']
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function apagarDominioDns(int $id_servidor, string $dominio)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-delete-dns-domain',
            'returncode' => 'yes',
            'arg1' => $server['usuario'],
            'arg2' => $dominio
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function addRegistroDns(int $id_servidor, string $dominio, string $registro, string $valor, string $tipo, string $prioridade)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-add-dns-record',
            'returncode' => 'yes',
            'arg1' => $server['usuario'],
            'arg2' => $dominio,
            'arg3' => $registro,
            'arg4' => $tipo,
            'arg5' => $valor,
            'arg6' => $prioridade
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        return $answer;
    }

    public static function recriarDnsDominio(int $id_servidor, string $dominio)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-rebuild-dns-domain',
            'returncode' => 'yes',
            'arg1' => $server['usuario'],
            'arg2' => $dominio
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function removerDnsDominio(int $id_servidor, string $dominio, int $dns_id)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-delete-dns-record',
            'returncode' => 'yes',
            'arg1' => $server['usuario'],
            'arg2' => $dominio,
            'arg3' => $dns_id,
        );

        $answer = PHBVestaCP::sendCurl($postvars);

        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function removerConta(int $id_servidor)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-delete-user',
            'arg1' => $server['usuario'],
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function restaurarBackup(int $id_servidor, string $backup)
    {

        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-restore-user',
            'arg1' => $server['usuario'],
            'arg2' => $backup
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function apagarDiretorio(int $id_servidor, string $diretorio)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-delete-fs-directory',
            'arg1' => $server['usuario'],
            'arg2' => $diretorio
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function mudarPacoteConta(int $id_servidor, string $novo_pacote)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-change-user-package',
            'arg1' => $server['usuario'],
            'arg2' => $novo_pacote
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function obtemBackups(int $id_servidor)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-list-user-backups',
            'arg1' => $server['usuario'],
            'arg2' => "json",
        );

        $answer = PHBVestaCP::sendCurl($postvars);

        return $answer;
    }

    public static function obtemDominios(int $id_servidor)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-list-web-domains',
            'arg1' => $server['usuario'],
            'arg2' => "json",
        );

        $answer = PHBVestaCP::sendCurl($postvars);

        return $answer;
    }

    public static function obtemDominioDns(int $id_servidor, string $dominio)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'cmd' => 'v-list-dns-records',
            'arg1' => $server['usuario'],
            'arg2' => $dominio,
            'arg3' => "json",
        );

        $answer = PHBVestaCP::sendCurl($postvars);

        return $answer;
    }

    public static function mudarSenhaConta(int $id_servidor)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-change-user-password',
            'arg1' => $server['usuario'],
            'arg2' => $server['senha']
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function mudarSenhaDatabase(int $id_servidor, string $nome_db)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-change-database-password',
            'arg1' => $server['usuario'],
            'arg2' => $server['usuario'] . "_" . $nome_db,
            'arg3' => $server['senha']
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function apagarDatabase(int $id_servidor, string $nome_db)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-delete-database',
            'arg1' => $server['usuario'],
            'arg2' => $server['usuario'] . "_" . $nome_db
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function reativarConta(int $id_servidor)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-unsuspend-user',
            'arg1' => $server['usuario']
        );
        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            PHBVestaCP::mudarSenhaDatabase($id_servidor, "h");
            return true;
        } else {
            return false;
        }
    }

    public static function suspenderConta(int $id_servidor)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-suspend-user',
            'arg1' => $server['usuario']
        );

        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function listUsers()
    {
        global $config;
        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-list-users',
            'arg1' => 'json'
        );
        echo PHBVestaCP::sendCurl($postvars);
    }

    public static function addDominio(int $id_servidor, string $dominio)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();
        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-add-domain',
            'arg1' => $server['usuario'],
            'arg2' => PHBTools::limparDominio($dominio)
        );
        return PHBVestaCP::sendCurl($postvars);
    }

    public static function removerDominio(int $id_servidor, string $dominio)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();
        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-delete-domain',
            'arg1' => $server['usuario'],
            'arg2' => PHBTools::limparDominio($dominio)
        );
        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function criarDatabase(int $id_servidor, string $nome_db)
    {
        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-add-database',
            'arg1' => $server['usuario'],
            'arg2' => $nome_db,
            'arg3' => $nome_db,
            'arg4' => $server['senha']
        );
        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function criarConta(string $username, string $password, string $email, string $package)
    {
        global $config;
        $postvars = array(
            'user' => $config["VestaUsername"],
            'password' => $config["VestaPassword"],
            'returncode' => 'yes',
            'cmd' => 'v-add-user',
            'arg1' => $username,
            'arg2' => $password,
            'arg3' => $email,
            'arg4' => $package,
            'arg5' => $username,
            'arg6' => "GalaxyPanel"
        );
        $answer = PHBVestaCP::sendCurl($postvars);
        if ($answer == 0) {
            return true;
        } else {
            return false;
        }
    }

    public static function checkLogin(string $usuario, string $senha)
    {
        global $config;

        $postvars = array(
            'user' => $config['VestaUsername'],
            'password' => $config['VestaPassword'],
            'cmd' => "v-check-user-password",
            'arg1' => $usuario,
            'arg2' => $senha
        );
        $answer = PHBVestaCP::sendCurl($postvars);
        
        if ($answer == 0 || $answer == "OK" || $answer == "true") {
            return true;
        } else {
            return false;
        }
    }

    private static function sendCurl(array $postvars)
    {
        global $config;
        $postdata = http_build_query($postvars);
        $curl = curl_init();
        curl_setopt($curl, CURLOPT_URL, 'https://' . $config['VestaServerIP'] . ':8083/api/');
        curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($curl, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($curl, CURLOPT_POST, true);
        curl_setopt($curl, CURLOPT_POSTFIELDS, $postdata);
        return curl_exec($curl);
    }
}
