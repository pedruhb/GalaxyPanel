<?php

if (isset($_POST['api']) && $_POST['api'] != "") {
    define('PHB_HK', 1);
    require_once $_SERVER['DOCUMENT_ROOT'] . '/system/config.php';
    /// Cria uma conexão com o banco de dados
    try {
        $dbp = new PDO('mysql:host=' . $database['host'] . ':' . $database['porta'] . ';dbname=' . $database['db'] . ';charset=utf8', $database['usuario'], $database['senha']);
    } catch (PDOException $e) {
        die("Erro de conexão com o servidor MySQL do GalaxyPanel."); /// Erro de conexão com o servidor Mysql Painel
        return;
    }
    /// Obtém configurações extras do banco de dados na variável config
    $getConfigs = $dbp->prepare("SELECT * FROM configuracoes");
    $getConfigs->execute();
    while ($dbConfig = $getConfigs->fetch()) {
        $config[$dbConfig['chave']] = $dbConfig['valor'];
    }
    if ($config['AdminApiKey'] == $_POST['api']) {
        if (!isset($_POST['usuario']))
            die("Usuário não informado.");
        if (!isset($_POST['plano']))
            die("Plano não informado.");

        $pegaServidor = $dbp->prepare("SELECT * FROM servidores WHERE usuario = :usuario");
        $pegaServidor->bindValue(":usuario", $_POST['usuario']);
        $pegaServidor->execute();
        if ($pegaServidor->rowCount() != 1)
            die("O hotel informado não existe!");

        $servidor = $pegaServidor->fetch();

        require_once $_SERVER['DOCUMENT_ROOT'] . '/system/classes/PHBVestaCP.php';
        require_once $_SERVER['DOCUMENT_ROOT'] . '/system/classes/PHBEmulador.php';

        $pegaPlano = $dbp->prepare("SELECT id,vesta_nome FROM planos WHERE id = :id");
        $pegaPlano->bindValue(":id", $_POST['plano']);
        $pegaPlano->execute();
        $plano = $pegaPlano->fetch();

        if ($plano['vesta_nome'] == null || $plano['vesta_nome'] == "")
            die("Plano inválido!");

        $atualizaPlano = $dbp->prepare("UPDATE servidores SET plano = :plano WHERE usuario = :usuario");
        $atualizaPlano->bindValue(":usuario", $_POST['usuario']);
        $atualizaPlano->bindValue(":plano", $plano['id']);
        $atualizaPlano->execute();

        if (PHBVestaCP::mudarPacoteConta($servidor['id'], $plano['vesta_nome'])) {
            echo "success";
        } else
            echo "Erro ao mudar plano";
            
    } else {
        die("Api Key inválida!");
        return;
    }
} else {
    die("Api Key não informada!");
    return;
}
