<?php
include_once $_SERVER['DOCUMENT_ROOT'] . '/system/global.php';
if (!isset($_SESSION['id_painel'])) {
	header("Location: /index");
	die();
}
if (!PHBPermissoes::Check("reinstalacao_cms")) {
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
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['gerenciamento-reinstalar-cms-titulo']; ?></title>
	<meta name="author" content="PHB">
	<meta name="keywords" content="<?= $config['WebsiteKeywords']; ?> ">
	<!-- Favicon -->
	<link rel="icon" href="<?= $config['Favicon']; ?>" type="image/x-icon" />
	<!-- Title -->
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['gerenciamento-reinstalar-cms-titulo']; ?></title>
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
	<!-- Internal DataTables css-->
	<link href="/assets/plugins/imagepicker/image-picker.css" rel="stylesheet" />
</head>

<body class="main-body leftmenu <?= $config['TemaHK']; ?>-theme">
	<?php require_once $_SERVER['DOCUMENT_ROOT'] . '/system/includes/loader.php'; ?>
	<!-- Page -->
	<div class="page">
		<?php require_once $_SERVER['DOCUMENT_ROOT'] . '/system/includes/side-menu.php'; ?>
		<?php require_once $_SERVER['DOCUMENT_ROOT'] . '/system/includes/main-header.php'; ?>
		<?php require_once $_SERVER['DOCUMENT_ROOT'] . '/system/includes/mobile-header.php'; ?>
		<!-- Main Content-->
		<div class="main-content side-content pt-0">
			<div class="container-fluid">
				<div class="inner-body">
					<!-- Row -->
					<div class="row row-sm">
						<div class="col-lg-12">
							<div class="card custom-card overflow-hidden mt-lg-4">
								<div class="card-body">
									<div>
										<h6 class="main-content-label mb-1"><?= $lingua['gerenciamento-reinstalar-cms-texto1']; ?></h6>
										<p class="text-muted card-sub-title"><?= $lingua['gerenciamento-reinstalar-cms-texto2']; ?></p>
									</div>
									<?php

									if (isset($_POST['reinstalar']) && PHBPermissoes::Check("reinstalacao_cms")) {

										$pegaCms = $dbp->prepare("SELECT * FROM cms WHERE id = :id");
										$pegaCms->bindValue(":id", $_POST['cms']);
										$pegaCms->execute();


										if ($pegaCms->rowCount() > 0) {
											$cms = $pegaCms->fetch();

											if ($myServer['plano'] >= $cms['plano_minimo']) {

												if($cms['tipo'] == "brain"){
												/// Reinstala CMS
												PHBTools::recriarPublicHtmlSSH($_SESSION['id_painel']);
												PHBTools::enviarArquivoSSH($_SESSION['id_painel'], $_SERVER['DOCUMENT_ROOT'] . '/system/cms/' . $cms['nome_arquivo'], "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/cms.tar");
												PHBTools::descompactarTarSSH($_SESSION['id_painel'], "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/cms.tar", "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/");
												PHBTools::apagarArquivoSSH($_SESSION['id_painel'], "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/cms.tar");
												PHBCmsConfig::configuraBrainCmsDbSSH($_SESSION['id_painel']);

												/// Instala HK
												PHBTools::criarPastaSSH($_SESSION['id_painel'], "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/adminpan/");
												PHBTools::enviarArquivoSSH($_SESSION['id_painel'], $_SERVER['DOCUMENT_ROOT'] . '/system/cms/hk.tar', "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/hk.tar");
												PHBTools::descompactarTarSSH($_SESSION['id_painel'], "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/hk.tar", "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/adminpan/");
												PHBTools::apagarArquivoSSH($_SESSION['id_painel'], "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/hk.tar");

												} else if($cms['tipo'] == "cosmic"){
													PHBTools::recriarPublicHtmlSSH($_SESSION['id_painel']);
													PHBTools::enviarArquivoSSH($_SESSION['id_painel'], $_SERVER['DOCUMENT_ROOT'] . '/system/cms/' . $cms['nome_arquivo'], "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/cms.tar");
													PHBTools::descompactarTarSSH($_SESSION['id_painel'], "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/cms.tar", "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/");
													PHBTools::apagarArquivoSSH($_SESSION['id_painel'], "/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/cms.tar");
													PHBCmsConfig::configurarCosmicSSH($_SESSION['id_painel']);

													$conexao = ssh2_connect($config['VestaServerIP'], $config['VestaServerSSHPort']);
													if (ssh2_auth_password($conexao, $myServer['usuario'], $myServer['senha'])) {
														ssh2_exec($conexao, "cd \"/home/" . $myServer['usuario'] . "/web/" . $myServer['hotel_url'] . "/public_html/\" && composer update");
													}
													
												}

												/// Log
												PHBLogger::AddLog($lingua['gerenciamento-reinstalar-cms-log']);

												PHBTools::atualizaQualCms($_SESSION['id_painel']);

												echo '<div class="alert alert-solid-success" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-sucesso'] . '</strong> ' . $lingua['gerenciamento-reinstalar-cms-sucesso'] . '</div>';
											} else {
												echo '<div class="alert alert-solid-danger" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-erro'] . '</strong> ' . $lingua['gerenciamento-reinstalar-cms-erro-plano'] . '</div>';
											}
										} else {
											echo '<div class="alert alert-solid-danger" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-erro'] . '</strong> CMS inexistente.</div>';
										}
									}
									?>

									<form method="post">
										<Style>
											.image_picker_image {
												max-width: 400px;
												max-height: 200px;

											}
										</style>
										<center>

											<div class="well well-lg">
												<div id="imagem_cms" style="display:none">
													<img draggable="false" id="imagem1" width="310" style="border-radius: 5px;">
													<img draggable="false" id="imagem2" width="310" style="border-radius: 5px;">
													<img draggable="false" id="imagem3" width="310" style="border-radius: 5px;">
												</div>
											</div>
											<br><br>
											<select class="form-control" id="cms" name="cms" style="width: 18%" onchange="alteraDivR()">
												<?php
												$pegaCms = $dbp->prepare("SELECT * FROM cms ORDER BY id DESC");
												$pegaCms->execute();
												while ($cms = $pegaCms->fetch()) {
													if ($cms['plano_minimo'] > $myServer['plano']) {
														$disabled = "disabled";
														$pn = " - ".$lingua['reinstalar-cms-plano-minimo']." " . $cms['plano_minimo'];
													} else {
														$disabled = "";
														$pn = "";
													}
													echo '<option value ="' . $cms['id'] . '" ' . $disabled . '>' . $cms['nome'] . $pn . '</option>';
												}
												?>
											</select>

										</center>

										<button name="reinstalar" class="btn ripple btn-primary" style="float: right;margin-top: 15px;"><?= $lingua['gerenciamento-reinstalar-cms-botao']; ?></button>

									</form>

								</div>
							</div>
						</div>
					</div>
					<!-- End Row -->
				</div>
			</div>
		</div>
		<!-- End Main Content-->
		<?php require_once $_SERVER['DOCUMENT_ROOT'] . '/system/includes/footer.php'; ?>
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
	<!-- Internal Data Table js -->
	<script src="/assets/plugins/datatable/jquery.dataTables.min.js"></script>
	<script src="/assets/plugins/datatable/dataTables.bootstrap4.min.js"></script>
	<script src="/assets/plugins/datatable/dataTables.responsive.min.js"></script>
	<script src="/assets/plugins/datatable/fileexport/dataTables.buttons.min.js"></script>
	<script src="/assets/plugins/imagepicker/image-picker.min.js"></script>
	<script src="/assets/js/table-data.js"></script>
	<script type="text/javascript">
		function alteraDivR() {
			var e = document.getElementById("cms");
			switch (e.value) {
				<?php
				$getArtdicles = $dbp->prepare("SELECT print1,print2,print3,id FROM cms ORDER BY id");
				$getArtdicles->execute();
				while ($dnews = $getArtdicles->fetch()) {
					echo "case '" . $dnews['id'] . "':";
					echo "\n";
					echo "$('#imagem1').attr('src', '" . $dnews['print1'] . "');";
					echo "\n";
					echo "$('#imagem2').attr('src', '" . $dnews['print2'] . "');";
					echo "\n";
					echo "$('#imagem3').attr('src', '" . $dnews['print3'] . "');";
					echo "\n";
					echo "break;";
					echo "\n";
				} ?>
				default:
					console.log('Erro');
			}
			$("#imagem_cms").css("display", '');
		}
		window.onload = function() {
			alteraDivR();
		}
	</script>
</body>

</html>