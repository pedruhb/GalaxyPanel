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
					<div class="row row-sm">
						<div class="col-lg-12 mt-xl-4">
							<div class="card custom-card overflow-hidden">
								<div class="card-body">
									<div>
										<h6 class="main-content-label mb-1">Hotéis hospedados</h6>
										<p class="text-muted card-sub-title">Veja abaixo os hotéis hospedados no servidor.</p>
									</div>
									<div class="table-responsive">
										<?php
										if (isset($_POST['suspender'])) {
											if (PHBVestaCP::suspenderConta($_POST['suspender'])) {

												echo '<div class="alert alert-solid-success mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-sucesso'] . '</strong> O hotel foi suspenso!
												</div>';

												$updateServer = $dbp->prepare("UPDATE servidores SET bloqueado = 'sim' WHERE id = :id;");
												$updateServer->bindValue(":id", $_POST['suspender']);
												$updateServer->execute();

												PHBLogger::AddAdminLog("Suspendeu o hotel " . $_POST['suspender']);
											} else {
												echo '<div class="alert alert-solid-danger mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-erro'] . '</strong> Erro ao suspender hotel
												</div>';
											}
										}

										if (isset($_POST['ativar'])) {
											if (PHBVestaCP::reativarConta($_POST['ativar'])) {

												echo '<div class="alert alert-solid-success mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-sucesso'] . '</strong> O hotel foi ativo!
												</div>';

												$updateServer = $dbp->prepare("UPDATE servidores SET bloqueado = 'nao' WHERE id = :id;");
												$updateServer->bindValue(":id", $_POST['ativar']);
												$updateServer->execute();

												PHBLogger::AddAdminLog("Reativou o hotel " . $_POST['ativar']);
											} else {
												echo '<div class="alert alert-solid-danger mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-erro'] . '</strong> Erro ao reativar hotel
												</div>';
											}
										}

										if (isset($_POST['apagar'])) {

											PHBSocket::SendMessageToHotel(json_encode(['key' => 'serverinfo', 'data' => ['' => '']]), $_POST['apagar']);

											$deletaLogs = $dbp->prepare("DELETE FROM logs WHERE servidor = :id;");
											$deletaLogs->bindValue(":id", $_POST['apagar']);
											$deletaLogs->execute();

											$deletaEmblemas = $dbp->prepare("DELETE FROM emblemas WHERE habbo_id = :id;");
											$deletaEmblemas->bindValue(":id", $_POST['apagar']);
											$deletaEmblemas->execute();

											PHBVestaCP::removerConta($_POST['apagar']);

											PHBEmulador::apagarEmulador($_POST['apagar']);

											PHBLogger::AddAdminLog("Apagou o hotel " . $_POST['apagar']);

											echo '<div class="alert alert-solid-success mg-b-0" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>' . $lingua['generico-sucesso'] . '</strong> O hotel foi apagado!
												</div>';

											$deleteServer = $dbp->prepare("DELETE FROM servidores WHERE id = :id;");
											$deleteServer->bindValue(":id", $_POST['apagar']);
											$deleteServer->execute();
										}
										?>
										<table class="table" id="example1">
											<thead>
												<tr>
													<th>Usuário</th>
													<th>Email cliente</th>
													<th>URL</th>
													<th>Porta TCP</th>
													<th>Porta MUS</th>
													<th>Porta Nitro</th>
													<th>Bloqueado</th>
													<th>Suspender</th>
													<th>Apagar</th>
												</tr>
											</thead>
											<tbody>
												<?php
												$obtemTextos = $dbp->prepare("SELECT * FROM servidores ORDER BY id DESC;");
												$obtemTextos->execute();
												while ($hotel = $obtemTextos->fetch()) {
												?> <tr>
														<td class="text-primary"><?= $hotel['usuario']; ?></td>
														<td class="text-primary"><?= $hotel['cliente_email']; ?></td>
														<td class="text-primary"><?= $hotel['hotel_url']; ?></td>
														<td class="text-primary"><?= $hotel['porta_tcp']; ?></td>
														<td class="text-primary"><?= $hotel['porta_mus']; ?></td>
														<td class="text-primary"><?= $hotel['porta_nitro']; ?></td>
														<td class="text-primary"><?= $hotel['bloqueado']; ?></td>
														<?php if ($hotel['bloqueado'] == "nao") { ?>
															<td class="text-primary">
																<form method="post">
																	<input type="hidden" name="suspender" value="<?= $hotel['id']; ?>">
																	<input type="submit" style="background-color: transparent!important;border: none;padding: 0!important;color: #9B92FD;cursor: pointer;box-sizing: border-box;" value='Suspender'>
																</form>
															</td>
														<?php } else if ($hotel['bloqueado'] == "sim") { ?>
															<td class="text-primary">
																<form method="post">
																	<input type="hidden" name="ativar" value="<?= $hotel['id']; ?>">
																	<input type="submit" style="background-color: transparent!important;border: none;padding: 0!important;color: #9B92FD;cursor: pointer;box-sizing: border-box;" value='Ativar'>
																</form>
															</td>
														<?php } ?>
														<td class="text-primary">
															<form method="post">
																<input type="hidden" name="apagar" value="<?= $hotel['id']; ?>">
																<input type="submit" style="background-color: transparent!important;border: none;padding: 0!important;color: #9B92FD;cursor: pointer;box-sizing: border-box;" value='Apagar'>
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