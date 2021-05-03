<?php

function galaxypanel_ConfigOptions()
{

    $configarray = array(
        "ID do Plano" => array("Type" => "dropdown", "Default" => "1", "Options" => [
            '1' => '1',
            '2' => '2',
            '3' => '3',
            '4' => '4',
            '5' => '5',
            '6' => '6'
        ]),
    );
    return $configarray;
}

function galaxypanel_CreateAccount($params)
{

    if ($params["server"] == 1) {
        $postvars = array(
            'api' => $params["serveraccesshash"],
            'usuario' => 'v-add-user',
            'senha' => $params["username"],
            'plano' => $params["password"],
            'url' => $params["domain"],
            'nome' => $params["customfields"]["Nome do Hotel"],
            'email' => $params["clientsdetails"]["email"],
        );
        $postdata = http_build_query($postvars);
        $curl = curl_init();
        curl_setopt($curl, CURLOPT_URL, 'https://' . $params["serverhostname"] . '/system/api/whmcs_criarhotel.php');
        curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($curl, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($curl, CURLOPT_POST, true);
        curl_setopt($curl, CURLOPT_POSTFIELDS, $postdata);
        $answer = curl_exec($curl);
        logModuleCall('galaxypanel', 'CreateAccount_UserAccount', 'https://' . $params["serverhostname"] . '/system/api/whmcs_criarhotel.php' . $postdata, $answer);
    }
    if ($answer == 'OK') {
        $result = "success";
    } else {
        $result = $answer;
    }
    return $result;
}

function galaxypanel_TerminateAccount($params)
{

    // Execute only if there is assigned server
    if ($params["server"] == 1) {

        // Prepare variables
        $postvars = array(
            'user' => $params["serverusername"],
            'password' => $params["serverpassword"],
            'hash' => $params["serveraccesshash"],
            'cmd' => 'v-delete-user',
            'arg1' => $params["username"]
        );
        $postdata = http_build_query($postvars);

        // Delete user account
        $curl = curl_init();
        curl_setopt($curl, CURLOPT_URL, 'https://' . $params["serverhostname"] . ':8083/api/');
        curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($curl, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($curl, CURLOPT_POST, true);
        curl_setopt($curl, CURLOPT_POSTFIELDS, $postdata);
        $answer = curl_exec($curl);
    }

    logModuleCall('galaxypanel', 'TerminateAccount', 'https://' . $params["serverhostname"] . ':8083/api/' . $postdata, $answer);

    if ($answer == 'OK') {
        $result = "success";
    } else {
        $result = $answer;
    }

    return $result;
}

function galaxypanel_SuspendAccount($params)
{

    // Execute only if there is assigned server
    if ($params["server"] == 1) {

        // Prepare variables
        $postvars = array(
            'user' => $params["serverusername"],
            'password' => $params["serverpassword"],
            'hash' => $params["serveraccesshash"],
            'cmd' => 'v-suspend-user',
            'arg1' => $params["username"]
        );
        $postdata = http_build_query($postvars);

        // Susupend user account
        $curl = curl_init();
        curl_setopt($curl, CURLOPT_URL, 'https://' . $params["serverhostname"] . ':8083/api/');
        curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($curl, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($curl, CURLOPT_POST, true);
        curl_setopt($curl, CURLOPT_POSTFIELDS, $postdata);
        $answer = curl_exec($curl);
    }

    logModuleCall('galaxypanel', 'SuspendAccount', 'https://' . $params["serverhostname"] . ':8083/api/' . $postdata, $answer);

    if ($answer == 'OK') {
        $result = "success";
    } else {
        $result = $answer;
    }

    return $result;
}

function galaxypanel_UnsuspendAccount($params)
{

    // Execute only if there is assigned server
    if ($params["server"] == 1) {

        // Prepare variables
        $postvars = array(
            'user' => $params["serverusername"],
            'password' => $params["serverpassword"],
            'hash' => $params["serveraccesshash"],
            'cmd' => 'v-unsuspend-user',
            'arg1' => $params["username"]
        );
        $postdata = http_build_query($postvars);

        // Unsusupend user account
        $curl = curl_init();
        curl_setopt($curl, CURLOPT_URL, 'https://' . $params["serverhostname"] . ':8083/api/');
        curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($curl, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($curl, CURLOPT_POST, true);
        curl_setopt($curl, CURLOPT_POSTFIELDS, $postdata);
        $answer = curl_exec($curl);
    }

    logModuleCall('galaxypanel', 'UnsuspendAccount', 'https://' . $params["serverhostname"] . ':8083/api/' . $postdata, $answer);

    if ($answer == 'OK') {
        $result = "success";
    } else {
        $result = $answer;
    }

    return $result;
}

function galaxypanel_ChangePassword($params)
{

    // Execute only if there is assigned server
    if ($params["server"] == 1) {

        // Prepare variables
        $postvars = array(
            'user' => $params["serverusername"],
            'password' => $params["serverpassword"],
            'hash' => $params["serveraccesshash"],
            'cmd' => 'v-change-user-password',
            'arg1' => $params["username"],
            'arg2' => $params["password"]
        );
        $postdata = http_build_query($postvars);

        // Change user package
        $curl = curl_init();
        curl_setopt($curl, CURLOPT_URL, 'https://' . $params["serverhostname"] . ':8083/api/');
        curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($curl, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($curl, CURLOPT_POST, true);
        curl_setopt($curl, CURLOPT_POSTFIELDS, $postdata);
        $answer = curl_exec($curl);
    }

    logModuleCall('galaxypanel', 'ChangePassword', 'https://' . $params["serverhostname"] . ':8083/api/' . $postdata, $answer);

    if ($answer == 'OK') {
        $result = "success";
    } else {
        $result = $answer;
    }

    return $result;
}

function galaxypanel_ChangePackage($params)
{

    // Execute only if there is assigned server
    if ($params["server"] == 1) {

        // Prepare variables
        $postvars = array(
            'user' => $params["serverusername"],
            'password' => $params["serverpassword"],
            'hash' => $params["serveraccesshash"],
            'cmd' => 'v-change-user-package',
            'arg1' => $params["username"],
            'arg2' => $params["configoption1"]
        );
        $postdata = http_build_query($postvars);

        // Change user package
        $curl = curl_init();
        curl_setopt($curl, CURLOPT_URL, 'https://' . $params["serverhostname"] . ':8083/api/');
        curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($curl, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($curl, CURLOPT_POST, true);
        curl_setopt($curl, CURLOPT_POSTFIELDS, $postdata);
        $answer = curl_exec($curl);
    }

    logModuleCall('galaxypanel', 'ChangePackage', 'https://' . $params["serverhostname"] . ':8083/api/' . $postdata, $answer);

    if ($answer == 'OK') {
        $result = "success";
    } else {
        $result = $answer;
    }

    return $result;
}

function galaxypanel_ClientArea($params)
{

    $code = '<form action="https://' . $params["serverhostname"] . '/index.php" method="post" target="_blank">
<input type="hidden" name="usuario" value="' . $params["username"] . '" />
<input type="hidden" name="senha" value="' . $params["password"] . '" />
<input type="submit" value="Login no GalaxyPanel" />
</form>';
    return $code;
}

function galaxypanel_AdminLink($params)
{

    $code = '<form action="https://' . $params["serverhostname"] . '/admin/index.php" method="post" target="_blank">
    <input type="hidden" name="usuario" value="' . $params["serverusername"] . '" />
    <input type="hidden" name="senha" value="' . $params["serverpassword"] . '" />
    <input type="submit" value="Login no Painel de Controle" />
    </form>';
    return $code;
}

function galaxypanel_LoginLink($params)
{

    echo "<a href=\"https://" . $params["serverhostname"] . "\" target=\"_blank\" style=\"color:#cc0000\">control panel</a>";
}

function galaxypanel_UsageUpdate($params)
{

    // Prepare variables
    $postvars = array(
        'user' => $params["serverusername"],
        'password' => $params["serverpassword"],
        'hash' => $params["serveraccesshash"],
        'cmd' => 'v-list-users',
        'arg1' => 'json'
    );
    $postdata = http_build_query($postvars);

    // Get user stats
    $curl = curl_init();
    curl_setopt($curl, CURLOPT_URL, 'https://' . $params["serverhostname"] . ':8083/api/');
    curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($curl, CURLOPT_SSL_VERIFYHOST, false);
    curl_setopt($curl, CURLOPT_POST, true);
    curl_setopt($curl, CURLOPT_POSTFIELDS, $postdata);
    $answer = curl_exec($curl);

    // Decode json data
    $results = json_decode($answer, true);

    // Loop through results and update DB
    foreach ($results as $user => $values) {
        update_query("tblhosting", array(
            "diskusage" => $values['U_DISK'],
            "disklimit" => $values['DISK_QUOTA'],
            "bwusage" => $values['U_BANDWIDTH'],
            "bwlimit" => $values['BANDWIDTH'],
            "lastupdate" => "now()",
        ), array("server" => $params['serverid'], "username" => $user));
    }
}
