<?php
include_once $_SERVER['DOCUMENT_ROOT'] . '/system/global.php';
if (!isset($_SESSION['id_painel'])) {
	header("Location: /index");
	die();
}
if (!PHBPermissoes::Check("gerenciamento_backups")) {
	header("Location: /index");
	die();
}

if (isset($_POST['baixar_backup']) && PHBPermissoes::Check("gerenciamento_backups")) {
	@mkdir($_SERVER['DOCUMENT_ROOT'] . '/system/temp/');
	PHBTools::receberArquivosSSH("/backup/" . $_POST['baixar_backup'], $_SERVER['DOCUMENT_ROOT'] . '/system/temp/' . $_POST['baixar_backup']);
	//PHBTools::downloadLocalFile($_SERVER['DOCUMENT_ROOT'] . '/system/temp/' . $_POST['baixar_backup']);
	header("Location: /system/temp/download.php?file=".$_POST['baixar_backup']);
	
}
?>
<!DOCTYPE html>
<html lang="en">
<meta http-equiv="content-type" content="text/html;charset=UTF-8" />

<head>
	<meta charset="utf-8">
	<meta content="width=device-width, initial-scale=1, shrink-to-fit=no" name="viewport">
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['gerenciamento-backups-titulo']; ?></title>
	<meta name="author" content="PHB">
	<meta name="keywords" content="<?= $config['WebsiteKeywords']; ?> ">
	<!-- Favicon -->
	<link rel="icon" href="<?= $config['Favicon']; ?>" type="image/x-icon" />
	<!-- Title -->
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['gerenciamento-backups-titulo']; ?></title>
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
									<div>
										<h6 class="main-content-label mb-1"><?= $lingua['gerenciamento-backups-texto1']; ?></h6>
										<p class="text-muted card-sub-title"><?= $lingua['gerenciamento-backups-texto2']; ?></p>
									</div>
									<div class="table-responsive">
										<?php
										if (isset($_POST['restaurar_backup']) && PHBPermissoes::Check("gerenciamento_backups")) {
											if(PHBVestaCP::restaurarBackup($_SESSION['id_painel'], $_POST['restaurar_backup'])){
												echo "OK";
											} else {
												echo "ERRO";
											}
										}
										?>
										<table class="table" id="example1">
											<thead>
												<tr>
													<th class="wd-25p"><?= $lingua['gerenciamento-backups-nome']; ?></th>
													<th class="wd-25p"><?= $lingua['gerenciamento-backups-data']; ?></th>
													<th class="wd-15p"><?= $lingua['gerenciamento-backups-hora']; ?></th>
													<th class="wd-15p"><?= $lingua['gerenciamento-backups-tamanho']; ?></th>
													<th class="wd-15p"></th>
													<th class="wd-15p"></th>
												</tr>
											</thead>
											<tbody>
												<?php
												$json = json_decode(PHBVestaCP::obtemBackups($_SESSION['id_painel']));
												foreach ($json as $backup => $valor) {
												?>
													<tr>
														<td class="text-primary"><?= $backup; ?></td>
														<td class="text-primary"><?= $valor->DATE; ?></td>
														<td class="text-primary"><?= $valor->TIME; ?></td>
														<td class="text-primary"><?= $valor->SIZE; ?>MB</td>
														<td class="text-primary">
															<form method="post">
																<input type="hidden" name="baixar_backup" value="<?= $backup; ?>">
																<input type="submit" style="background-color: transparent!important;border: none;padding: 0!important;color: #9B92FD;cursor: pointer;box-sizing: border-box;" value='<?= $lingua['gerenciamento-backups-baixar']; ?>'>
															</form>
														</td>
														<td class="text-primary">
															<form method="post">
																<input type="hidden" name="restaurar_backup" value="<?= $backup; ?>">
																<input type="submit" style="background-color: transparent!important;border: none;padding: 0!important;color: #9B92FD;cursor: pointer;box-sizing: border-box;" value='<?= $lingua['gerenciamento-backups-restaurar']; ?>'>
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