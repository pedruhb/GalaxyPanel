<?php

if (!function_exists("ssh2_connect"))
    die("Missing php ssh2 function.");
if (!function_exists("socket_create"))
    die("Missing php sockets function.");
if (!function_exists('str_contains')) {
    function str_contains($haystack, $needle)
    {
        return $needle !== '' && mb_strpos($haystack, $needle) !== false;
    }
}

$sess_name = session_name();
if (session_start()) {
    setcookie($sess_name, session_id(), 0, '/', '', true, true);
}

define('PHB_HK', 1);

require_once $_SERVER['DOCUMENT_ROOT'] . '/system/config.php';

/// Cria uma conexão com o banco de dados
try {
    $dbp = new PDO('mysql:host=' . $database['host'] . ':' . $database['porta'] . ';dbname=' . $database['db'] . ';charset=utf8', $database['usuario'], $database['senha']);
} catch (PDOException $e) {
    die("Erro ao obter uma conexão com o servidor MySQL<br> " . $e);
}

/// Obtém configurações extras do banco de dados na variável config
$getConfigs = $dbp->prepare("SELECT * FROM configuracoes");
$getConfigs->execute();
while ($dbConfig = $getConfigs->fetch()) {
    $config[$dbConfig['chave']] = $dbConfig['valor'];
}
$config['linguasAceitas'] = ['es', 'en', 'pt'];

/// Obtem dados do usuário na variável myServer
if (isset($_SESSION['id_painel'])) {

    $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
    $getServer->bindValue(":id", $_SESSION['id_painel']);
    $getServer->execute();
    $myServer = $getServer->fetch();

    $config['NomeHotel'] = $myServer['hotel_nome'];
    $config['LinkHotel'] = $myServer['hotel_url'];

    if ($_SESSION['senha_painel'] != $myServer['senha']) {
        $_SESSION = array();
        if (isset($_COOKIE[session_name()])) {
            setcookie(session_name(), '', time() - 1000, '/');
        }
        session_destroy();
        header("Location: /index");
    }

    /// Inicia conexão MYSQL com o banco de dados do Hotel.
    try {
        $db = new PDO('mysql:host=' . $config['VestaServerIP'] . ';dbname=' . $myServer['usuario'] . '_h;charset=utf8', $myServer['usuario'] . '_h', $myServer['senha']);
    } catch (PDOException $e) {
        echo "<script>alert('Erro ao obter uma conexão com o servidor MySQL de seu hotel, esse problema pode ser com o servidor ou com seu hotel, por favor, tente novamente mais tarde ou solicite a reinstalação do seu banco de dados.');</script>";
        $db = array();
    }
}

/// Carrega arquivo de linguagem
$lingua = array();
require_once $_SERVER['DOCUMENT_ROOT'] . '/system/linguas/pt.php';
$lang = substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
if (in_array($lang, $config['linguasAceitas'])) {
    require_once $_SERVER['DOCUMENT_ROOT'] . '/system/linguas/' . $lang . '.php';
}

/// Carrega todas as classes
foreach (glob($_SERVER['DOCUMENT_ROOT'] . "/system/classes/*.php") as $arquivo) {
    require_once $_SERVER['DOCUMENT_ROOT'] . "/system/classes/" . basename($arquivo);
}

/// Database
PHBDatabase::CheckDB();

function customErrorHandler($severity, $message, $file, $line)
{
    // Se o erro for um Warning (2), Deprecated (8192) ou Notice (8),
    // apenas o registre, mas não o lance como uma exceção fatal.
    if (!(error_reporting() & $severity)) {
        // Este erro não foi incluído no error_reporting
        return;
    }

    // Se o erro for um Warning (2) ou Deprecated (8192), apenas registre,
    // mas retorne 'true' para indicar que o erro foi tratado e o PHP
    // não deve executar o handler interno (que pode ser fatal).
    if ($severity === E_WARNING || $severity === E_DEPRECATED) {
        // Você pode registrar o erro aqui, por exemplo:
        error_log("AVISO (Tratado): $message em $file na linha $line");
        return true; // Retornar true evita que o PHP tente tratá-lo como fatal
    }

    // Para todos os outros erros (Parse, Fatal, etc.), deixe o PHP cuidar.
    return true;
}

// Define a função customizada para capturar os erros
set_error_handler("customErrorHandler");