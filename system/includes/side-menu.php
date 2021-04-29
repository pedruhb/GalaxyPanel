		<?php if (!defined("PHB_HK")) die("Arquivo bloqueado."); ?>
		<!-- Sidemenu -->
		<div class="main-sidebar main-sidebar-sticky side-menu">
			<div class="sidemenu-logo">
				<a class="main-logo" href="/principal">
					<img src="/assets/img/brand/logo-light.png" class="header-brand-img desktop-logo" alt="logo">
					<img src="/assets/img/brand/icon-light.png" class="header-brand-img icon-logo" alt="logo">
					<img src="/assets/img/brand/logo.png" class="header-brand-img desktop-logo theme-logo" alt="logo">
					<img src="/assets/img/brand/icon.png" class="header-brand-img icon-logo theme-logo" alt="logo">
				</a>
			</div>
			<div class="main-sidebar-body">
				<ul class="nav">
					<li class="nav-header"><span class="nav-label">Menu do PHB HK</span></li>
					<li class="nav-item">
						<a class="nav-link" href="/principal"><span class="shape1"></span><span class="shape2"></span><i class="ti-home sidemenu-icon"></i><span class="sidemenu-label">Principal</span></a>
					</li>
					<?php if (PHBPermissoes::Categoria("noticia")) { ?>
						<li class="nav-item">
							<a class="nav-link with-sub" href="#"><span class="shape1"></span><span class="shape2"></span><i class="mdi mdi-newspaper sidemenu-icon"></i><span class="sidemenu-label">Notícias</span><i class="angle fe fe-chevron-right"></i></a>
							<ul class="nav-sub">
								<?php if (PHBPermissoes::Check("noticia_escrever")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/noticia-escrever">Escrever Notícia</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("noticia_historico")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/noticia-historico">Histórico de Notícias</a>
									</li>
								<?php } ?>
							</ul>
						</li>
					<?php } ?>
					<?php if (PHBPermissoes::Categoria("logs")) { ?>
						<li class="nav-item">
							<a class="nav-link with-sub" href="#"><span class="shape1"></span><span class="shape2"></span><i class="fas fa-clipboard-list sidemenu-icon"></i><span class="sidemenu-label">Log's</span><i class="angle fe fe-chevron-right"></i></a>
							<ul class="nav-sub">
								<?php if (PHBPermissoes::Check("logs_conversas")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-conversas">Conversas de Quarto</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_console")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-console">Conversas Privadas</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_staffs")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-staffs">Comandos Staffs</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_trocas")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-trocas">Trocas</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_raros")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-raros">Compras de Raros</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_hk")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-hk">Painel de Controle</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_marketplace")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-marketplace">Feira Livre</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_escolhermobis")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-escolher">Escolher Mobis</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_trocadenome")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-trocasdenome">Trocas de nome</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_comprasdequarto")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-comprasdequarto">Compras de Quarto</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_pay")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-pay">Pagamentos Pay</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_eventos")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-eventos">Eventos Realizados</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("logs_login")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/logs-login">Log's de Login</a>
									</li>
								<?php } ?>
							</ul>
						</li>
					<?php } ?>
					<?php if (PHBPermissoes::Categoria("emblema")) { ?>
						<li class="nav-item">
							<a class="nav-link with-sub" href="#"><span class="shape1"></span><span class="shape2"></span><i class="fa fa-certificate sidemenu-icon"></i><span class="sidemenu-label">Emblemas</span><i class="angle fe fe-chevron-right"></i></a>
							<ul class="nav-sub">
								<?php if (PHBPermissoes::Check("emblema_hospedar")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/emblema-hospedar">Hospedar Emblema</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("emblema_hospedados")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/emblema-hospedados">Emblemas Hospedados</a>
									</li>
								<?php } ?>
							</ul>
						</li>
					<?php } ?>
					<?php if (PHBPermissoes::Categoria("mod")) { ?>
						<li class="nav-item">
							<a class="nav-link with-sub" href="#"><span class="shape1"></span><span class="shape2"></span><i class="fas fa-ban sidemenu-icon"></i><span class="sidemenu-label">Moderação</span><i class="angle fe fe-chevron-right"></i></a>
							<ul class="nav-sub">
								<?php if (PHBPermissoes::Check("mod_filtro")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/mod-filtro">Filtro de Palavras</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("mod_bans")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/mod-bans">Usuários Banidos</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("mod_ip")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/mod-ip">Contas IP</a>
									</li>
								<?php } ?>
							</ul>
						</li>
					<?php } ?>
					<?php if (PHBPermissoes::Categoria("usuarios")) { ?>
						<li class="nav-item">
							<a class="nav-link with-sub" href="#"><span class="shape1"></span><span class="shape2"></span><i class="fas fa-users sidemenu-icon"></i><span class="sidemenu-label">Usuários</span><i class="angle fe fe-chevron-right"></i></a>
							<ul class="nav-sub">
								<?php if (PHBPermissoes::Check("usuarios_darcreditos")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/usuarios-darcreditos">Dar créditos</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("usuarios_online")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/usuarios-online">Usuários Onlines</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("usuarios_staffs")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/usuarios-staffs">Staffs Onlines</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("usuarios_fakes")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/usuarios-fakes">Contas Fakes</a>
									</li>
								<?php } ?>
							</ul>
						</li>
					<?php } ?>
					<?php if (PHBPermissoes::Categoria("gerenciamento")) { ?>
						<li class="nav-item">
							<a class="nav-link with-sub" href="#"><span class="shape1"></span><span class="shape2"></span><i class="fas fa-cogs sidemenu-icon"></i><span class="sidemenu-label">Gerenciamento</span><i class="angle fe fe-chevron-right"></i></a>
							<ul class="nav-sub">
								<?php if (PHBPermissoes::Check("gerenciamento_hospedarimagem")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/gerenciamento-hospedarimagem">Hospedar Imagem</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("gerenciamento_arquivos")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/gerenciamento-arquivos">Gerenciar Arquivos</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("gerenciamento_emulador")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/gerenciamento-emulador">Gerenciar Emulador</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("gerenciamento_bancodedados")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/gerenciamento-bancodedados">Gerenciar Banco de Dados</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("gerenciamento_permissoes")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/gerenciamento-permissoes">Gerenciar Permissões</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("gerenciamento_permissoespainel")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/gerenciamento-permissoespainel">Gerenciar Permissões Painel</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("gerenciamento_textos")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/gerenciamento-textos">Gerenciar Textos</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("gerenciamento_catalogo_paginas")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/gerenciamento-catalogo-paginas">Gerenciar Catálogo</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("gerenciamento_enviaralertastaff")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/gerenciamento-enviaralertastaff">Alerta Staff</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("gerenciamento_addmobis")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/gerenciamento-addmobis">Adicionar Mobis</a>
									</li>
								<?php } ?>
							</ul>
						</li>
					<?php } ?>
					<?php if (PHBPermissoes::Categoria("raros")) { ?>
						<li class="nav-item">
							<a class="nav-link with-sub" href="#"><span class="shape1"></span><span class="shape2"></span><i class="fa fa-shopping-cart sidemenu-icon"></i><span class="sidemenu-label">Raros LTD</span><i class="angle fe fe-chevron-right"></i></a>
							<ul class="nav-sub">
								<?php if (PHBPermissoes::Check("raros_adicionar")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/raros-adicionar">Adicionar Raro</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("raros_adicionados")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/raros-adicionados">Raros adicionados</a>
									</li>
								<?php } ?>
							</ul>
						</li>
					<?php } ?>
					<?php if (PHBPermissoes::Categoria("relatorio")) { ?>
						<li class="nav-item">
							<a class="nav-link with-sub" href="#"><span class="shape1"></span><span class="shape2"></span><i class="fa fa-line-chart sidemenu-icon"></i><span class="sidemenu-label">Relatórios</span><i class="angle fe fe-chevron-right"></i></a>
							<ul class="nav-sub">
								<?php if (PHBPermissoes::Check("relatorio_onlines")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/relatorio-onlines">Usuários Online</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("relatorio_quartos")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/relatorio-quartos">Quartos Carregados</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("relatorio_eventos")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/relatorio-eventos">Eventos Realizados Total</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("relatorio_eventos")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/relatorio-eventosusuarios">Eventos Realizados Usuário</a>
									</li>
								<?php } ?>
							</ul>
						</li>
					<?php } ?>
					<?php if (PHBPermissoes::Categoria("vips")) { ?>
						<li class="nav-item">
							<a class="nav-link with-sub" href="#"><span class="shape1"></span><span class="shape2"></span><i class="fa fa-star sidemenu-icon"></i><span class="sidemenu-label">Usuários VIP</span><i class="angle fe fe-chevron-right"></i></a>
							<ul class="nav-sub">
								<?php if (PHBPermissoes::Check("vips_adicionar")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/vips-adicionar">Adicionar usuário</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("vips_usuarios")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/vips-usuarios">Visualizar usuários</a>
									</li>
								<?php } ?>
								<?php if (PHBPermissoes::Check("vips_logs")) { ?>
									<li class="nav-sub-item">
										<a class="nav-sub-link" href="/vips-logs">Log's Vips</a>
									</li>
								<?php } ?>
							</ul>
						</li>
					<?php } ?>
				</ul>
			</div>
		</div>
		<!-- End Sidemenu -->