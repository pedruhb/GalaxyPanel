<?php

if (isset($_GET['api']) && $_GET['api'] != "") {

    define('PHB_HK', 1);
    require_once $_SERVER['DOCUMENT_ROOT'] . '/system/config.php';

    /// Cria uma conexão com o banco de dados
    try {
        $dbp = new PDO('mysql:host=' . $database['host'] . ':' . $database['porta'] . ';dbname=' . $database['db'] . ';charset=utf8', $database['usuario'], $database['senha']);
    } catch (PDOException $e) {
        die(1); /// Erro de conexão com o servidor Mysql Painel
        return;
    }

    $pegaHotel = $dbp->prepare("SELECT * FROM servidores WHERE MD5(CONCAT(id,usuario,senha)) = :apikey AND servidores.bloqueado = 'nao'");
    $pegaHotel->bindValue(":apikey", $_GET['api']);
    $pegaHotel->execute();

    if ($pegaHotel->rowCount() != 1) {
        die(2); // Nenhum hotel informado com essa API Key
        return;
    }

    $hotel = $pegaHotel->fetch();

    $pegaEmblemas = $dbp->prepare("SELECT JSON_ARRAYAGG(JSON_OBJECT('codigo', codigo, 'nome', nome, 'descricao', descricao) ORDER BY id DESC LIMIT 500) AS json from emblemas WHERE habbo_id = :hotelid;");
    $pegaEmblemas->bindValue(":hotelid", $hotel['id']);
    if (!$pegaEmblemas->execute()) {
        die(3); // Erro ao obter emblemas
        return;
    }

    die($pegaEmblemas->fetch()['json']);
    
} else {
    die("Api Key não informada!");
    return;
}
