<?php

session_start();

if (!isset($_SESSION['id_painel'])) header("location: https://painel.galaxyservers.com.br/gerenciamento-backups");
	
if(!isset($_GET['file'])) header("location: https://painel.galaxyservers.com.br/gerenciamento-backups");

if(!file_exists($_GET['file'])) header("location: https://painel.galaxyservers.com.br/gerenciamento-backups");

$extensao = explode(".", $_GET['file'])[2];

if($extensao != "tar" && $extensao != "tar.gz" && $extensao != "zip") header("location: https://painel.galaxyservers.com.br/gerenciamento-backups");

header($_SERVER['SERVER_PROTOCOL'] . ' 200 OK');
header("Content-Type: application/zip");
header("Content-Transfer-Encoding: Binary");
header("Content-Length: " . filesize($_GET['file']));
header("Content-Disposition: attachment; filename=\"" . basename($_GET['file']) . "\"");
readfile($_GET['file']);
unlink($_GET['file']);