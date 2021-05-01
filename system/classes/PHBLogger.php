<?php

if (!defined("PHB_HK")) die("Arquivo bloqueado.");

class PHBLogger
{
    private static function processDiscord($dataPacket, $link_webhook)
    {
        global $lingua;
        $dataString = json_encode($dataPacket);
        $curl = curl_init();
        curl_setopt($curl, CURLOPT_URL, $link_webhook);
        curl_setopt($curl, CURLOPT_POST, 1);
        curl_setopt($curl, CURLOPT_HTTPHEADER, array(
            'Content-Type: application/json'
        ));
        curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($curl, CURLOPT_SSL_VERIFYHOST, false);
        curl_setopt($curl, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($curl, CURLOPT_POSTFIELDS, $dataString);
        $output = curl_exec($curl);
        $output = json_decode($output, true);
        if (curl_getinfo($curl, CURLINFO_HTTP_CODE) != 204) {
            echo '<div class="alert alert-solid-danger" role="alert">
				<button aria-label="Close" class="close" data-dismiss="alert" type="button">
				<span aria-hidden="true">&times;</span></button>
				<strong>' . $lingua['generico-erro'] . '</strong> ' . $lingua['discord-webhook-error'] . ' ' . curl_getinfo($curl, CURLINFO_HTTP_CODE) . '</div>';
        }
        curl_close($curl);
    }

    public static function NotificarNoticia($idnoticia)
    {
        global $db;
        global $config;
        global $lingua;

        if ($config['DiscordWebHookNews'] != "") {
            $getNoticia = $db->prepare("SELECT phb_hk_news.title, phb_hk_news.image, users.username FROM phb_hk_news,users WHERE phb_hk_news.id = :id AND users.id = phb_hk_news.author;");
            $getNoticia->bindParam(':id', $idnoticia);
            $getNoticia->execute();
            $noticia = $getNoticia->fetch();
            $titulo = $noticia["title"];
            $dataPacket = array(
                'content' => str_replace("%link%", $lingua['discord-webhook-news-content'], str_replace("%id%", $idnoticia, $config['HotelNewsUrl'])),
                'username' => $config['NomeHotel'],
                'embeds' => array(
                    array(
                        'title' => $lingua['discord-webhook-postadapor'] . " " . $noticia['username'],
                        'url' => str_replace("%id%", $idnoticia, $config['HotelNewsUrl']),
                        'timestamp' => date(DateTime::ISO8601),
                        'description' => '',
                        'color' => '5653183',
                        'author' => array(
                            'name' => "$titulo"
                        ),
                        'image' => array('url' => $noticia["image"]),
                    )
                )
            );
            PHBLogger::processDiscord($dataPacket, $config['DiscordWebHookNews']);
        }
    }

    public static function AddLog($mensagem)
    {
        global $dbp;
        global $_SESSION;
    
        $stmt = $dbp->prepare("INSERT INTO `logs` (`servidor`, `ip`, `log`, `data`) VALUES (:servidor, :ip, :log, :datatime);");
        $stmt->bindValue(':servidor', $_SESSION['id_painel']);
        $stmt->bindValue(':ip', PHBTools::obtemIp());
        $stmt->bindParam(':log', $mensagem);
        $stmt->bindValue(':datatime', time());
        $stmt->execute();
    }

    public static function AddAdminLog($mensagem)
    {
        global $dbp;
        global $_SESSION;
    
        $stmt = $dbp->prepare("INSERT INTO `logs_admin` (`servidor`, `ip`, `log`, `data`) VALUES (:servidor, :ip, :log, :datatime);");
        $stmt->bindValue(':servidor', $_SESSION['id_admin']);
        $stmt->bindValue(':ip', PHBTools::obtemIp());
        $stmt->bindParam(':log', $mensagem);
        $stmt->bindValue(':datatime', time());
        $stmt->execute();
    }

}
