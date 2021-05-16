<?php
include_once $_SERVER['DOCUMENT_ROOT'] . '/system/global.php';
if (!isset($_SESSION['id_painel'])) {
	header("Location: /index");
	die();
}
if (!PHBPermissoes::Check("gerenciamento_dns")) {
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
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['gerenciamento-dns-titulo']; ?></title>
	<meta name="author" content="PHB">
	<meta name="keywords" content="<?= $config['WebsiteKeywords']; ?> ">
	<!-- Favicon -->
	<link rel="icon" href="<?= $config['Favicon']; ?>" type="image/x-icon" />
	<!-- Title -->
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['gerenciamento-dns-titulo']; ?></title>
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
	<link href="/assets/plugins/datatable/dataTables.bootstrap4.min.css" rel="stylesheet" />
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
						<div class="col-lg-12 mt-xl-4">
							<div class="card custom-card overflow-hidden">
								<div class="card-body">
									<button type="button" class="btn btn-primary my-2 btn-icon-text" style="float: right;" onclick="location.href='/gerenciamento-dominios-dns-adicionar/<?= PHBTools::limpardominio($_GET['dominio']); ?>'"><i class="fa fa-plus" aria-hidden="true"></i> <?= $lingua['gerenciamento-dns-adicionar']; ?></button>
									<form method="post"><button type="submit" name="recriar_dns" class="btn btn-primary my-2 btn-icon-text" style="float: right;margin-right: 10px;"><i class="fa fa-refresh" aria-hidden="true"></i> <?= $lingua['gerenciamento-dns-recriardns']; ?></button></form>
									<div>
										<h6 class="main-content-label mb-1"><?= $lingua['gerenciamento-dns-texto1']; ?></h6>
										<p class="text-muted card-sub-title"><?= $lingua['gerenciamento-dns-texto2']; ?></p>
									</div>
									<br>
									<?php
									if (isset($_POST['recriar_dns'])) {
										PHBVestaCP::apagarDominioDns($_SESSION['id_painel'], PHBTools::limpardominio($_GET['dominio']));
										PHBVestaCP::criarDominioDns($_SESSION['id_painel'], PHBTools::limpardominio($_GET['dominio']));
										PHBLogger::AddLog($lingua['gerenciamento-dns-recriar-log'] . PHBTools::limpardominio($_GET['dominio']));
										echo '<div class="alert alert-solid-success" role="alert">
													<button aria-label="Close" class="close" data-dismiss="alert" type="button">
													<span aria-hidden="true">&times;</span></button>
													<strong>' . $lingua['generico-sucesso'] . '</strong> ' . $lingua['gerenciamento-dns-recriar-sucesso'] . '</div>';
									}

									if (isset($_POST['remover_dns'])) {
										if (PHBVestaCP::removerDnsDominio($_SESSION['id_painel'], PHBTools::limpardominio($_GET['dominio']), $_POST['remover_dns'])) {
											PHBLogger::AddLog($lingua['gerenciamento-dns-remover-log']);
											echo '<div class="alert alert-solid-success" role="alert">
													<button aria-label="Close" class="close" data-dismiss="alert" type="button">
													<span aria-hidden="true">&times;</span></button>
													<strong>' . $lingua['generico-sucesso'] . '</strong> ' . $lingua['gerenciamento-dns-remover-sucesso'] . '</div>';
										} else {
											echo '<div class="alert alert-solid-danger" role="alert">
													<button aria-label="Close" class="close" data-dismiss="alert" type="button">
													<span aria-hidden="true">&times;</span></button>
													<strong>' . $lingua['generico-erro'] . '</strong> ' . $lingua['gerenciamento-dns-remover-erro'] . '</div>';
										}
									}

									?>
									<div class="table-responsive">
										<table class="table" id="example1">
											<thead>
												<tr>
													<th class="wd-25p"><?= $lingua['gerenciamento-dns-type']; ?></th>
													<th class="wd-5p"><?= $lingua['gerenciamento-dns-prioridade']; ?></th>
													<th class="wd-15p"><?= $lingua['gerenciamento-dns-valor']; ?></th>
													<th class="wd-15p"><?= $lingua['gerenciamento-dns-registro']; ?></th>
													<th class="wd-15p"><?= $lingua['gerenciamento-dns-data']; ?></th>
													<th class="wd-15p"></th>
												</tr>
											</thead>
											<tbody>
												<?php
												$json = json_decode(PHBVestaCP::obtemDominioDns($_SESSION['id_painel'], $_GET['dominio']));
												foreach ($json as $dominio => $valor) {
												?>
													<tr>
														<td class="text-primary"><?= $valor->TYPE; ?></td>
														<td class="text-primary"><?= $valor->PRIORITY; ?></td>
														<td class="text-primary"><?= $valor->RECORD; ?></td>
														<td class="text-primary"><?= $valor->VALUE; ?></td>
														<td class="text-primary"><?= $valor->DATE; ?> <?= $valor->TIME; ?></td>

														<td class="text-primary">
															<form method="post">
																<input type="hidden" name="remover_dns" value="<?= $valor->ID; ?>">
																<input type="submit" style="background-color: transparent!important;border: none;padding: 0!important;color: #9B92FD;cursor: pointer;box-sizing: border-box;" value='<?= $lingua['gerenciamento-dns-remover']; ?>'>
															</form>
														</td>

													</tr>
												<?php } ?>
											</tbody>
										</table>
									</div>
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
	<script src="/assets/js/table-data.js"></script>
</body>

</html>