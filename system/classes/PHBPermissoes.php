<?php

if (!defined("PHB_HK")) die("Arquivo bloqueado.");

class PHBPermissoes
{
    public static function Check($permissao)
    {
        global $dbp;
        global $_SESSION;

        if (isset($_SESSION['id_admin']))
            return true;

        $stmt = $dbp->prepare("SELECT planos_permissoes." . $permissao . " FROM planos_permissoes, servidores WHERE planos_permissoes.id = servidores.plano AND servidores.id = :id");
        $stmt->bindValue(':id', $_SESSION['id_painel']);
        $stmt->execute();
        $result = $stmt->fetch()[$permissao];
        if ($result == '1')
            return true;
        else
            return false;
    }

    public static function Categoria($nome)
    {
        global $dbp;
        global $database;
        global $_SESSION;

        if (isset($_SESSION['id_admin']))
            return true;

        $stmt = $dbp->prepare("SELECT COLUMN_NAME FROM `information_schema`.`COLUMNS` WHERE TABLE_SCHEMA='" . $database['db'] . "' AND TABLE_NAME='planos_permissoes' AND COLUMN_NAME LIKE \"" . $nome . "%\" ORDER BY ORDINAL_POSITION ;");
        $stmt->execute();
        while ($result = $stmt->fetch()) {
            if (PHBPermissoes::Check($result['COLUMN_NAME']))
                return true;
        }
        return false;
    }
}
