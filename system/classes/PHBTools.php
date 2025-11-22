<?php

if (!defined("PHB_HK"))
    die("Arquivo bloqueado.");

class PHBTools
{

    public static function GetUsernameById($id)
    {
        global $db;
        $stmt = $db->prepare("SELECT username FROM users WHERE id = :id");
        $stmt->bindParam(':id', $id);
        $stmt->execute();
        if ($stmt->rowCount() == 1)
            return $stmt->fetch()['username'];
        else
            return '?';
    }

    public static function UsuariosOnlines()
    {
        global $db;

        try {
            $stmt = $db->prepare("SELECT id FROM users WHERE online = '1'");
            $stmt->execute();
            return $stmt->rowCount();
        } catch (PDOException $e) {
            return 0;
        }
    }

    public static function QuartosAtivos()
    {
        global $db;

        try {
            $stmt = $db->prepare("SELECT id FROM rooms WHERE users > 0");
            $stmt->execute();
            return $stmt->rowCount();
        } catch (PDOException $e) {
            return 0;
        }
    }

    public static function mover_arquivo_upado($arquivo, $path)
    {
        global $config;

        if ($config['MetodoTransferenciaArquivos'] == "ftp") {
            $conexao_ftp = ftp_connect($config['FTP_IP']);
            ftp_login($conexao_ftp, $config['FTP_USER'], $config['FTP_PASS']);
            ftp_pasv($conexao_ftp, true);
            return ftp_put($conexao_ftp, $path, $arquivo, FTP_BINARY);
        } else {
            return move_uploaded_file($arquivo, $path);
        }
    }

    public static function CopiarArquivo($arquivo, $path)
    {
        global $config;

        if ($config['MetodoTransferenciaArquivos'] == "ftp") {
            $conexao_ftp = ftp_connect($config['FTP_IP']);
            ftp_login($conexao_ftp, $config['FTP_USER'], $config['FTP_PASS']);
            ftp_pasv($conexao_ftp, true);
            return ftp_put($conexao_ftp, $path, $arquivo, FTP_BINARY);
        } else {
            return copy($arquivo, $path);
        }
    }

    public static function removerArquivo($path)
    {
        global $config;

        if ($config['MetodoTransferenciaArquivos'] == "ftp") {
            $conexao_ftp = ftp_connect($config['FTP_IP']);
            ftp_login($conexao_ftp, $config['FTP_USER'], $config['FTP_PASS']);
            return ftp_delete($conexao_ftp, $path);
        } else {
            return unlink($path);
        }
    }

    public static function check_pass($pass, $dbpass)
    {
        global $config;

        if ($config['PasswordHash'] == "md5") {

            if (sha1(md5(md5($pass))) == $dbpass)
                return true;
            else
                return false;
        } else {
            return password_verify($pass, $dbpass);
        }
    }

    public static function copy($source, $dest)
    {
        copy($source, $dest);
    }

    public static function downloadFileFromUrl($url, $filename)
    {
        copy($url, $filename);

        if (headers_sent()) {
            echo 'HTTP header already sent';
        } else {
            if (!is_file($filename)) {
                header($_SERVER['SERVER_PROTOCOL'] . ' 404 Not Found');
                echo 'File not found';
            } else if (!is_readable($filename)) {
                header($_SERVER['SERVER_PROTOCOL'] . ' 403 Forbidden');
                echo 'File not readable';
            } else {
                header($_SERVER['SERVER_PROTOCOL'] . ' 200 OK');
                header("Content-Type: application/zip");
                header("Content-Transfer-Encoding: Binary");
                header("Content-Length: " . filesize($filename));
                header("Content-Disposition: attachment; filename=\"" . basename($filename) . "\"");
                readfile($filename);
                unlink($filename);
                exit;
            }
        }
    }

