<?php
include_once $_SERVER['DOCUMENT_ROOT'] . '/system/global.php';
if (!isset($_SESSION['id_painel'])) {
	header("Location: /index");
	die();
}
if (!PHBPermissoes::Check("gerenciamento_permissoes")) {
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
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['gerenciamento-permissoes-titulo']; ?></title>
	<meta name="author" content="PHB">
	<meta name="keywords" content="<?= $config['WebsiteKeywords']; ?> ">
	<!-- Favicon -->
	<link rel="icon" href="<?= $config['Favicon']; ?>" type="image/x-icon" />
	<!-- Title -->
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['gerenciamento-permissoes-titulo']; ?></title>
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
								<form method="post"><button type="submit" name="nova_permissao" class="btn btn-primary my-2 btn-icon-text" style="float: right;"><i class="fa fa-plus" aria-hidden="true"></i> Criar Permissão</button></form>
									<div>
										<h6 class="main-content-label mb-1"><?= $lingua['gerenciamento-permissoes-titulo']; ?></h6>
										<p class="text-muted card-sub-title"><?= $lingua['gerenciamento-permissoes-texto2']; ?></p>
									</div>
									<div class="table-responsive">

									<?php
										if (isset($_POST['permissao_id'])) {

											$apagaTexto = $db->prepare("DELETE FROM permissions WHERE id = ?");
											$apagaTexto->bindValue(1, $_POST['permissao_id']);
											$apagaTexto->execute();

											PHBLogger::AddLog("Apagou a permissão ".$_POST['permissao_id']);

											echo '<div class="alert alert-solid-success" role="alert">
											<button aria-label="Close" class="close" data-dismiss="alert" type="button">
											<span aria-hidden="true">&times;</span></button>
											<strong>'.$lingua['generico-sucesso'].'</strong> A permissão foi apagada com sucesso.</div>';
										}

										if (isset($_POST['nova_permissao'])) {

											$criaPermissao = $db->prepare("INSERT INTO `permissions` (`rank_name`, `prefix`, `prefix_color`) VALUES ('new permission', ' ', ' ');");
											$criaPermissao->execute();
											$permissionId = $db->lastInsertId();
											$editaPermissao = $db->prepare("UPDATE `permissions` SET rank_name = ?, level = ? WHERE id = ?");
											$editaPermissao->bindValue(1, "Permission ".$permissionId);
											$editaPermissao->bindValue(2, $permissionId);
											$editaPermissao->bindValue(3, $permissionId);
											$editaPermissao->execute();

											PHBLogger::AddLog("Criou a permissão ".$permissionId);

											echo '<div class="alert alert-solid-success" role="alert">
											<button aria-label="Close" class="close" data-dismiss="alert" type="button">
											<span aria-hidden="true">&times;</span></button>
											<strong>'.$lingua['generico-sucesso'].'</strong> A permissão foi criada com sucesso.</div>';
										}


										?>

										<table class="table" id="example1">
											<thead>
												<tr>
													<th><?= $lingua['gerenciamento-permissoes-id']; ?></th>
													<th><?= $lingua['gerenciamento-permissoes-nome']; ?></th>
													<th><?= $lingua['gerenciamento-permissoes-respeitos']; ?></th>
													<th><?= $lingua['gerenciamento-permissoes-respeitospet']; ?></th>
													<th><?= $lingua['gerenciamento-permissoes-efeito']; ?></th>
													<th><?= $lingua['gerenciamento-permissoes-moedas']; ?></th>
													<th><?= $lingua['gerenciamento-permissoes-duckets']; ?></th>
													<th><?= $lingua['gerenciamento-permissoes-diamantes']; ?></th>
													<th><?= $lingua['gerenciamento-permissoes-gotw']; ?></th>
													<?php if (PHBPermissoes::Check("gerenciamento_permissoes_editar")) { ?><th></th><?php } ?>
													<th></th>
												</tr>
											</thead>
											<tbody>
												<?php
												$obtemPermissoes = $db->prepare("SELECT * FROM permissions;");
												$obtemPermissoes->execute();
												while ($permissao = $obtemPermissoes->fetch()) {
												?>
													<tr>
														<td class="text-primary"><?= $permissao['id']; ?></td>
														<td class="text-primary"><?= $permissao['rank_name']; ?></td>
														<td class="text-primary"><?= $permissao['respects']; ?></td>
														<td class="text-primary"><?= $permissao['respectspet']; ?></td>
														<td class="text-primary"><?= $permissao['room_effect']; ?></td>
														<td class="text-primary"><?= $permissao['premiar_moedas']; ?></td>
														<td class="text-primary"><?= $permissao['premiar_duckets']; ?></td>
														<td class="text-primary"><?= $permissao['premiar_diamantes']; ?></td>
														<td class="text-primary"><?= $permissao['premiar_gotw']; ?></td>
														<?php if (PHBPermissoes::Check("gerenciamento_permissoes_editar")) { ?><td class="text-primary"><a href="/gerenciamento-editarpermissao/<?= $permissao['id']; ?>"><img draggable="false" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAoElEQVQ4jcWTOw4DIQxEh2jPRG13PhU1vhEV4mbeCuQQVssmRVwivZnxh4CbIiKb31pr4Y4bcK3Vaq1mZpZztpXgT/CxI6aqKKW8Re9ir604i3QpJWwLxBgH6OFHCVJKEBF0mJmvBYjIROQyCTNDVddOfvo557EFX34jxwz7/rzjXB/H5J2969bh/A/GtIXeKzNvf5gh8A0MAGGO+gQGgBNnXrPwXhYvmQAAAABJRU5ErkJggg=="></a></td><?php } ?>
														<td class="text-primary"><form method="post"><input type="hidden" name="permissao_id" value="<?= $permissao['id']; ?>"><input type="image" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAZUlEQVQ4jWP0is/8zzCkAeMw9cK2hdMZqWbDfwaG//8bGzEs+d/Y+P8/AwPh8IMpRDYEWQxnLCB7439j43+G+noGhsZGiACUzVhfT7xX4baiuYaJaBNwANp7gVAgEjaAQDRSnJAALgpiF4bpNiMAAAAASUVORK5CYII=" onclick="return confirm('<?= $lingua['emblemas-hospedados-apagar-confirmacao'];?>')"></form></td>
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