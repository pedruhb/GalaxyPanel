<?php
include_once $_SERVER['DOCUMENT_ROOT'] . '/system/global.php';

if (isset($_SESSION['id_painel'])) {
    header("Location: /principal");
}

if (empty($_SESSION['count_login_error'])) {
    $_SESSION['count_login_error'] = 0;
}

function LoginError($mensagem)
{
    echo '<div class="alert alert-solid-danger mg-b-0" role="alert">
    <button aria-label="Close" class="close" data-dismiss="alert" type="button">
    <span aria-hidden="true">&times;</span></button>
    <strong>Erro!</strong> ' . $mensagem . '
    </div>
    <br>';
}

?>
<!DOCTYPE html>
<html lang="en">
<meta http-equiv="content-type" content="text/html;charset=UTF-8" />
<head>
    <meta charset="utf-8">
    <meta content="width=device-width, initial-scale=1, shrink-to-fit=no" name="viewport">
    <meta name="description" content="<?= $config['NomeHotel']; ?> - Login no Painel de Administração">
    <meta name="author" content="PHB">
    <meta name="keywords" content="<?= $config['WebsiteKeywords']; ?> ">
    <!-- Favicon -->
    <link rel="icon" href="<?= $config['Favicon']; ?>" type="image/x-icon" />
    <!-- Title -->
    <title><?= $config['NomeHotel']; ?> - Login no Painel de Administração</title>
    <!-- Bootstrap css-->
    <link href="/assets/plugins/bootstrap/css/bootstrap.min.css" rel="stylesheet" />
    <!-- Icons css-->
    <link href="/assets/plugins/web-fonts/icons.css" rel="stylesheet" />
    <link href="/assets/plugins/web-fonts/font-awesome/font-awesome.min.css" rel="stylesheet" />
    <link href="/assets/plugins/web-fonts/plugin.css" rel="stylesheet" />
    <!-- Style css-->
    <link href="/assets/css/style.css" rel="stylesheet" />
    <link href="/assets/css/skins.css" rel="stylesheet" />
    <link href="/assets/css/dark-style.css" rel="stylesheet" />
    <link href="/assets/css/colors/default.css" rel="stylesheet" />
    <!-- Color css-->
    <link id="theme" rel="stylesheet" type="text/css" media="all" href="/assets/css/colors/color.css" />
    <!-- Select2 css-->
    <link href="/assets/plugins/select2/css/select2.min.css" rel="stylesheet">
    <!-- Sidemenu css-->
    <link href="/assets/css/sidemenu/sidemenu.css" rel="stylesheet">
    <!-- Switcher css-->
    <link href="/assets/switcher/css/switcher.css" rel="stylesheet">
    <link href="/assets/switcher/demo.css" rel="stylesheet">
</head>
<body class="main-body leftmenu">
    <!-- Loader -->
    <div id="global-loader">
        <img src="/assets/img/loader.svg" class="loader-img" alt="Loader">
    </div>
    <!-- End Loader -->
    <!-- Page -->
    <div class="page main-signin-wrapper">
        <!-- Row -->
        <div class="row signpages text-center">
            <div class="col-md-12">
                <div class="card">
                    <div class="row row-sm">
                        <div class="col-lg-12 col-xl-12 col-xs-12 col-sm-12 login_form">
                            <div class="container-fluid">
                                <div class="row row-sm">
                                    <div class="card-body mt-2 mb-2">
                                        <div class="clearfix"></div>
                                        <form method="post">
                                            <h5 class="text-left mb-2">Faça login em sua conta</h5>
                                            <p class="mb-4 text-muted tx-13 ml-0 text-left">Insira seus dados abaixo para obter acesso ao Painel de controle.</p>
                                            <?php
                                            if (isset($_POST['login'])) {

                                                if ($_SESSION['count_login_error'] >= 10) {
                                                    $segundosblock = time() - $_SESSION['last_login_error'];
                                                    if ($segundosblock >= 600) {
                                                        $continua = true;
                                                    } else {
                                                        $faltasegundos = $segundosblock - 600;
                                                        LoginError("Espere " . str_replace("-", "", $faltasegundos) . " segundos para tentar logar novamente.");
                                                        $continua = false;
                                                    }
                                                } else {
                                                    $continua = true;
                                                }
                                                if ($continua) {
                                                    if (empty($_POST['email']))
                                                        LoginError("Email vazio.");
                                                    else if (empty($_POST['senha']))
                                                        LoginError("Senha vazia.");
                                                    else {
                                                        $email = $_POST['email'];
                                                        $senha = $_POST['senha'];
                                                        $stmt = $db->prepare("SELECT phb_hk_permissoes.login, users.id, users.password FROM phb_hk_permissoes, users WHERE phb_hk_permissoes.id = users.rank AND users.mail = :mail");
                                                        $stmt->bindParam(':mail', $email);
                                                        $stmt->execute();
                                                        if ($stmt->RowCount() == 1) {
                                                            $userdb = $stmt->fetch();
                                                            $passwordDb = $userdb['password'];
                                                            if (PHBTools::check_pass($senha, $passwordDb)) {
                                                                if ($userdb['login'] == '0') {
                                                                    LoginError("Você não pode acessar o painel, seu rank não é o suficente.");
                                                                } else {
                                                                    $_SESSION['id_painel'] = $userdb['id'];
                                                                    PHBLogger::AddLog('Entrou no painel de controle');
                                                                    $_SESSION['count_login_error'] = 0;
                                                                    $_SESSION['last_login_error'] = 0;
                                                                    header("Location: /principal");
                                                                }
                                                            } else {
                                                                $_SESSION['last_login_error'] = time();
                                                                $_SESSION['count_login_error'] = $_SESSION['count_login_error'] + 1;
                                                                LoginError("Dados incorretos. (" . $_SESSION['count_login_error'] . ")");
                                                            }
                                                        } else {
                                                            $_SESSION['last_login_error'] = time();
                                                            $_SESSION['count_login_error'] = $_SESSION['count_login_error'] + 1;
                                                            LoginError("Dados incorretos. (" . $_SESSION['count_login_error'] . ")");
                                                        }
                                                    }
                                                }
                                            }
                                            ?>
                                            <div class="form-group text-left">
                                                <label>Email</label>
                                                <input class="form-control" placeholder="Insira seu email" name="email" type="text">
                                            </div>
                                            <div class="form-group text-left">
                                                <label>Senha</label>
                                                <input class="form-control" placeholder="Insira sua senha" name="senha" type="password">
                                            </div>
                                            <button class="btn ripple btn-main-primary btn-block" name="login">Login</button>
                                        </form>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <!-- End Row -->
    </div>
    <!-- End Page -->
    <!-- Jquery js-->
    <script src="/assets/plugins/jquery/jquery.min.js"></script>
    <!-- Bootstrap js-->
    <script src="/assets/plugins/bootstrap/js/popper.min.js"></script>
    <script src="/assets/plugins/bootstrap/js/bootstrap.min.js"></script>
    <!-- Select2 js-->
    <script src="/assets/plugins/select2/js/select2.min.js"></script>
    <!-- Custom js -->
    <script src="/assets/js/custom.js"></script>
</body>
</html>