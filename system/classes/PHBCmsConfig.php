<?php

if (!defined("PHB_HK")) die("Arquivo bloqueado.");

class PHBCmsConfig
{

    public static function configuraBrainCmsSSH(int $id_servidor)
    {
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        @mkdir($_SERVER['DOCUMENT_ROOT'] . "/system/cms/temp/");

        $configcms = PHBCmsConfig::geraBrainConfig($id_servidor);
        $arquivo_temp = $_SERVER['DOCUMENT_ROOT'] . "/system/cms/temp/brain-config-" . time() . ".php";

        $fp = fopen($arquivo_temp, "w");
        fwrite($fp, $configcms);
        fclose($fp);

        PHBTools::enviarArquivoSSH($id_servidor, $arquivo_temp, "/home/" . $server['usuario'] . "/web/" . $server['hotel_url'] . "/public_html/system/brain-config.php");
        unlink($arquivo_temp);
    }

    public static function configuraBrainCmsDbSSH(int $id_servidor)
    {
        global $dbp;
        global $config;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        @mkdir($_SERVER['DOCUMENT_ROOT'] . "/system/cms/temp/");

        $configcms = PHBCmsConfig::geraBrainConfigDb($id_servidor);
        $arquivo_temp = $_SERVER['DOCUMENT_ROOT'] . "/system/cms/temp/brain-config-" . time() . ".php";

        $fp = fopen($arquivo_temp, "w");
        fwrite($fp, $configcms);
        fclose($fp);

        PHBTools::enviarArquivoSSH($id_servidor, $arquivo_temp, "/home/" . $server['usuario'] . "/web/" . $server['hotel_url'] . "/public_html/system/brain-config.php");
        unlink($arquivo_temp);

        /// Deleta tabela de configurações e importa a nova.

        $db = new PDO('mysql:host=' . $config['VestaServerIP'] . ';dbname=' . $server['usuario'] . '_h;charset=utf8', $server['usuario'] . '_h', $server['senha']);
        $db->query("DROP TABLE IF EXISTS `brain_config_galaxy`;");
        PHBDatabase::importarSql($id_servidor,  $_SERVER['DOCUMENT_ROOT'] . "/system/brain_config_galaxy.sql");

        if (isset($_SERVER['HTTP_ACCEPT_LANGUAGE'])) {
            $lang = substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
            if (!in_array($lang, $config['linguasAceitas'])) $lang = "auto";
        } else {
            $lang = "auto";
        }

        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'idHotel', $id_servidor);
        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'lang', $lang);
        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'galaxyApiKey', md5($server['id'] . $server['usuario'] . $server['senha']));
        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'hotelUrl', "http://" . $server['hotel_url']);
        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'hotelName', $server['hotel_nome']);
        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'external_Variables', "https://cdn.galaxyservers.host/swf/gamedata/external_variables.php?id=" . $id_servidor);
        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'external_Texts', "https://cdn.galaxyservers.host/swf/gamedata/external_flash_texts/" . $id_servidor . "/" . $lang);
        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'external_Texts_Override', "https://cdn.galaxyservers.host/swf/gamedata/override/external_flash_override_texts.php?id=" . $id_servidor);
        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'startMotto', $server['hotel_nome'] . " ƒ|");
        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'emuHost', $config['EmuladorIP']);
        PHBCmsConfig::alteraConfigBrainCmsDb($id_servidor, 'emuPort', $server['porta_tcp']);
    }

    public static function alteraConfigBrainCmsDb(int $id_servidor, string $chave, string $valor)
    {
        global $dbp;
        global $config;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();
        $db = new PDO('mysql:host=' . $config['VestaServerIP'] . ';dbname=' . $server['usuario'] . '_h;charset=utf8', $server['usuario'] . '_h', $server['senha']);

        $update = $db->prepare("UPDATE `brain_config_galaxy` SET `valor`= :valor WHERE `chave`= :chave  LIMIT 1;");
        $update->bindParam(":valor", $valor);
        $update->bindParam(":chave", $chave);
        $update->execute();
    }

    public static function geraBrainConfig(int $id_servidor)
    {

        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        if (isset($_SERVER['HTTP_ACCEPT_LANGUAGE'])) {
            $lang = substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
            if (!in_array($lang, $config['linguasAceitas'])) $lang = "auto";
        } else {
            $lang = "auto";
        }

        $brainconfig = '<?php' . "\n";
        $brainconfig .= 'if(!defined(\'BRAIN_CMS\')) ' . "\n";
        $brainconfig .= '{';
        $brainconfig .= 'die(\'Sorry but you cannot access this file!\'); ' . "\n";
        $brainconfig .= '}' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Database Setting */";
        $brainconfig .= "\n";
        $brainconfig .= '$db[\'host\'] = \'' . $config['VestaServerIP'] . '\'; //Mysql\'s Host' . "\n";
        $brainconfig .= '$db[\'port\'] = \'3306\'; //Mysql\'s port' . "\n";
        $brainconfig .= '$db[\'user\'] = "' . $server['usuario'] . '_h"; //Mysql\'s user' . "\n";
        $brainconfig .= '$db[\'pass\'] = \'' . $server['senha'] . '\'; //Mysql\'s password' . "\n";
        $brainconfig .= '$db[\'db\'] = "' . $server['usuario'] . '_h"; //Mysql\'s database' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* GalaxyServers Setting */";
        $brainconfig .= "\n";
        $brainconfig .= '$config[\'avatarImageUrl\'] = "https://avatar.galaxyservers.host/habbo-imaging/avatarimage";' . "\n";
        $brainconfig .= '$config[\'idHotel\'] = \'' . $id_servidor . '\';' . "\n";
        $brainconfig .= '$config[\'galaxyApiUrl\'] = \'https://painel.galaxyservers.host/system/api/\';' . "\n";
        $brainconfig .= '$config[\'galaxyApiKey\'] = \'' . md5($server['id'] . $server['usuario'] . $server['senha']) . '\';' . "\n";
        $brainconfig .= '$config[\'nitroUrl\'] = "https://cdn.galaxyservers.host/nitro/index.html";' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Emu Settings */";
        $brainconfig .= "\n";
        $brainconfig .= '$config[\'hotelEmu\'] = \'arcturus\'; // plusemu // arcturus' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Website Setting */";
        $brainconfig .= "\n";
        $brainconfig .= '$config[\'hotelUrl\'] = "http://' . $server['hotel_url'] . '";//Address of your hotel. Does not end with a "/"' . "\n";
        $brainconfig .= '$config[\'skin\'] = "brain"; //Skin/template of your website' . "\n";
        $brainconfig .= '$config[\'lang\'] = "' . $lang . '"; //Language of your website en/es/pt/auto' . "\n";
        $brainconfig .= '$config[\'hotelName\'] = "' . $server['hotel_nome'] . '"; //Name of your hotel' . "\n";
        $brainconfig .= '$config[\'favicon\'] = "/favicon.ico";' . "\n";
        $brainconfig .= '$config[\'staffCheckHk\'] = false; //Enable the staff pin in the housekeeping (true) or disable it (false)' . "\n";
        $brainconfig .= '$config[\'staffCheckHkMinimumRank\'] = 3; //Minium staff rank to get the staff pin in the housekeeping' . "\n";
        $brainconfig .= '$config[\'maintenance\'] = false; //Enable the maintenance of your website (true) or disable it (false)' . "\n";
        $brainconfig .= '$config[\'maintenancekMinimumRankLogin\'] = 3; //Minium staff rank to login when the website is in maintenance' . "\n";
        $brainconfig .= '$config[\'groupBadgeURL\'] = "https://cdn.galaxyservers.host/groupbadges/badge.php?b=";' . "\n";
        $brainconfig .= '$config[\'badgeURL\'] = "https://cdn.galaxyservers.host/swf/c_images/album1584/"; ' . "\n";
        $brainconfig .= '$config[\'userLikeEnable\'] = true; // Enable user likes ' . "\n";
        $brainconfig .= '$config[\'newsCommandEnable\'] = true; //Enable news commands' . "\n";
        $brainconfig .= '$config[\'newsCommandFilter\'] = true; //Enable wordfilter on news commands (the filter use the db tabels wordfilter and wordfilter_characters)' . "\n";
        $brainconfig .= '$config[\'alertReferrer\'] = true;' . "\n";
        $brainconfig .= '$config[\'alert\'] = \'\'; //Alert message. If you don\'t want a alert, you fill in \'nomessage\' or you do leave it blank.' . "\n";
        $brainconfig .= '$config[\'brainversion\'] = \'1.8.1\'; // Please do not change.' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Client Setting */";
        $brainconfig .= "\n";
        $brainconfig .= '$hotel[\'emuHost\'] = "' . $config['EmuladorIP'] . '"; //IP of VPS//IP of Proxy' . "\n";
        $brainconfig .= '$hotel[\'emuPort\'] = "' . $server['porta_tcp'] . '";  //Port of VPS//Port of Proxy' . "\n";
        $brainconfig .= '$hotel[\'staffCheckClient\'] = false; //Enable the staff pin in the client (true) or disable it (false)' . "\n";
        $brainconfig .= '$hotel[\'staffCheckClientMinimumRank\'] = 3; //Minium staff rank to get the staff pin in the client' . "\n";
        $brainconfig .= '$hotel[\'homeRoom\'] = \'0\'; //Set the start room when you get in the hotel' . "\n";
        $brainconfig .= '$hotel[\'external_Variables\'] = "https://cdn.galaxyservers.host/swf/gamedata/external_variables.php?id=' . $id_servidor . '";' . "\n";
        $brainconfig .= '$hotel[\'external_Variables_Override\'] = "https://cdn.galaxyservers.host/swf/gamedata/override/external_override_variables.txt?v=6";' . "\n";
        $brainconfig .= '$hotel[\'external_Texts\'] = "https://cdn.galaxyservers.host/swf/gamedata/external_flash_texts.php?id=' . $id_servidor . '&amp;lang=".$config[\'lang\'];' . "\n";
        $brainconfig .= '$hotel[\'external_Texts_Override\'] = "https://cdn.galaxyservers.host/swf/gamedata/override/external_flash_override_texts.php?id=' . $id_servidor . '";' . "\n";
        $brainconfig .= '$hotel[\'productdata\'] = "https://cdn.galaxyservers.host/swf/gamedata/productdata.txt";' . "\n";
        $brainconfig .= '$hotel[\'furnidata\'] = "https://cdn.galaxyservers.host/swf/gamedata/furnidata.xml";' . "\n";
        $brainconfig .= '$hotel[\'figuremap\'] = "https://cdn.galaxyservers.host/swf/gamedata/figuremap.xml";' . "\n";
        $brainconfig .= '$hotel[\'figuredata\'] = "https://cdn.galaxyservers.host/swf/gamedata/figuredata.xml";' . "\n";
        $brainconfig .= '$hotel[\'swfFolder\'] = "https://cdn.galaxyservers.host/swf/gordon/GALAXYSERVERS";' . "\n";
        $brainconfig .= '$hotel[\'swfFolderSwf\'] = "https://cdn.galaxyservers.host/swf/gordon/GALAXYSERVERS/Habbo.swf";' . "\n";
        $brainconfig .= '$hotel[\'onlineCounter\'] = false; // Enable the user count in the client.' . "\n";
        $brainconfig .= '$hotel[\'diamonds.enabled\'] = true; // Enable diamonds in the hotel.' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Facebook Login Settings\n";
        $brainconfig .= "    You need a Facebook app for this to work go\n";
        $brainconfig .= "    https://developers.facebook.com/apps/ */";
        $brainconfig .= "\n";
        $brainconfig .= '$config[\'facebookLogin\'] = false; //Enable the Facebook login (true) or disable it (false)' . "\n";
        $brainconfig .= '$config[\'facebookAPPID\'] = \'334162590sdaf292528\';' . "\n";
        $brainconfig .= '$config[\'facebookAPPSecret\'] = \'ce2504ff5adsfa3ff7a6a2fa6d984cd8836\';' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Email Settings */";
        $brainconfig .= "\n";
        $brainconfig .= '$email[\'mailServerHost\'] = \'smtp.gmail.com\';' . "\n";
        $brainconfig .= '$email[\'mailServerPort\'] = 587;' . "\n";
        $brainconfig .= '$email[\'SMTPSecure\'] = \'TLS\';' . "\n";
        $brainconfig .= '$email[\'mailUsername\'] = \'gmail@gmail.com\';' . "\n";
        $brainconfig .= '$email[\'mailPassword\'] = \'*****\';' . "\n";
        $brainconfig .= '$email[\'mailLogo\'] = \'http://127.0.0.1/templates/brain/style/images/logo/logo.png\';' . "\n";
        $brainconfig .= '$email[\'mailTemplate\'] = \'/system/app/plugins/PHPmailer/temp/resetpassword.html\';' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Social settings */";
        $brainconfig .= "\n";
        $brainconfig .= '$config[\'facebook\'] = \'https://www.facebook.com/Habbo/\';' . "\n";
        $brainconfig .= '$config[\'facebookEnable\'] = false;' . "\n";
        $brainconfig .= '$config[\'twitter\'] = \'https://twitter.com/Habbo\';';
        $brainconfig .= '$config[\'twitterEnable\'] = false;';
        $brainconfig .= "\n";
        $brainconfig .= "/* Register Setting */";
        $brainconfig .= "\n";
        $brainconfig .= '$config[\'startMotto\'] = "' . $server['hotel_nome'] . ' ƒ|"; //Regsiter start motto' . "\n";
        $brainconfig .= '$config[\'credits\']	= "10000";' . "\n";
        $brainconfig .= '$config[\'duckets\']	= "20000";' . "\n";
        $brainconfig .= '$config[\'diamonds\']	= "10";' . "\n";
        $brainconfig .= '$config[\'diamondsRef\']	= "10";' . "\n";
        $brainconfig .= '$config[\'registerEnable\'] = true;' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Google recaptcha Site Key  " . "\n";
        $brainconfig .= "    Go to this website to create a recaptcha Site Key: https://www.google.com/recaptcha/intro/index.html	*/" . "\n";
        $brainconfig .= '$config[\'recaptchaSiteKey\'] = "6LdzewwUAAAAABkJ3vsdfCDca9qmLGDaWAHqMRtFEs2";' . "\n";
        $brainconfig .= '$config[\'recaptchaSiteKeyEnable\'] = false;' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Buy VIP Settings */";
        $brainconfig .= "\n";
        $brainconfig .= '$config[\'vipCost\'] = "25";' . "\n";
        $brainconfig .= '$config[\'vipRankToGet\'] = "3";' . "\n";
        $brainconfig .= '$config[\'vipBadge\'] = "vip";' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "\n";
        $brainconfig .= ' switch($config[\'hotelEmu\'])' . "\n";
        $brainconfig .= '{' . "\n";
        $brainconfig .= 'case "arcturus":';
        $brainconfig .= '$emuUse[\'user_wardrobe\']  = \'users_wardrobe \';' . "\n";
        $brainconfig .= '$emuUse[\'ip_last\'] = \'ip_current\';' . "\n";
        $brainconfig .= '$emuUse[\'respect\'] = \'respects_received\';' . "\n";
        $brainconfig .= '$emuUse[\'user_stats\'] = \'users_settings\';' . "\n";
        $brainconfig .= '$emuUse[\'user_stats_user_id\'] = \'user_id\';' . "\n";
        $brainconfig .= '$emuUse[\'OnlineTime\'] = \'online_time\';' . "\n";
        $brainconfig .= 'break;' . "\n";
        $brainconfig .= 'case "plusemu":' . "\n";
        $brainconfig .= '$emuUse[\'user_wardrobe\']  = \'user_wardrobe \';' . "\n";
        $brainconfig .= '$emuUse[\'ip_last\'] = \'ip_last\';' . "\n";
        $brainconfig .= '$emuUse[\'respect\'] = \'Respect\';' . "\n";
        $brainconfig .= '$emuUse[\'user_stats\'] = \'user_stats\';' . "\n";
        $brainconfig .= '$emuUse[\'user_stats_user_id\'] = \'id\';' . "\n";
        $brainconfig .= '$emuUse[\'OnlineTime\'] = \'OnlineTime\';' . "\n";
        $brainconfig .= 'break;' . "\n";
        $brainconfig .= 'default:' . "\n";
        $brainconfig .= '//Nothing' . "\n";
        $brainconfig .= 'break;' . "\n";
        $brainconfig .= '}' . "\n";
        $brainconfig .= ' ?>';
        return $brainconfig;
    }

    public static function geraBrainConfigDb(int $id_servidor)
    {

        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        if (isset($_SERVER['HTTP_ACCEPT_LANGUAGE'])) {
            $lang = substr($_SERVER['HTTP_ACCEPT_LANGUAGE'], 0, 2);
            if (!in_array($lang, $config['linguasAceitas'])) $lang = "auto";
        } else {
            $lang = "auto";
        }

        $brainconfig = '<?php' . "\n";
        $brainconfig .= 'if(!defined(\'BRAIN_CMS\')) ' . "\n";
        $brainconfig .= '{';
        $brainconfig .= 'die(\'Sorry but you cannot access this file!\'); ' . "\n";
        $brainconfig .= '}' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Configurações do Banco de Dados */";
        $brainconfig .= "\n";
        $brainconfig .= '$db[\'host\'] = \'' . $config['VestaServerIP'] . '\'; //Mysql\'s Host' . "\n";
        $brainconfig .= '$db[\'port\'] = \'3306\'; //Mysql\'s port' . "\n";
        $brainconfig .= '$db[\'user\'] = "' . $server['usuario'] . '_h"; //Mysql\'s user' . "\n";
        $brainconfig .= '$db[\'pass\'] = \'' . $server['senha'] . '\'; //Mysql\'s password' . "\n";
        $brainconfig .= '$db[\'db\'] = "' . $server['usuario'] . '_h"; //Mysql\'s database' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= "/* Obtém configurações diretamente da database */";
        $brainconfig .= "\n";
        $brainconfig .= 'try {' . "\n";
        $brainconfig .= '    $dbh = new PDO(\'mysql:host=\' . $db[\'host\'] . \':\' . $db[\'port\'] . \';charset=utf8;dbname=\' . $db[\'db\'] . \'\', $db[\'user\'], $db[\'pass\']);' . "\n";
        $brainconfig .= '} catch (PDOException $e) {' . "\n";
        $brainconfig .= '    die("Erro ao conectar no servidor MySQL!");' . "\n";
        $brainconfig .= '}' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= ' $obtemBrainConfig = $dbh->prepare("SELECT * FROM brain_config_galaxy ORDER BY tipo");' . "\n";
        $brainconfig .= '$obtemBrainConfig->execute();' . "\n";
        $brainconfig .= ' while ($brainConfig = $obtemBrainConfig->fetch()) {' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= '  if ($brainConfig[\'valor\'] == "true")' . "\n";
        $brainconfig .= '     $brainConfig[\'valor\'] = true;' . "\n";
        $brainconfig .= ' else if ($brainConfig[\'valor\'] == "false")' . "\n";
        $brainconfig .= '     $brainConfig[\'valor\'] = false;' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= ' switch ($brainConfig[\'tipo\']) {' . "\n";
        $brainconfig .= '    case "config":';
        $brainconfig .= '       $config[$brainConfig[\'chave\']] = $brainConfig[\'valor\'];' . "\n";
        $brainconfig .= '       break;' . "\n";
        $brainconfig .= '     case "hotel":' . "\n";
        $brainconfig .= '        $hotel[$brainConfig[\'chave\']] = $brainConfig[\'valor\'];' . "\n";
        $brainconfig .= '         break;' . "\n";
        $brainconfig .= '    case "email":' . "\n";
        $brainconfig .= '          $email[$brainConfig[\'chave\']] = $brainConfig[\'valor\'];' . "\n";
        $brainconfig .= '          break;' . "\n";
        $brainconfig .= ' }' . "\n";
        $brainconfig .= '  }' . "\n";
        $brainconfig .= "\n";
        $brainconfig .= ' switch ($config[\'hotelEmu\']) {' . "\n";
        $brainconfig .= '    case "arcturus":' . "\n";
        $brainconfig .= '       $emuUse[\'user_wardrobe\']  = \'users_wardrobe\';' . "\n";
        $brainconfig .= '       $emuUse[\'ip_last\'] = \'ip_current\';' . "\n";
        $brainconfig .= '      $emuUse[\'respect\'] = \'respects_received\';' . "\n";
        $brainconfig .= '      $emuUse[\'user_stats\'] = \'users_settings\';' . "\n";
        $brainconfig .= '   $emuUse[\'user_stats_user_id\'] = \'user_id\';' . "\n";
        $brainconfig .= '    $emuUse[\'OnlineTime\'] = \'online_time\';' . "\n";
        $brainconfig .= '    break;' . "\n";
        $brainconfig .= ' case "plusemu":' . "\n";
        $brainconfig .= '   $emuUse[\'user_wardrobe\']  = \'user_wardrobe\';' . "\n";
        $brainconfig .= '    $emuUse[\'ip_last\'] = \'ip_last\';' . "\n";
        $brainconfig .= '   $emuUse[\'respect\'] = \'Respect\';' . "\n";
        $brainconfig .= '    $emuUse[\'user_stats\'] = \'user_stats\';' . "\n";
        $brainconfig .= '    $emuUse[\'user_stats_user_id\'] = \'id\';' . "\n";
        $brainconfig .= '     $emuUse[\'OnlineTime\'] = \'OnlineTime\';' . "\n";
        $brainconfig .= '     break;' . "\n";
        $brainconfig .= ' default:' . "\n";
        $brainconfig .= '    //Nothing' . "\n";
        $brainconfig .= '    break;' . "\n";
        $brainconfig .= '   }' . "\n";

        return $brainconfig;
    }


    public static function gerarEnvCosmicCms(int $id_servidor)
    {

        global $config;
        global $dbp;

        $getServer = $dbp->prepare("SELECT servidores.*, planos.espaco FROM servidores,planos WHERE planos.id = servidores.plano AND servidores.id = :id;");
        $getServer->bindValue(":id", $id_servidor);
        $getServer->execute();
        $server = $getServer->fetch();

        $envFile  = "DB_DRIVER=mysql\n";
        $envFile .= "DB_HOST=".$config['VestaServerIP']."\n";
        $envFile .= "DB_NAME=" . $server['usuario'] . "_h\n";
        $envFile .= "DB_USER=" . $server['usuario'] . "_h\n";
        $envFile .= "DB_PASS=" . $server['senha'] . "\n";
        $envFile .= "DB_CHARSET=utf8\n";
        $envFile .= "DB_COLLATION=collation\n";
        
        return $envFile;
    }

}
