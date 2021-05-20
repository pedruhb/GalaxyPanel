<?php
include_once $_SERVER['DOCUMENT_ROOT'] . '/system/global.php';
if (!isset($_SESSION['id_admin'])) {
	header("Location: /index");
	die();
}
?>
<!DOCTYPE html>
<html lang="en">
<meta http-equiv="content-type" content="text/html;charset=UTF-8" />

<head>
	<meta charset="utf-8">
	<meta content="width=device-width, initial-scale=1, shrink-to-fit=no" name="viewport">
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['principal-titulo']; ?></title>
	<meta name="author" content="PHB">
	<meta name="keywords" content="<?= $config['WebsiteKeywords']; ?> ">
	<!-- Favicon -->
	<link rel="icon" href="<?= $config['Favicon']; ?>" type="image/x-icon" />
	<!-- Title -->
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['principal-titulo']; ?></title>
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
	<!-- Mutipleselect css-->
	<link rel="stylesheet" href="/assets/plugins/multipleselect/multiple-select.css">
</head>

<body class="main-body leftmenu <?= $config['TemaHK']; ?>-theme">
	<?php require_once $_SERVER['DOCUMENT_ROOT'] . '/admin/includes/loader.php'; ?>
	<!-- Page -->
	<div class="page">
		<?php require_once $_SERVER['DOCUMENT_ROOT'] . '/admin/includes/side-menu.php'; ?>
		<?php require_once $_SERVER['DOCUMENT_ROOT'] . '/admin/includes/main-header.php'; ?>
		<?php require_once $_SERVER['DOCUMENT_ROOT'] . '/admin/includes/mobile-header.php'; ?>
		<!-- Main Content-->
		<div class="main-content side-content pt-0">
			<div class="container-fluid">
				<div class="inner-body">
					<!-- Row -->
					<div class="row row-sm mt-xl-4">
						<div class="col-lg-12 col-md-12">
							<div class="card custom-card">
								<div class="card-body">
									<div>
										<h6 class="main-content-label mb-1">Criar Hotel</h6>
										<p class="text-muted card-sub-title">Preencha os dados a baixo para criar um hotel.</p>
									</div>
									<?php
									if (isset($_POST['criarhotel'])) {

										$checkUser = $dbp->prepare("SELECT id FROM servidores WHERE usuario = :usuario");
										$checkUser->bindValue(":usuario", $_POST['usuario']);
										$checkUser->execute();

										if ($checkUser->rowCount() == 0) {

											$_POST['url'] = PHBTools::limpardominio($_POST['url']);
											$_POST['usuario'] = str_replace(" ", "", str_replace("_", "", $_POST['usuario']));

											$checkUrl = $dbp->prepare("SELECT id FROM servidores WHERE hotel_url = :hotel_url");
											$checkUrl->bindValue(":hotel_url", $_POST['url']);
											$checkUrl->execute();

											if ($checkUrl->rowCount() == 0) {

												$pegaPlano = $dbp->prepare("SELECT vesta_nome FROM planos WHERE id = :id");
												$pegaPlano->bindValue(":id", $_POST['plano']);
												$pegaPlano->execute();
												$plano = $pegaPlano->fetch();

												$nitroPort = PHBTools::getNextNitroPort();
												$insereHotel = $dbp->prepare("INSERT INTO `servidores` (`cliente_email`, `usuario`, `senha`, `plano`, `hotel_url`, `hotel_nome`, `porta_tcp`, `porta_mus`, `porta_nitro`, `data_criacao`) VALUES (:email, :usuario, :senha, :plano, :hurl, :nome, :tcp, :mus, :nitro, :dat);");
												$insereHotel->bindValue(":email", $_POST['email']);
												$insereHotel->bindValue(":usuario", $_POST['usuario']);
												$insereHotel->bindValue(":senha", $_POST['senha']);
												$insereHotel->bindValue(":plano", $_POST['plano']);
												$insereHotel->bindValue(":hurl", $_POST['url']);
												$insereHotel->bindValue(":nome", $_POST['nome']);
												$insereHotel->bindValue(":tcp", PHBTools::getNextTcpPort());
												$insereHotel->bindValue(":mus", PHBTools::getNextMusPort());
												$insereHotel->bindValue(":nitro", $nitroPort);
												$insereHotel->bindValue(":dat", time());
												$insereHotel->execute();
												$serverId = $dbp->lastInsertId();

												if (!PHBVestaCP::criarConta($_POST['usuario'], $_POST['senha'], $_POST['email'], $plano['vesta_nome'])) {
													echo '<div class="alert alert-solid-danger mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-erro'] . '</strong> Erro ao criar conta de hospedagem!
												</div>';
													$deletaServer = $dbp->prepare("DELETE FROM servidores WHERE id = :id");
													$deletaServer->bindValue(":id", $serverId);
													$deletaServer->execute();
												} else {

													if (PHBVestaCP::addDominio($serverId, $_POST['url']) == 0) {
													} else {
														echo '<div class="alert alert-solid-danger mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-erro'] . '</strong> Erro ao adicionar domínio na hospedagem!
												</div>';
													}

													if (!PHBVestaCP::criarDatabase($serverId, "h"))
														echo '<div class="alert alert-solid-danger mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-erro'] . '</strong> Erro ao criar banco de dados!
												</div>';

													if (!PHBTools::enviarArquivoSSH($serverId, $_SERVER['DOCUMENT_ROOT'] . '/system/cms/brain.tar', "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/cms.tar"))
														echo '<div class="alert alert-solid-danger mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-erro'] . '</strong> Erro ao enviar CMS!
												</div>';

													PHBDatabase::importarSql($serverId,  $_SERVER['DOCUMENT_ROOT'] . "/system/database.sql");

													PHBTools::descompactarTarSSH($serverId, "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/cms.tar", "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/");
													PHBTools::apagarArquivoSSH($serverId, "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/cms.tar");
													PHBCmsConfig::configuraBrainCmsSSH($serverId);

													/// Cria pasta da câmera
													mkdir("C:\inetpub\wwwroot\CDN\camera\\" . $serverId);
													mkdir("C:\inetpub\wwwroot\CDN\camera\\" . $serverId . "\\thumbnails");

													/// Instala HK
													PHBTools::enviarArquivoSSH($serverId, $_SERVER['DOCUMENT_ROOT'] . '/system/cms/hk.tar', "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/hk.tar");
													PHBTools::descompactarTarSSH($serverId, "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/hk.tar", "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/adminpan/");
													PHBTools::apagarArquivoSSH($serverId, "/home/" . $_POST['usuario'] . "/web/" . $_POST['url'] . "/public_html/hk.tar");

													PHBEmulador::copiarEmulador($serverId);

													try {
														$db = new PDO('mysql:host=' . $config['VestaServerIP'] . ';dbname=' . $_POST['usuario'] . '_h;charset=utf8', $_POST['usuario'] . '_h', $_POST['senha']);
													} catch (PDOException $e) {
														echo "Erro ao obter uma conexão com o servidor MySQL do hotel";
													}

													$updatePort = $db->prepare("UPDATE `emulator_settings` SET `value`= :porta WHERE `key`='ws.nitro.port';");
													$updatePort->bindValue(":porta", $nitroPort);
													$updatePort->execute();

													$updateCameraFolder = $db->prepare("UPDATE `emulator_settings` SET `value` = :folder WHERE `emulator_settings`.`key` = 'imager.location.output.camera';");
													$updateCameraFolder->bindValue(":folder", "C:\inetpub\wwwroot\CDN\camera\\" . $serverId . "\\");
													$updateCameraFolder->execute();

													$updateCameraThumbFolder = $db->prepare("UPDATE `emulator_settings` SET `value` = :folder WHERE `emulator_settings`.`key` = 'imager.location.output.thumbnail';");
													$updateCameraThumbFolder->bindValue(":folder", "C:\inetpub\wwwroot\CDN\camera\\" . $serverId . "\\thumbnails\\");
													$updateCameraThumbFolder->execute();

													$updateCameraUrl = $db->prepare("UPDATE `emulator_settings` SET `value` = :folder WHERE `emulator_settings`.`key` = 'camera.url';");
													$updateCameraUrl->bindValue(":folder", "https://cdn.galaxyservers.com.br/camera/" . $serverId . "/");
													$updateCameraUrl->execute();

													$updateWhitelist = $db->prepare("UPDATE `emulator_settings` SET `value` = '*' WHERE `emulator_settings`.`key` = 'websockets.whitelist';");
													$updateWhitelist->execute();

													echo '<div class="alert alert-solid-success mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-sucesso'] . '</strong> O hotel foi criado com sucesso!
												</div>';
												}
											} else {
												echo '<div class="alert alert-solid-danger mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-erro'] . '</strong> Já existe um hotel com esse domínio!
												</div>';
											}
										} else {
											echo '<div class="alert alert-solid-danger mg-b-0" role="alert">
											<button aria-label="Close" class="close" data-dismiss="alert" type="button">
											<span aria-hidden="true">&times;</span></button>
											<strong>' . $lingua['generico-erro'] . '</strong> Já existe um hotel com esse usuário!
											</div>';
										}
									}
									?>
									<form method="post" enctype="multipart/form-data">
										<div class="row row-sm">

											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10">Usuário</p>
													<input type="text" class="form-control" name="usuario" placeholder="Usuário de login" required>
												</div>
											</div>
											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10">Senha</p>
													<input type="text" class="form-control" name="senha" placeholder="Senha" required>
												</div>
											</div>

											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10">Email cliente</p>
													<input type="text" class="form-control" name="email" placeholder="Email cliente" required>
												</div>
											</div>

											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10">Nome Hotel</p>
													<input type="text" class="form-control" name="nome" placeholder="Nome do hotel" required>
												</div>
											</div>
											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10">URL</p>
													<input type="text" class="form-control" name="url" placeholder="Domínio do hotel" required>
												</div>
											</div>

											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10">Plano</p>
													<select class="form-control" name="plano">
														<?php
														$pegaRank = $dbp->prepare("SELECT * FROM planos ORDER BY id");
														$pegaRank->execute();
														while ($rank = $pegaRank->fetch()) {
														?>
															<option value="<?= $rank['id']; ?>"><?= $rank['nome']; ?> - (<?= $rank['vesta_nome']; ?>)</option>
														<?php } ?>
													</select>
												</div>
											</div>


										</div>
										<button type="submit" class="btn ripple btn-primary" name="criarhotel" style="float: right;margin-top: 15px;">Criar Hotel</button>
									</form>
								</div>
							</div>
						</div>
					</div>
					<!-- End Row -->
				</div>
			</div>
		</div>
		<?php require_once $_SERVER['DOCUMENT_ROOT'] . '/admin/includes/footer.php'; ?>
	</div>
	<!-- Back-to-top -->
	<a href="#top" id="back-to-top"><i class="fe fe-arrow-up"></i></a>
	<!-- Jquery js-->
	<script src="/assets/plugins/jquery/jquery.min.js"></script>
	<!-- Bootstrap js-->
	<script src="/assets/plugins/bootstrap/js/popper.min.js"></script>
	<script src="/assets/plugins/bootstrap/js/bootstrap.min.js"></script>
	<!-- Perfect-scrollbar js -->
	<script src="/assets/plugins/perfect-scrollbar/perfect-scrollbar.min.js"></script>
	<!-- Sidemenu js -->
	<script src="/assets/plugins/sidemenu/sidemenu.js"></script>
	<!-- Sidebar js -->
	<script src="/assets/plugins/sidebar/sidebar.js"></script>
	<!-- Select2 js-->
	<script src="/assets/plugins/select2/js/select2.min.js"></script>
	<!-- Sticky js -->
	<script src="/assets/js/sticky.js"></script>
	<!-- Custom js -->
	<script src="/assets/js/custom.js"></script>
	<!-- Switcher js -->
	<script src="/assets/switcher/js/switcher.js"></script>
	<!-- Internal Chart.Bundle js-->
	<script src="/assets/plugins/chart.js/Chart.bundle.min.js"></script>
	<!-- Peity js-->
	<script src="/assets/plugins/peity/jquery.peity.min.js"></script>
	<!-- Internal Morris js -->
	<script src="/assets/plugins/raphael/raphael.min.js"></script>
	<script src="/assets/plugins/morris.js/morris.min.js"></script>
	<!-- Circle Progress js-->
	<script src="/assets/js/circle-progress.min.js"></script>
	<script src="/assets/js/chart-circle.js"></script>
	<!-- Internal Dashboard js-->
	<script src="/assets/js/index.js"></script>
</body>

</html>