    public static function downloadLocalFile($filename)
    {

        if (headers_sent()) {
            echo 'HTTP header already sent';
        } else {
            if (!is_file($filename)) {
                header($_SERVER['SERVER_PROTOCOL'] . ' 404 Not Found');
                echo 'File not found';
            } else if (!is_readable($filename)) {
                header($_SERVER['SERVER_PROTOCOL'] . ' 403 Forbidden');
                echo 'File not readable';
            } else {
                header($_SERVER['SERVER_PROTOCOL'] . ' 200 OK');
                header("Content-Type: application/zip");
                header("Content-Transfer-Encoding: Binary");
                header("Content-Length: " . filesize($filename));
                header("Content-Disposition: attachment; filename=\"" . basename($filename) . "\"");
                readfile($filename);
                unlink($filename);
                exit;
            }
        }
    }

    public static function removerPastaseArquivosLocal($target)
    {
        if (is_dir($target)) {
            $files = glob($target . '*', GLOB_MARK);
            foreach ($files as $file) {
                PHBTools::removerPastaseArquivosLocal($file);
            }
            rmdir($target);
        } elseif (is_file($target)) {
            unlink($target);
        }
    }

    public static function obtemIp()
    {
        if (isset($_SERVER["HTTP_CF_CONNECTING_IP"])) {
            $_SERVER['REMOTE_ADDR'] = $_SERVER["HTTP_CF_CONNECTING_IP"];
            return $_SERVER['REMOTE_ADDR'];
        } else {
            return $_SERVER['REMOTE_ADDR'];
        }
    }

    public static function limpardominio($dominio)
    {
        $dominio = str_replace(":", "", $dominio);
        $dominio = str_replace("https", "", $dominio);
        $dominio = str_replace("http", "", $dominio);
        $dominio = str_replace("/", "", $dominio);
        $dominio = str_replace("\\", "", $dominio);
        return $dominio;
    }

    public static function enviarArquivoSSH($id_servidor, $arquivo, $destino)
    {
        global $config;
        global $dbp;
        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $myServer = $getServer->fetch();
        $conexao = ssh2_connect($config['VestaServerIP'], $config['VestaServerSSHPort']);
        if (ssh2_auth_password($conexao, $myServer['usuario'], $myServer['senha'])) {
            if (ssh2_scp_send($conexao, $arquivo, $destino, 0644)) {
                ssh2_exec($conexao, 'exit');
                return true;
            }
        }
        return false;
    }

    public static function receberArquivosSSH($arquivo, $destino)
    {
        global $config;
        global $dbp;

        $conexao = ssh2_connect($config['VestaServerIP'], $config['VestaServerSSHPort']);
        if (ssh2_auth_password($conexao, $config['RootSSHUser'], $config['RootSSHPass'])) {
            if (ssh2_scp_recv($conexao, $arquivo, $destino)) {
                return true;
            }
        }
        return false;
    }

    public static function descompactarTarSSH($id_servidor, $path_arquivo, $path_output)
    {
        global $config;
        global $dbp;
        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $myServer = $getServer->fetch();
        $conexao = ssh2_connect($config['VestaServerIP'], $config['VestaServerSSHPort']);
        if (ssh2_auth_password($conexao, $myServer['usuario'], $myServer['senha'])) {
            $stream = ssh2_exec($conexao, 'cd ' . $path_output . ' && tar xf ' . $path_arquivo . '    2>tar.' . time() . '.log');
            // stream_set_blocking($stream, true);
            /////$stream_out = ssh2_fetch_stream($stream, SSH2_STREAM_STDIO);
            // echo stream_get_contents($stream_out);
        }
    }

    public static function recriarPublicHtmlSSH($id_servidor)
    {
        global $config;
        global $dbp;
        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $myServer = $getServer->fetch();
        $conexao = ssh2_connect($config['VestaServerIP'], $config['VestaServerSSHPort']);
        if (ssh2_auth_password($conexao, $myServer['usuario'], $myServer['senha'])) {
            ssh2_exec($conexao, 'cd /home/' . $myServer['usuario'] . '/web/' . $myServer['hotel_url'] . '/ && rm -r public_html ');
            ssh2_exec($conexao, 'cd /home/' . $myServer['usuario'] . '/web/' . $myServer['hotel_url'] . '/ && mkdir public_html ');
        }
    }

