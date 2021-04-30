<?php

define('PHB_HK', 1);
session_start();

if (isset($_SESSION['id_painel'])) {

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

    /// Cria uma conexão com o banco de dados
    try {
        $db = new PDO('mysql:host=' . $config['VestaServerIP'] . ':3306;dbname=' . $myServer['usuario'] . '_h;charset=utf8', $myServer['usuario'] . '_h', $myServer['senha']);
    } catch (PDOException $e) {
        die("{'error': 'MySQL server Fetch.'}");
    }

    $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
    $getServer->bindValue(":id", $_SESSION['id_painel']);
    $getServer->execute();
    $myServer = $getServer->fetch();

    /// Inicia conexão MYSQL com o banco de dados do Hotel.
    try {
        $db = new PDO('mysql:host=' . $myServer['ip_server'] . ':3306;dbname=' . $myServer['usuario'] . '_h;charset=utf8', $myServer['usuario'], $myServer['senha']);
    } catch (PDOException $e) {
        die("Erro ao obter uma conexão com o servidor MySQL de seu hotel<br> " . $e);
    }

    /// Obtém json dos dados
    $getJson = $db->prepare("SELECT JSON_OBJECT('phbplugin_peak', JSON_ARRAYAGG(JSON_OBJECT('timestamp', timestamp, 'onlines', onlines) ORDER BY timestamp DESC LIMIT 500)) AS json from graficos_phbplugin;");
    if ($getJson->execute()) {
        die($getJson->fetch()['json']);
    } else {
        die("{'error': 'MySQL hotel Fetch.'}");
    }
} else {
    die("{'error': 'login.'}");
}
