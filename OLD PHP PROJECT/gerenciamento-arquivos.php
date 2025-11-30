<?php
include_once $_SERVER['DOCUMENT_ROOT'] . '/system/global.php';
if (!isset($_SESSION['id_painel'])) {
	header("Location: /index");
	die();
}
if (!PHBPermissoes::Check("gerenciamento_arquivos")) {
	header("Location: /index");
	die();
}

$_SESSION['gerenciamento_arquivos_ip'] = $config['VestaServerIP'];
$_SESSION['gerenciamento_arquivos_porta'] = $config['VestaServerSSHPort'];
$_SESSION['gerenciamento_arquivos_user'] = $myServer['usuario'];
$_SESSION['gerenciamento_arquivos_pass'] = $myServer['senha'];
$_SESSION['gerenciamento_arquivos_path'] = '/home/'.$myServer['usuario'].'/web/';

?>
<!DOCTYPE html>
<html lang="en">
<meta http-equiv="content-type" content="text/html;charset=UTF-8" />

<head>
	<meta charset="utf-8">
	<meta content="width=device-width, initial-scale=1, shrink-to-fit=no" name="viewport">
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['gerenciamento-arquivos-titulo']; ?></title>
	<meta name="author" content="PHB">
	<meta name="keywords" content="<?= $config['WebsiteKeywords']; ?> ">
	<!-- Favicon -->
	<link rel="icon" href="<?= $config['Favicon']; ?>" type="image/x-icon" />
	<!-- Title -->
	<title><?= $config['NomeHotel']; ?> - <?= $lingua['gerenciamento-arquivos-titulo']; ?></title>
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

	<!-- elfinder -->
	<link rel="stylesheet" type="text/css" href="//cdnjs.cloudflare.com/ajax/libs/jqueryui/1.12.1/themes/smoothness/jquery-ui.css">
	<!-- elFinder CSS (REQUIRED) -->
	<link rel="stylesheet" type="text/css" href="/assets/elFinder-master/css/elfinder.min.css">
	<link rel="stylesheet" type="text/css" href="/assets/elFinder-master/css/theme.css">
	<!-- Section JavaScript -->
	<!-- jQuery and jQuery UI (REQUIRED) -->
	<!--[if lt IE 9]>
	<script src="//cdnjs.cloudflare.com/ajax/libs/jquery/1.12.4/jquery.min.js"></script>
	<![endif]-->
	<!--[if gte IE 9]><!-->
	<script src="//cdnjs.cloudflare.com/ajax/libs/jquery/3.4.1/jquery.min.js"></script>
	<!--<![endif]-->
	<script src="//cdnjs.cloudflare.com/ajax/libs/jqueryui/1.12.1/jquery-ui.min.js"></script>
	<!-- elFinder JS (REQUIRED) -->
	<script src="/assets/elFinder-master/js/elfinder.min.js"></script>
	<!-- Extra contents editors (OPTIONAL) -->
	<script src="/assets/elFinder-master/js/extras/editors.default.min.js"></script>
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
					<script type="text/javascript" charset="utf-8">
						// Documentation for client options:
						// https://github.com/Studio-42/elFinder/wiki/Client-configuration-options
						$(document).ready(function() {
							$('#elfinder').elfinder(
								// 1st Arg - options
								{
									cssAutoLoad: false, // Disable CSS auto loading
									baseUrl: '/assets/elFinder-master/', // Base URL to css/*, js/*
									url: '/assets/elFinder-master/php/connector.minimal.php' // connector URL (REQUIRED)
									// , lang: 'ru'                    // language (OPTIONAL)
								},
								// 2nd Arg - before boot up function
								function(fm, extraObj) {
									// `init` event callback function
									fm.bind('init', function() {
										// Optional for Japanese decoder "encoding-japanese.js"
										if (fm.lang === 'ja') {
											fm.loadScript(
												['//cdn.rawgit.com/polygonplanet/encoding.js/1.0.26/encoding.min.js'],
												function() {
													if (window.Encoding && Encoding.convert) {
														fm.registRawStringDecoder(function(s) {
															return Encoding.convert(s, {
																to: 'UNICODE',
																type: 'string'
															});
														});
													}
												}, {
													loadType: 'tag'
												}
											);
										}
									});
									// Optional for set document.title dynamically.
									var title = document.title;
									fm.bind('open', function() {
										var path = '',
											cwd = fm.cwd();
										if (cwd) {
											path = fm.path(cwd.hash) || null;
										}
										document.title = path ? path + ':' + title : title;
									}).bind('destroy', function() {
										document.title = title;
									});
								}
							);
						});
					</script>
					<div class="row row-sm">
						<div class="col-lg-12 mt-xl-4">
							<div class="card custom-card overflow-hidden">
								<div class="card-body">
									<div>
										<h6 class="main-content-label mb-1"><?= $lingua['gerenciamento-arquivos-texto1']; ?></h6>
										<p class="text-muted card-sub-title"><?= $lingua['gerenciamento-arquivos-texto2']; ?></p>
									</div>
									<div id="elfinder"></div>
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
</body>

</html>