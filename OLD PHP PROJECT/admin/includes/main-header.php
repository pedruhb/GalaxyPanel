		<?php if (!defined("PHB_HK")) die("Arquivo bloqueado."); ?>

		<!-- Main Header-->
		<div class="main-header side-header sticky">
			<div class="container-fluid">
				<div class="main-header-left">
					<a class="main-header-menu-icon" href="#" id="mainSidebarToggle"><span></span></a>
				</div>
				<div class="main-header-center">
					<div class="responsive-logo">
						<a href="/principal"><img src="/assets/img/brand/logo.png" class="mobile-logo" alt="logo"></a>
						<a href="/principal"><img src="/assets/img/brand/logo-light.png" class="mobile-logo-dark" alt="logo"></a>
					</div>
				</div>
				<div class="main-header-right">
					<div class="dropdown d-md-flex full-screen-link">
						<a class="nav-link icon " href="#">
							<i class="fe fe-maximize fullscreen-button fullscreen header-icons"></i>
							<i class="fe fe-minimize fullscreen-button exit-fullscreen header-icons"></i>
						</a>
					</div>
					<div class="dropdown main-profile-menu">
						<a class="d-flex" href="#">
							<img alt="avatar" style="/* height: 115px; */margin-top: 1px;" src="https://i.imgur.com/a2gSpMA.gif">
						</a>
						<div class="dropdown-menu">
							<a class="dropdown-item" href="/sair">
								<i class="fe fe-power"></i> <?= $lingua['sign-out']; ?>
							</a>
						</div>
					</div>
				</div>
			</div>
		</div>
		<!-- End Main Header-->