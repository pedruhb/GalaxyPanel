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
					<!--Row-->
					<div class="row row-sm">
						<div class="col-sm-12 col-lg-12 col-xl-8 mt-xl-4">
							<!--Row-->
							<?php
							$countAtivos = $dbp->prepare("SELECT id FROM servidores WHERE bloqueado = 'nao';");
							$countAtivos->execute();
							$ativos = $countAtivos->rowCount();

							$countDesativos = $dbp->prepare("SELECT id FROM servidores WHERE bloqueado = 'sim';");
							$countDesativos->execute();
							$desativos = $countDesativos->rowCount();

							$countemblemas = $dbp->prepare("SELECT id FROM emblemas");
							$countemblemas->execute();
							$emblemas = $countemblemas->rowCount();
							?>
							<div class="row row-sm">
								<div class="col-sm-12 col-md-6 col-lg-6 col-xl-4">
									<div class="card custom-card">
										<div class="card-body">
											<div class="card-item">
												<div class="card-item-icon card-icon">
													<i class="fas fa-users" style="color: #9b92ff;"></i>
												</div>
												<div class="card-item-title mb-2">
													<label class="main-content-label tx-13 font-weight-bold mb-1">Hotéis Ativos</label>
												</div>
												<div class="card-item-body">
													<div class="card-item-stat">
														<h4 class="font-weight-bold"><?= $ativos; ?></h4>
														<small></small>
													</div>
												</div>
											</div>
										</div>
									</div>
								</div>
								<div class="col-sm-12 col-md-6 col-lg-6 col-xl-4">
									<div class="card custom-card">
										<div class="card-body">
											<div class="card-item">
												<div class="card-item-icon card-icon">
													<i class="fa fa-bed" style="color: #9b92ff;"></i>
												</div>
												<div class="card-item-title mb-2">
													<label class="main-content-label tx-13 font-weight-bold mb-1">Hotéis suspensos</label>
												</div>
												<div class="card-item-body">
													<div class="card-item-stat">
														<h4 class="font-weight-bold"><?= $desativos; ?></h4>
														<small></small>
													</div>
												</div>
											</div>
										</div>
									</div>
								</div>
								<div class="col-sm-12 col-md-12 col-lg-12 col-xl-4">
									<div class="card custom-card">
										<div class="card-body">
											<div class="card-item">
												<div class="card-item-icon card-icon">
													<i class="fa fa-smile-o" style="color: #9b92ff;"></i>
												</div>
												<div class="card-item-title  mb-2">
													<label class="main-content-label tx-13 font-weight-bold mb-1">Emblemas Hospedados</label>
												</div>
												<div class="card-item-body">
													<div class="card-item-stat">
														<h4 class="font-weight-bold"><?= $emblemas;?></h4>
														<small></small>
													</div>
												</div>
											</div>
										</div>
									</div>
								</div>
							</div>
							<!--End row-->
							<div class="col-lg-12">
								<div class="card custom-card mg-b-20">
									<div class="card-body">
										<div class="card-header border-bottom-0 pt-0 pl-0 pr-0 d-flex">
											<div>
												<label class="main-content-label mb-2">Últimos hotéis criados</label> <span class="d-block tx-12 mb-3 text-muted">Veja abaixo os últimos hotéis criados.</span>
											</div>
										</div>
										<div class="table-responsive tasks">
											<table class="table card-table table-vcenter text-nowrap mb-0  border">
												<thead>
													<tr>
														<th class="wd-lg-10p">Usuário</th>
														<th class="wd-lg-20p">Hotel</th>
														<th class="wd-lg-20p">URL</th>
														<th class="wd-lg-20p">Email cliente</th>
														<th class="wd-lg-20p">Criação</th>
													</tr>
												</thead>
												<tbody>
													<?php
													$getBans = $dbp->prepare("SELECT * FROM servidores ORDER BY id DESC");
													$getBans->execute();
													while ($bans = $getBans->fetch()) {


													?>
														<tr>
															<td class="text-primary"><?= $bans['usuario']; ?></td>
															<td class="text-primary"><?= $bans['hotel_nome']; ?></td>
															<td class="text-primary"><?= $bans['hotel_url']; ?></td>
															<td class="text-primary"><?= $bans['cliente_email']; ?></td>
															<td class="text-primary"><?= date("d/m/y H:i:s", $bans['data_criacao']); ?></td>
														</tr>
													<?php } ?>
												</tbody>
											</table>
										</div>
									</div>
								</div>
							</div><!-- col end -->
						</div><!-- Row end -->

						<div class="col-sm-12 col-lg-12 col-xl-4 mt-xl-4">
							<div class="card custom-card card-dashboard-calendar pb-0">
								<label class="main-content-label mb-2 pt-1">Últimos Log's</label>
								<span class="d-block tx-12 mb-2 text-muted">Últimas interações do Painel</span>
								<table class="table table-hover m-b-0 transcations mt-2">
									<tbody>
										<?php
										$pegarChatlog = $dbp->prepare("SELECT logs.*, servidores.usuario FROM servidores,logs WHERE servidores.id = logs.servidor ORDER BY logs.id DESC LIMIT 16 ");
										$pegarChatlog->execute();
										while ($msg = $pegarChatlog->fetch()) {
										?>
											<tr>
												<!--<td class="wd-5p">
											<div class="main-img-user avatar-md">
												<img style="margin-top: -24px;height: 300%;" alt="avatar" class="rounded-circle mr-3" src="">
											</div>
										</td>-->
												<td>
													<div class="d-flex align-middle ml-3">
														<div class="d-inline-block">
															<h6 class="mb-1"><?= $msg['usuario']; ?></h6>
															<p class="mb-0 tx-13 text-muted"><?= mb_strimwidth(($msg['log']), 0, 40, "..."); ?></p>
														</div>
													</div>
												</td>
												<td class="text-right">
													<div class="d-inline-block">
														<p class="mb-0 tx-11 text-muted"><?= date("d/m/y \á\s H:i:s", $msg['data']); ?></p>
													</div>
												</td>
											</tr>
										<?php } ?>

									</tbody>
								</table>
							</div>
						</div><!-- col end -->
					</div><!-- Row end -->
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