    public static function recriarAdminpanSSH($id_servidor)
    {
        global $config;
        global $dbp;
        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $myServer = $getServer->fetch();
        $conexao = ssh2_connect($config['VestaServerIP'], $config['VestaServerSSHPort']);
        if (ssh2_auth_password($conexao, $myServer['usuario'], $myServer['senha'])) {
            ssh2_exec($conexao, 'cd /home/' . $myServer['usuario'] . '/web/' . $myServer['hotel_url'] . '/public_html/ && rm -r adminpan ');
            ssh2_exec($conexao, 'cd /home/' . $myServer['usuario'] . '/web/' . $myServer['hotel_url'] . '/public_html/ && mkdir adminpan ');
        }
    }

    public static function criarPastaSSH($id_servidor, $path)
    {
        global $config;
        global $dbp;
        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $myServer = $getServer->fetch();
        $conexao = ssh2_connect($config['VestaServerIP'], $config['VestaServerSSHPort']);
        if (ssh2_auth_password($conexao, $myServer['usuario'], $myServer['senha'])) {
            ssh2_exec($conexao, 'mkdir ' . $path);
        }
    }

    public static function apagarArquivoSSH($id_servidor, $arquivo)
    {
        global $config;
        global $dbp;
        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $myServer = $getServer->fetch();
        $conexao = ssh2_connect($config['VestaServerIP'], $config['VestaServerSSHPort']);
        if (ssh2_auth_password($conexao, $myServer['usuario'], $myServer['senha'])) {
            ssh2_exec($conexao, 'rm ' . $arquivo);
        }
    }

    public static function getNextTcpPort()
    {
        global $dbp;
        $getPort = $dbp->prepare("SELECT porta_tcp FROM servidores ORDER BY id DESC LIMIT 1");
        $getPort->execute();
        if (($port = @$getPort->fetch()['porta_tcp']))
            return $port + 3;
        else
            return 3500;
    }

    public static function getNextMusPort()
    {
        global $dbp;
        $getPort = $dbp->prepare("SELECT porta_mus FROM servidores ORDER BY id DESC LIMIT 1");
        $getPort->execute();
        if (($port = @$getPort->fetch()['porta_mus']))
            return $port + 3;
        else
            return 3501;
    }

    public static function getNextNitroPort()
    {
        global $dbp;
        $getPort = $dbp->prepare("SELECT porta_nitro FROM servidores ORDER BY id DESC LIMIT 1");
        $getPort->execute();
        if (($port = @$getPort->fetch()['porta_nitro']))
            return $port + 3;
        else
            return 3502;
    }

    public static function qualCMS($id_servidor)
    {
        global $dbp;
        $cms = null;
        $getServer = $dbp->prepare("SELECT cms FROM servidores WHERE id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $myServer = $getServer->fetch();

        switch ($myServer['cms']) {
            case "cosmic":
                $cms = "cosmic";
                break;
            case "brain":
                $cms = "brain";
                break;
            default:
                $cms = PHBTools::atualizaQualCms($id_servidor);
                break;
        }

        return $cms;
    }

    public static function atualizaQualCms($id_servidor)
    {

        global $config;
        global $dbp;
        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $myServer = $getServer->fetch();

        $conexao = ssh2_connect($config['VestaServerIP'], $config['VestaServerSSHPort']);
        if (ssh2_auth_password($conexao, $myServer['usuario'], $myServer['senha'])) {
            $stream = ssh2_exec($conexao, "if [ -d /home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/system/ ]; then echo 'brain'; else echo 'cosmic'; fi");
            stream_set_blocking($stream, true);
            $stream_out = ssh2_fetch_stream($stream, SSH2_STREAM_STDIO);
            $cms = preg_replace("/\r|\n/", "", stream_get_contents($stream_out));
        }

        $updateCms = $dbp->prepare("UPDATE servidores SET cms = ? WHERE id = ?;");
        $updateCms->bindValue(1, $cms);
        $updateCms->bindValue(2, $id_servidor);
        $updateCms->execute();

        return $cms;

    }
}
