<?php
include_once $_SERVER['DOCUMENT_ROOT'] . '/system/global.php';
if (!isset($_SESSION['id_painel'])) {
	header("Location: /index");
	die();
}
if (!PHBPermissoes::Check("noticia_editar")) {
	header("Location: /index");
	die();
}
if (!isset($_GET['id_noticia'])) {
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
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['noticia-editar-titulo']; ?></title>
	<meta name="author" content="PHB">
	<meta name="keywords" content="<?= $config['WebsiteKeywords']; ?> ">
	<!-- Favicon -->
	<link rel="icon" href="<?= $config['Favicon']; ?>" type="image/x-icon" />
	<!-- Title -->
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['noticia-editar-titulo']; ?></title>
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
	<!-- Internal Datetimepicker-slider css -->
	<link href="/assets/plugins/amazeui-datetimepicker/css/amazeui.datetimepicker.css" rel="stylesheet">
	<?php
	if ($config['TemaHK'] == "dark") {
		$skin_ck = "moono-dark";
		echo "<style>.datetimepicker .datetimepicker-days table thead tr:last-child th {color: #3c4858;}.dark-theme .datetimepicker table th.prev, .dark-theme .datetimepicker table th.next, .dark-theme .datetimepicker table th.switch {background-color: #0e0e23;color: #334151;}.datetimepicker table td {background: #0e0e23;}.datetimepicker table th.dow {background: #0e0e23;}</style>";
	} else {
		$skin_ck = "moono-lisa";
	}
	?>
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
					<div class="row row-sm mt-xl-4">
						<div class="col-lg-12 col-md-12">
							<div class="card custom-card">
								<div class="card-body">
									<div>
										<h6 class="main-content-label mb-1"><?= $lingua['noticia-editar-texto1']; ?></h6>
										<p class="text-muted card-sub-title"><?= $lingua['noticia-editar-texto2']; ?></p>
									</div>
									<?php
									if (isset($_POST['postar-noticia']) && PHBPermissoes::Check("noticia_editar")) {

										if (isset($_GET['id_noticia']) && isset($_POST['titulo']) && isset($_POST['subtitulo']) && isset($_POST['link_imagem']) && isset($_POST['conteudo']) && isset($_POST['tipo']) && $_POST['titulo'] != "" && $_POST['subtitulo'] != "" && $_POST['link_imagem'] != "" && $_POST['conteudo'] != "" && $_POST['tipo'] != "" && $_GET['id_noticia'] != "") {

											$postarNoticia = $db->prepare("UPDATE `phb_hk_news` SET `title`= :titulo, `image`= :imagem, `shortstory`= :subtitulo, `longstory`= :noticia, `tipo`= :tipo WHERE `id`= :id");
											$postarNoticia->bindValue(':titulo', $_POST['titulo']);
											$postarNoticia->bindValue(':subtitulo', $_POST['subtitulo']);
											$postarNoticia->bindValue(':imagem', $_POST['link_imagem']);
											$postarNoticia->bindValue(':noticia', $_POST['conteudo']);
											$postarNoticia->bindValue(':tipo', $_POST['tipo']);
											$postarNoticia->bindValue(':id', $_GET['id_noticia']);
											$postarNoticia->execute();

											$deletaPromocao = $db->prepare("DELETE FROM `phb_hk_promocoes` WHERE `news_id`= :new_id");
											$deletaPromocao->bindValue(':new_id', $_GET['id_noticia']);
											$deletaPromocao->execute();

											if ($_POST['tipo'] == "promocao") {
												$inicio_timestamp = date_format(date_create_from_format('d/m/Y H:i:s', $_POST['inicio_promocao']), 'U');
												$fim_timestamp = date_format(date_create_from_format('d/m/Y H:i:s', $_POST['fim_promocao']), 'U');
												$postarPromocao = $db->prepare("INSERT INTO `phb_hk_promocoes` (`news_id`, `timestamp_inicio`, `timestamp_fim`) VALUES (:new_id, :inicio, :fim);");
												$postarPromocao->bindValue(':new_id', $_GET['id_noticia']);
												$postarPromocao->bindValue(':inicio', $inicio_timestamp);
												$postarPromocao->bindValue(':fim', $fim_timestamp);
												$postarPromocao->execute();
											}

											PHBLogger::AddLog($lingua['noticia-editar-log'] . " \"" . $_POST['titulo'] . "\" (" . $_GET['id_noticia'] . ").");

											echo '<div class="alert alert-solid-success" role="alert">
											<button aria-label="Close" class="close" data-dismiss="alert" type="button">
											<span aria-hidden="true">&times;</span></button>
											<strong>' . $lingua['generico-sucesso'] . '</strong> ' . $lingua['noticia-editar-sucesso'] . '</div>';
										} else {
											echo '<div class="alert alert-solid-danger" role="alert">
											<button aria-label="Close" class="close" data-dismiss="alert" type="button">
											<span aria-hidden="true">&times;</span></button>
											<strong>' . $lingua['generico-erro'] . '</strong> ' . $lingua['noticia-editar-erro'] . '</div>';
										}
									}

									/// Obtem dados da notícia
									$pegaNoticia = $db->prepare("SELECT * FROM phb_hk_news WHERE id = :id");
									$pegaNoticia->bindValue(":id", $_GET['id_noticia']);
									$pegaNoticia->execute();
									$noticia = $pegaNoticia->fetch();

									if ($noticia['tipo'] == "promocao") {
										$pegaPromocao = $db->prepare("SELECT * FROM phb_hk_promocoes WHERE news_id = :id");
										$pegaPromocao->bindValue(":id", $_GET['id_noticia']);
										$pegaPromocao->execute();
										$promocao = $pegaPromocao->fetch();
									}

									?>
									<form method="post">
										<div class="row row-sm">

											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10"><?= $lingua['noticia-editar-titulo']; ?></p>
													<input type="text" class="form-control" name="titulo" placeholder="<?= $lingua['noticia-editar-titulo-placeholder']; ?>" value="<?= $noticia['title']; ?>">
												</div>
											</div>
											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10"><?= $lingua['noticia-editar-subtitulo']; ?></p>
													<input type="text" class="form-control" name="subtitulo" placeholder="<?= $lingua['noticia-editar-subtitulo-placeholder']; ?>" value="<?= $noticia['shortstory']; ?>">
												</div>
											</div>
											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10"><?= $lingua['noticia-editar-link-imagem']; ?></p>
													<input type="text" class="form-control" name="link_imagem" placeholder="<?= $lingua['noticia-editar-link-imagem-placeholder']; ?>" value="<?= $noticia['image']; ?>">
												</div>
											</div>
											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10"><?= $lingua['noticia-editar-tipo']; ?></p>
													<select class="form-control" name="tipo" id="tipo">
														<option value="noticia" <?php if ($noticia['tipo'] == "noticia") echo "selected"; ?>><?= $lingua['noticia-editar-tipo-noticia']; ?></option>
														<option value="promocao" <?php if ($noticia['tipo'] == "promocao") echo "selected"; ?>><?= $lingua['noticia-editar-tipo-promocao']; ?></option>
													</select>
												</div>
											</div>
											<div class="col-md-6" id="iniciopromocao" <?php if ($noticia['tipo'] == "noticia") echo "style=\"display:none\""; ?>>
												<div class="form-group">
													<p class="mg-b-10"><?= $lingua['noticia-editar-promocao-inicio']; ?></p>
													<input type="text" class="form-control" name="inicio_promocao" placeholder="<?= $lingua['noticia-editar-promocao-inicio-placeholder']; ?>" id="datetimepicker" value="<?php if ($noticia['tipo'] == "promocao") echo date('d/m/Y H:i:s', $promocao['timestamp_inicio']); ?>">
												</div>
											</div>
											<div class="col-md-6" id="fimpromocao" <?php if ($noticia['tipo'] == "noticia") echo "style=\"display:none\""; ?>>
												<div class="form-group">
													<p class="mg-b-10"><?= $lingua['noticia-editar-promocao-fim']; ?></p>
													<input type="text" class="form-control" name="fim_promocao" placeholder="<?= $lingua['noticia-editar-promocao-fim-placeholder']; ?>" id="datetimepicker2" value="<?php if ($noticia['tipo'] == "promocao") echo date('d/m/Y H:i:s', $promocao['timestamp_fim']); ?>">
												</div>
											</div>
											<div class="col-md-12 ">
												<div class="form-group mb-0">
													<p class="mg-b-10"><?= $lingua['noticia-editar-conteudo']; ?></p>
													<textarea class="form-control" name="conteudo" rows="4" id="ckeditor"><?= $noticia['longstory']; ?></textarea>
												</div>
											</div>
										</div>
										<button type="submit" class="btn ripple btn-primary" name="postar-noticia" style="float: right;margin-top: 15px;"><?= $lingua['noticia-editar-postar']; ?></button>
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
	<script type="text/javascript">
		document.getElementById('tipo').addEventListener("change", function() {
			var opcao = document.getElementById('tipo');
			if (opcao.value == "noticia") {
				document.getElementById('iniciopromocao').style.display = 'none';
				document.getElementById('fimpromocao').style.display = 'none';
			} else if (opcao.value == "promocao") {
				document.getElementById('iniciopromocao').style.display = '';
				document.getElementById('fimpromocao').style.display = '';
			}
		});
	</script>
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
	<!-- Internal Dashboard js-->
	<script src="/assets/js/index.js"></script>
	<!-- Internal jquery-simple-datetimepicker js -->
	<script src="/assets/plugins/amazeui-datetimepicker/js/amazeui.datetimepicker.min.js"></script>
	<!-- CK Editor -->
	<script src="/assets/plugins/ckeditor/ckeditor.js"></script>
	<script>
		CKEDITOR.replace('ckeditor');
		CKEDITOR.config.skin = "<?= $skin_ck; ?>";
		$(function() {
			$('#datetimepicker').datetimepicker({
				format: 'dd/mm/yyyy hh:ii:ss',
				autoclose: true
			});
			$('#datetimepicker2').datetimepicker({
				format: 'dd/mm/yyyy hh:ii:ss',
				autoclose: true
			});
		});
	</script>
</body>

</html>