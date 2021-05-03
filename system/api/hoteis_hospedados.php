<?php

define('PHB_HK', 1);
session_start();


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

$hoteisArray = array();

$getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.bloqueado = 'nao';");
$getServer->bindValue(":id", $_SESSION['id_painel']);
$getServer->execute();
while ($server = $getServer->fetch()) {
    $hoteisArray[$server['usuario']]['nome'] = $server['hotel_nome'];
    $hoteisArray[$server['usuario']]['url'] = $server['hotel_url'];
    $hoteisArray[$server['usuario']]['data_criacao'] = $server['data_criacao'];
    try {
        $db = new PDO('mysql:host=' . $config['VestaServerIP'] . ';dbname=' . $server['usuario'] . '_h;charset=utf8', $server['usuario'] . '_h', $server['senha']);
        $getOnlines = $db->prepare("SELECT id FROM users WHERE online = '1';");
        $getOnlines->execute();
        $hoteisArray[$server['usuario']]['onlines'] = $getOnlines->rowCount();
    } catch (PDOException $e) {
    }
}

usort($hoteisArray, function ($a, $b) {
    return $a['onlines'] <=> $b['onlines'];
});

die(json_encode($hoteisArray));
