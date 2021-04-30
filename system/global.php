<?php

if(!function_exists("ssh2_connect")) die("Missing php ssh2 function.");
if(!function_exists("socket_create")) die("Missing php sockets function.");

session_start();

define('PHB_HK', 1);

require_once $_SERVER['DOCUMENT_ROOT'].'/system/config.php';

/// Cria uma conexão com o banco de dados
try {
	$dbp = new PDO('mysql:host='.$database['host'].':'.$database['porta'].';dbname='.$database['db'].';charset=utf8', $database['usuario'], $database['senha']);
} catch (PDOException $e){
    die("Erro ao obter uma conexão com o servidor MySQL<br> ".$e);
}

/// Obtém configurações extras do banco de dados na variável config
$getConfigs = $dbp->prepare("SELECT * FROM configuracoes");
$getConfigs->execute();
while($dbConfig = $getConfigs->fetch()){
    $config[$dbConfig['chave']] = $dbConfig['valor'];
}

/// Obtem dados do usuário na variável myServer
if(isset($_SESSION['id_painel'])){

    $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
    $getServer->bindValue(":id", $_SESSION['id_painel']);
    $getServer->execute();
    $myServer = $getServer->fetch();

    $config['NomeHotel'] = $myServer['hotel_nome'];
    $config['LinkHotel'] = $myServer['hotel_url'];

    /// Inicia conexão MYSQL com o banco de dados do Hotel.
    try {
        $db = new PDO('mysql:host='.$config['VestaServerIP'].':3306;dbname='.$myServer['usuario'].'_h;charset=utf8', $myServer['usuario'].'_h', $myServer['senha']);
    } catch (PDOException $e){
        die("Erro ao obter uma conexão com o servidor MySQL de seu hotel<br> ".$e);
    }
    
}

/// Carrega arquivo de linguagem
$lang = substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
$acceptLang = ['pt', 'es'];
$lang = in_array($lang, $acceptLang) ? $lang : 'pt';
require_once $_SERVER['DOCUMENT_ROOT'].'/system/linguas/'.$lang.'.php';

/// Carrega todas as classes
foreach (glob($_SERVER['DOCUMENT_ROOT']."/system/classes/*.php") as $arquivo) {
    require_once $_SERVER['DOCUMENT_ROOT']."/system/classes/".basename($arquivo);
}

/// Database
PHBDatabase::CheckDB();