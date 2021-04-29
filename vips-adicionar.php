<?php
include_once $_SERVER['DOCUMENT_ROOT'] . '/system/global.php';
if (!isset($_SESSION['id_painel'])) {
	header("Location: /index");
	die();
}
if (!PHBPermissoes::Check("vips_adicionar")) {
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
	<title><?= $config['NomeHotel']; ?> - Adicionar usuário vip</title>
	<meta name="author" content="PHB">
	<meta name="keywords" content="<?= $config['WebsiteKeywords']; ?> ">
	<!-- Favicon -->
	<link rel="icon" href="<?= $config['Favicon']; ?>" type="image/x-icon" />
	<!-- Title -->
	<title><?= $config['NomeHotel']; ?> - Adicionar usuário vip</title>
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
										<h6 class="main-content-label mb-1">Adicionando usuário VIP.</h6>
										<p class="text-muted card-sub-title">Preencha os campos para dar cargo vip à um usuário.</p>
									</div>
									<?php

									if (isset($_POST['add-vip']) && PHBPermissoes::Check("vips_adicionar") && isset($_POST['expira']) && $_POST['expira'] != "") {

										$expira = date_format(date_create_from_format('d/m/Y H:i:s', $_POST['expira']), 'U');

										$pesquisaUsuario = $db->prepare("SELECT id, username, rank FROM users WHERE username = :nome");
										$pesquisaUsuario->bindValue(":nome", $_POST['usuario']);
										$pesquisaUsuario->execute();

										if ($pesquisaUsuario->rowCount() == 1) {

											$usuario = $pesquisaUsuario->fetch();

											$addVip = $db->prepare("INSERT INTO `phb_hk_vips` (`user_id`, `user_rank_antigo`, `expira_time`, `adicionado_time`, `emblema`, `observacoes`, `desativar_automaticamente`) VALUES (:user, :rank, :expira, :adicionado, :emblema, :obs, :desativar);											");
											$addVip->bindValue(':user', $usuario['id']);
											$addVip->bindValue(':rank', $usuario['rank']);
											$addVip->bindValue(':expira', $expira);
											$addVip->bindValue(':adicionado', time());
											$addVip->bindValue(':emblema', $_POST['emblema']);
											$addVip->bindValue(':obs', $_POST['observacoes']);
											$addVip->bindValue(':desativar', $_POST['desativar']);
											if ($addVip->execute()) {

												/// Emblema
												if (isset($_POST['emblema']) && $_POST['emblema'] != "") {
													//PHBSocket::SendMessage(json_encode(['key' => 'setrank', 'data' => ['user_id' => $usuario['id'], 'badge' => $_POST['emblema']]])); /// Via socket não tá funcionando, vai ter que ser pela db mesmo :/
													$insereEmblema = $db->prepare("INSERT INTO `users_badges` (`user_id`, `badge_code`) VALUES (:user, :badge);");
													$insereEmblema->bindValue(":user", $usuario['id']);
													$insereEmblema->bindValue(":badge", $_POST['emblema']);
													$insereEmblema->execute();
												}

												/// Dar rank
												$updateRank = $db->prepare("UPDATE users SET rank = :rank WHERE id = :user");
												$updateRank->bindValue(":user", $usuario['id']);
												$updateRank->bindValue(":rank", $_POST['rank']);
												$updateRank->execute();

												PHBLogger::AddLog("Deu vip para o usuário " . $usuario['username'] . " (" . $usuario['id'] . "), rank " . $_POST['rank'] . " - válido até o dia " . date('d/m/y H:i', $expira) . ".");

												/// Add VIP LOG
												if (isset($_POST['emblema']) && $_POST['emblema'] != "")
													PHBLogger::AddVipLog("O usuário " . $usuario['username'] . " (" . $usuario['id'] . ") recebeu rank " . $_POST['rank'] . " e emblema ".$_POST['emblema']." - válido até o dia " . date('d/m/y H:i', $expira) . ".", $usuario['id']);
												else
													PHBLogger::AddVipLog("O usuário " . $usuario['username'] . " (" . $usuario['id'] . ") recebeu rank " . $_POST['rank'] . " - válido até o dia " . date('d/m/y H:i', $expira) . ".", $usuario['id']);

												echo '<div class="alert alert-solid-success" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>Sucesso!</strong> Usuário adicionado aos VIP\'s.</div>';
											} else {
												echo '<div class="alert alert-solid-danger" role="alert">
												<button aria-label="Close" class="close" data-dismiss="alert" type="button">
												<span aria-hidden="true">&times;</span></button>
												<strong>Erro!</strong> Não foi possível adicionar o VIP ao usuário, verifique se o mesmo já não é vip.</div>';
											}
										} else {
											echo '<div class="alert alert-solid-danger" role="alert">
											<button aria-label="Close" class="close" data-dismiss="alert" type="button">
											<span aria-hidden="true">&times;</span></button>
											<strong>Erro!</strong> Não foi encontrado nenhum usuário com esse nome.</div>';
										}
									}
									?>
									<form method="post">
										<div class="row row-sm">

											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10">Usuário</p>
													<input type="text" class="form-control" name="usuario" placeholder="Nome do usuário que irá receber o VIP.">
												</div>
											</div>
											<div class="col-md-6">
												<div class="form-group">
													<p class="mg-b-10">Expiração VIP</p>
													<input type="text" class="form-control" name="expira" placeholder="Clique aqui para selecionar a data." id="datetimepicker">
												</div>
											</div>
											<div class="col-md-2">
												<div class="form-group">
													<p class="mg-b-10">Rank</p>
													<select class="form-control" name="rank">
														<?php
														$pegaRank = $db->prepare("SELECT id, rank_name FROM permissions WHERE id IN (" . $config['RanksVIP'] . ")");
														$pegaRank->execute();
														while ($rank = $pegaRank->fetch()) {
														?>
															<option value="<?= $rank['id']; ?>"><?= $rank['id']; ?> - <?= $rank['rank_name']; ?></option>
														<?php } ?>
													</select>
												</div>
											</div>
											<div class="col-md-3">
												<div class="form-group">
													<p class="mg-b-10">Desativar automaticamente quando expirar</p>
													<select class="form-control" name="desativar">
														<option value="1">Sim</option>
														<option value="0">Não</option>
													</select>
												</div>
											</div>
											<div class="col-md-2">
												<div class="form-group">
													<p class="mg-b-10">Emblema</p>
													<input type="text" class="form-control" name="emblema" placeholder="Emblema dado.">
												</div>
											</div>
											<div class="col-md-5">
												<div class="form-group">
													<p class="mg-b-10">Observações</p>
													<input type="text" class="form-control" name="observacoes" placeholder="Visível apenas para staffs no painel.">
												</div>
											</div>
										</div>
										<button type="submit" class="btn ripple btn-primary" name="add-vip" style="float: right;margin-top: 15px;">Adicionar VIP</button>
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
	<!-- Internal Dashboard js-->
	<script src="/assets/js/index.js"></script>
	<!-- Internal jquery-simple-datetimepicker js -->
	<script src="/assets/plugins/amazeui-datetimepicker/js/amazeui.datetimepicker.min.js"></script>
	<!-- CK Editor -->
	<script src="/assets/plugins/ckeditor/ckeditor.js"></script>
	<script>
		$(function() {
			$('#datetimepicker').datetimepicker({
				format: 'dd/mm/yyyy hh:ii:ss',
				autoclose: true
			});
		});
	</script>
</body>

</html>