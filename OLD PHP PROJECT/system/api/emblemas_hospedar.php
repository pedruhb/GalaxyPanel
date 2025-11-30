
<?php
session_start();
define('PHB_HK', 1);
if (isset($_POST['api']) && $_POST['api'] != "") {

    if (!isset($_FILES['arquivo'])) {
        die(1); /// Arquivo do emblema não enviado
        return;
    }

    if (!isset($_POST['codigo'])) {
        die(2); /// Código não enviado
        return;
    }

    if (!isset($_POST['nome'])) {
        die(3); /// Nome não enviado
        return;
    }

    if (!isset($_POST['descricao'])) {
        die(4); /// Descrição não enviada
        return;
    }

    require_once $_SERVER['DOCUMENT_ROOT'] . '/system/config.php';

    /// Cria uma conexão com o banco de dados
    try {
        $dbp = new PDO('mysql:host=' . $database['host'] . ':' . $database['porta'] . ';dbname=' . $database['db'] . ';charset=utf8', $database['usuario'], $database['senha']);
    } catch (PDOException $e) {
        die(5); /// Erro de conexão com o servidor Mysql Painel
        return;
    }

    /// Obtém configurações extras do banco de dados na variável config
    $getConfigs = $dbp->prepare("SELECT * FROM configuracoes");
    $getConfigs->execute();
    while ($dbConfig = $getConfigs->fetch()) {
        $config[$dbConfig['chave']] = $dbConfig['valor'];
    }

    $pegaHotel = $dbp->prepare("SELECT * FROM servidores WHERE MD5(CONCAT(id,usuario,senha)) = :apikey AND bloqueado = 'nao';");
    $pegaHotel->bindValue(":apikey", $_POST['api']);
    $pegaHotel->execute();

    if ($pegaHotel->rowCount() != 1) {
        die("Não há nenhum hotel com essa Api Key.");
        return;
    }

    $hotel = $pegaHotel->fetch();
    $_SESSION['id_painel'] = $hotel['id'];

    require_once $_SERVER['DOCUMENT_ROOT'] . '/system/classes/PHBTools.php';
    require_once $_SERVER['DOCUMENT_ROOT'] . '/system/classes/PHBLogger.php';

    /// Hospeda Emblema
    $codigo = strtoupper($hotel['usuario'] . "_" . $_POST['codigo']);
    $nome = $_POST['nome'];
    $descricao = $_POST['descricao'];
    $arquivo = $_FILES['arquivo'];
    $extensao_arquivo = strrchr($arquivo['name'], '.');
    if ($extensao_arquivo != ".gif") {
        $_SESSION = array();
        die("Você só deve hospedar um emblema com a extensão .gif");
    } else {
        $VerificaHospedados = $dbp->prepare("SELECT id FROM emblemas WHERE codigo = :codigo");
        $VerificaHospedados->bindParam(':codigo', $codigo);
        $VerificaHospedados->execute();
        if ($VerificaHospedados->rowCount() >= 1) {
            $_SESSION = array();
            die("Já existe um emblema com o mesmo código hospedado!");
        } else {
            if (PHBTools::mover_arquivo_upado($arquivo['tmp_name'], $config['CaminhoUploadEmblema'] . $codigo . '.gif')) {
                $addTexts = $dbp->prepare('INSERT INTO `emblemas` (`habbo_id`, `codigo`, `nome`, `descricao`, `data`) VALUES (:usuario, :cod, :nome, :descr, \'' . time() . '\')');
                $addTexts->bindParam(':cod', $codigo);
                $addTexts->bindParam(':nome', $nome);
                $addTexts->bindParam(':descr', $descricao);
                $addTexts->bindParam(':usuario', $_SESSION['id_painel']);
                $addTexts->execute();

                PHBLogger::AddLog("Hospedou o emblema \"" . $codigo . "\"através da API.");
                $_SESSION = array();
                die("Emblema hospedado com sucesso! codigo: " . $codigo);
            } else {
                $_SESSION = array();
                die("Não foi possível hospedar o emblema, erro interno.");
            }
        }
    }
} else {
    die("Api Key não informada!");
    return;
}
