<template>
  <div class="main-body leftmenu">
    <!-- Loader -->
    <div id="global-loader" class="main-loader" v-if="loading">
      <div class="loader-spinner">
        <div class="spinner"></div>
      </div>
    </div>

    <!-- Page -->
    <div class="page">
      <!-- Main Sidebar -->
      <div class="main-sidebar main-sidebar-sticky side-menu">
        <div class="sidemenu-logo">
          <router-link class="main-logo" to="/dashboard">
            <span class="logo-text" style="color: #ffffff !important; -webkit-text-fill-color: #ffffff !important;">galaxypanel</span>
          </router-link>
        </div>
        <div class="main-sidebar-body">
          <!-- Botão de fechar posicionado dentro do sidebar -->
          <button class="sidebar-close-inside-btn" @click="toggleSidebar" aria-label="Fechar menu">
            <i class="fas fa-times"></i>
          </button>
          <ul class="nav">
            <li class="nav-header">
              <span class="nav-label">Painel do Cliente</span>
            </li>

            <!-- Dashboard -->
            <li class="nav-item">
              <router-link class="nav-link" :class="{ 'active': isActive('/dashboard') }" to="/dashboard">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-home sidemenu-icon"></i>
                <span class="sidemenu-label">Dashboard</span>
              </router-link>
            </li>

            <!-- Emblemas -->
            <li class="nav-item">
              <router-link class="nav-link" :class="{ 'active': isActive('/badges') }" to="/badges">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-shield-alt sidemenu-icon"></i>
                <span class="sidemenu-label">Emblemas</span>
              </router-link>
            </li>

            <!-- Usuários -->
            <li class="nav-item">
              <router-link class="nav-link" :class="{ 'active': isActive('/users') }" to="/users">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-users sidemenu-icon"></i>
                <span class="sidemenu-label">Usuários</span>
              </router-link>
            </li>

            <!-- Emulador -->
            <li class="nav-item">
              <a class="nav-link with-sub" href="#" @click.prevent="toggleSubmenu('emulator')">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-server sidemenu-icon"></i>
                <span class="sidemenu-label">Emulador</span>
                <i class="angle fas fa-chevron-right" :class="{ 'rotate-90': openMenus.emulator }"></i>
              </a>
              <ul class="nav-sub" :class="{ 'show': openMenus.emulator }">
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/emulator/manage') }" to="/emulator/manage">Gerenciamento</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/emulator/plugins') }" to="/emulator/plugins">Plugins</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/emulator/settings') }" to="/emulator/settings">Configurações</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/emulator/texts') }" to="/emulator/texts">Textos</router-link>
                </li>
              </ul>
            </li>

            <!-- Gestão -->
            <li class="nav-item">
              <a class="nav-link with-sub" href="#" @click.prevent="toggleSubmenu('manage')">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-cogs sidemenu-icon"></i>
                <span class="sidemenu-label">Gestão</span>
                <i class="angle fas fa-chevron-right" :class="{ 'rotate-90': openMenus.manage }"></i>
              </a>
              <ul class="nav-sub" :class="{ 'show': openMenus.manage }">
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/manage/files') }" to="/manage/files">Arquivos</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/manage/database') }" to="/manage/database">Banco de Dados</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/manage/domains') }" to="/manage/domains">Domínios</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/manage/password') }" to="/manage/password">Alterar Senha</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/manage/backups') }" to="/manage/backups">Backups</router-link>
                </li>
              </ul>
            </li>

            <!-- Reinstalação -->
            <li class="nav-item">
              <a class="nav-link with-sub" href="#" @click.prevent="toggleSubmenu('reinstall')">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-redo sidemenu-icon"></i>
                <span class="sidemenu-label">Reinstalação</span>
                <i class="angle fas fa-chevron-right" :class="{ 'rotate-90': openMenus.reinstall }"></i>
              </a>
              <ul class="nav-sub" :class="{ 'show': openMenus.reinstall }">
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/reinstall/cms') }" to="/reinstall/cms">Reinstalar CMS</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/reinstall/database') }" to="/reinstall/database">Reinstalar Banco</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/reinstall/emulator') }" to="/reinstall/emulator">Reinstalar Emulador</router-link>
                </li>
              </ul>
            </li>

            <!-- Logs -->
            <li class="nav-item">
              <a class="nav-link with-sub" href="#" @click.prevent="toggleSubmenu('logs')">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-file-alt sidemenu-icon"></i>
                <span class="sidemenu-label">Logs</span>
                <i class="angle fas fa-chevron-right" :class="{ 'rotate-90': openMenus.logs }"></i>
              </a>
              <ul class="nav-sub" :class="{ 'show': openMenus.logs }">
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/logs/chats') }" to="/logs/chats">Logs de Conversas</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/logs/console') }" to="/logs/console">Logs de Console</router-link>
                </li>
              </ul>
            </li>
          </ul>
        </div>
      </div>

      <!-- Sidebar Overlay (Mobile) -->
      <div class="sidebar-overlay" :class="{ 'active': sidebarOpen }" @click="toggleSidebar"></div>

      <!-- Main Header-->
      <div class="main-header side-header sticky">
        <div class="header-container">
          <div class="main-header-left">
            <button class="main-header-menu-icon" type="button" id="mainSidebarToggle" @click.prevent="toggleSidebar">
              <span></span>
            </button>
          </div>
          <div class="main-header-right">
            <div class="dropdown main-profile-menu">
              <a class="profile-link" href="#" @click.prevent="showUserMenu = !showUserMenu">
                <img alt="avatar" class="profile-avatar" src="https://i.imgur.com/a2gSpMA.gif">
              </a>
              <div class="dropdown-menu" :class="{ 'show': showUserMenu }">
                <div class="dropdown-item cursor-pointer" @click="logout">
                  <i class="fas fa-power-off"></i> Sair
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Content-->
      <div class="main-content side-content pt-0">
        <div class="container-fluid">
          <div class="inner-body">
            <router-view />
          </div>
        </div>
      </div>
    </div>
    
    <!-- Footer -->
    <footer class="main-footer">
      <div class="footer-container">
        <div class="footer-left">
          <span class="footer-text">Todos os direitos reservados à <a href="https://galaxyservers.com.br" target="_blank" rel="noopener noreferrer" class="footer-link">GalaxyServers</a></span>
        </div>
        <div class="footer-right">
          <span class="footer-version">
            <span class="version-label">Frontend:</span>
            <span class="version-value">v2.0.0</span>
          </span>
          <span class="footer-version">
            <span class="version-label">Backend:</span>
            <span class="version-value">v2.0.0</span>
          </span>
        </div>
      </div>
    </footer>

    <!-- Back-to-top -->
    <a href="#top" id="back-to-top">
      <i class="fas fa-arrow-up"></i>
    </a>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const showUserMenu = ref(false)
const loading = ref(false)
// Sidebar começa fechado em mobile, aberto em desktop
const sidebarOpen = ref(false)
const openMenus = ref({
  emulator: false,
  manage: false,
  reinstall: false,
  logs: false
})

const toggleSidebar = () => {
  const isCurrentlyOpen = document.body.classList.contains('main-sidebar-hide')
  if (isCurrentlyOpen) {
    // Se está aberto, fechar
    document.body.classList.remove('main-sidebar-hide')
    sidebarOpen.value = false
  } else {
    // Se está fechado, abrir
    document.body.classList.add('main-sidebar-hide')
    sidebarOpen.value = true
  }
}

const pageTitle = computed(() => {
  return route.meta?.title as string || 'Dashboard'
})

const isActive = (path: string) => {
  return route.path === path || route.path.startsWith(path + '/')
}

const toggleSubmenu = (menu: string) => {
  openMenus.value[menu as keyof typeof openMenus.value] = !openMenus.value[menu as keyof typeof openMenus.value]
}

// Verifica se alguma rota filha está ativa e abre o submenu automaticamente
const checkActiveSubmenu = () => {
  const currentPath = route.path
  
  // Emulador
  if (currentPath.startsWith('/emulator')) {
    openMenus.value.emulator = true
  }

  // Gestão
  if (currentPath.startsWith('/manage')) {
    openMenus.value.manage = true
  }

  // Reinstalação
  if (currentPath.startsWith('/reinstall')) {
    openMenus.value.reinstall = true
  }
  
  // Logs
  if (currentPath.startsWith('/logs')) {
    openMenus.value.logs = true
  }
}

// Verificar submenu ativo quando a rota mudar
watch(() => route.path, () => {
  checkActiveSubmenu()
})

const logout = () => {
  // Limpar dados de autenticação
  localStorage.removeItem('auth_token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('user')
  sessionStorage.removeItem('auth_token')
  sessionStorage.removeItem('refresh_token')
  sessionStorage.removeItem('user')

  // Fechar menu
  showUserMenu.value = false

  // Forçar atualização completa da página redirecionando
  window.location.href = '/login'
}

// Fechar dropdown quando clicar fora
const handleClickOutside = (event: Event) => {
  const target = event.target as HTMLElement
  if (!target.closest('.main-profile-menu')) {
    showUserMenu.value = false
  }
}

// Função para lidar com redimensionamento da tela
const handleResize = () => {
  // Em desktop (>= 1024px), manter sidebar sempre aberto
  if (window.innerWidth >= 1024) {
    document.body.classList.add('main-sidebar-hide')
    sidebarOpen.value = true
  } else {
    // Em mobile, começar fechado
    document.body.classList.remove('main-sidebar-hide')
    sidebarOpen.value = false
  }
}

onMounted(() => {
  // Verificar submenu ativo ao montar
  checkActiveSubmenu()

  // Adicionar listener para fechar dropdown
  document.addEventListener('click', handleClickOutside)

  // Inicializar sidebar fechado por padrão (mobile-first)
  document.body.classList.remove('main-sidebar-hide')

  // Adicionar listener para redimensionamento da tela
  window.addEventListener('resize', handleResize)

  // Back to top functionality
  const backToTop = document.getElementById('back-to-top')
  if (backToTop) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 100) {
        backToTop.classList.add('show')
        backToTop.style.display = 'block'
      } else {
        backToTop.classList.remove('show')
        backToTop.style.display = 'none'
      }
    })

    backToTop.addEventListener('click', (e) => {
      e.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }
})

onUnmounted(() => {
  // Limpar event listeners
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
/* Layout principal - Tema Galáxia */
.main-body {
  font-family: 'Roboto', sans-serif;
  background: linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%);
  min-height: 100vh;
  position: relative;
}

.main-body::before {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image:
    radial-gradient(2px 2px at 20px 30px, rgba(168, 85, 247, 0.3), transparent),
    radial-gradient(1px 1px at 40px 70px, rgba(139, 92, 246, 0.2), transparent),
    radial-gradient(1px 1px at 90px 40px, rgba(124, 58, 237, 0.3), transparent);
  background-repeat: repeat;
  background-size: 200px 100px;
  pointer-events: none;
  z-index: 0;
}

.page {
  display: flex;
  min-height: 100vh;
}

/* Sidebar - Tema Galáxia */
.main-sidebar {
  width: 260px;
  background: linear-gradient(180deg, rgba(30, 27, 75, 0.95) 0%, rgba(49, 46, 129, 0.95) 100%);
  backdrop-filter: blur(10px);
  box-shadow: 0 10px 40px rgba(102, 126, 234, 0.3);
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: 1000;
  transition: all 0.3s ease;
  border-right: 1px solid rgba(168, 85, 247, 0.2);
}

.main-sidebar-hide .main-sidebar {
  transform: translateX(-100%);
}

.sidemenu-logo {
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid rgba(168, 85, 247, 0.3);
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #7c3aed 100%);
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
}

.main-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  color: #ffffff !important;
  width: 100%;
  transition: transform 0.3s ease;
}

.main-logo,
.main-logo *,
.main-logo span,
.main-logo .logo-text {
  color: #ffffff !important;
  text-decoration: none;
}

.main-logo:hover {
  transform: scale(1.05);
}

.main-logo:hover .logo-text {
  color: #ffffff !important;
}

.logo-text {
  font-family: 'Starjedi', 'Orbitron', 'Roboto', sans-serif;
  font-weight: normal;
  color: #ffffff !important;
  font-size: 22px;
  letter-spacing: 3px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.8), 0 0 25px rgba(168, 85, 247, 0.6);
  text-transform: lowercase;
  display: block;
  -webkit-text-fill-color: #ffffff !important;
}

.main-sidebar-body {
  padding: 20px 0 80px 0;
  position: relative;
  min-height: calc(100vh - 80px);
}

.nav {
  list-style: none;
  padding: 0;
  margin: 0;
}

.nav-header {
  padding: 12px 24px;
  font-size: 11px;
  font-weight: 600;
  color: rgba(168, 85, 247, 0.7);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.nav-item {
  position: relative;
}

.nav-link {
  display: flex;
  align-items: center;
  padding: 14px 24px;
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
  transition: all 0.3s ease;
  position: relative;
  border-left: 3px solid transparent;
  font-weight: 500;
}

.nav-link:hover {
  color: white;
  background: rgba(168, 85, 247, 0.2);
  border-left-color: #a855f7;
  transform: translateX(5px);
}

.nav-link.active {
  color: white;
  background: linear-gradient(90deg, rgba(168, 85, 247, 0.3) 0%, rgba(139, 92, 246, 0.1) 100%);
  border-left-color: #a855f7;
  box-shadow: 0 0 20px rgba(168, 85, 247, 0.2);
}

.nav-link.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: #6259ca;
}

.shape1, .shape2 {
  position: absolute;
  left: -3px;
  width: 3px;
  height: 3px;
  background: #6259ca;
  border-radius: 50%;
  opacity: 0;
  transition: all 0.3s ease;
}

.nav-link.active .shape1 {
  opacity: 1;
  top: 12px;
}

.nav-link.active .shape2 {
  opacity: 1;
  bottom: 12px;
}

.sidemenu-icon {
  width: 20px;
  margin-right: 12px;
  font-size: 16px;
  text-align: center;
  color: rgba(255, 255, 255, 0.8);
  display: inline-block;
}

.nav-link:hover .sidemenu-icon,
.nav-link.active .sidemenu-icon {
  color: white;
}

.sidemenu-label {
  flex: 1;
  font-size: 14px;
  font-weight: 500;
}

/* Submenu */
.nav-link.with-sub {
  position: relative;
}

.angle {
  margin-left: auto;
  font-size: 12px;
  transition: transform 0.3s ease;
  color: rgba(255, 255, 255, 0.5);
}

.angle.rotate-90 {
  transform: rotate(90deg);
}

.nav-sub {
  list-style: none;
  padding: 0;
  margin: 0;
  background: rgba(30, 27, 75, 0.5);
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.3s ease;
}

.nav-sub.show {
  max-height: 300px;
}

.nav-sub-item {
  position: relative;
}

.nav-sub-link {
  display: block;
  padding: 10px 24px 10px 56px;
  color: rgba(255, 255, 255, 0.6);
  text-decoration: none;
  font-size: 13px;
  transition: all 0.3s ease;
  border-left: 3px solid transparent;
}

.nav-sub-link:hover {
  color: white;
  background: rgba(168, 85, 247, 0.15);
  border-left-color: #a855f7;
}

.nav-sub-link.active {
  color: white;
  background: rgba(168, 85, 247, 0.25);
  border-left-color: #a855f7;
  font-weight: 600;
}

/* Header */
.main-header {
  height: 80px;
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(49, 46, 129, 0.95) 100%);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(168, 85, 247, 0.3);
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.3);
  position: fixed;
  top: 0;
  left: 260px;
  right: 0;
  z-index: 999;
  transition: left 0.3s ease;
}

.header-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 20px;
  width: 100%;
}

.main-sidebar-hide .main-header {
  left: 0;
  width: 100%;
}

.main-sidebar-hide .main-content {
  margin-left: 0;
  width: 100%;
}

.main-header-left {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.main-header-menu-icon {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  transition: all 0.3s ease;
  color: rgba(255, 255, 255, 0.9);
  position: relative;
}

.main-header-menu-icon:hover {
  background: rgba(168, 85, 247, 0.2);
  color: white;
}

.main-header-menu-icon span {
  display: block;
  width: 20px;
  height: 2px;
  background: currentColor;
  position: relative;
  transition: all 0.3s ease;
}

.main-header-menu-icon span::before,
.main-header-menu-icon span::after {
  content: '';
  display: block;
  width: 20px;
  height: 2px;
  background: currentColor;
  position: absolute;
  left: 0;
  transition: all 0.3s ease;
}

.main-header-menu-icon span::before {
  top: -6px;
}

.main-header-menu-icon span::after {
  top: 6px;
}

.main-header-right {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.profile-link {
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  transition: all 0.3s ease;
}

.profile-avatar {
  height: 40px;
  width: 40px;
  border-radius: 8px;
  border: none;
  transition: all 0.3s ease;
}

.profile-link:hover .profile-avatar {
  box-shadow: 0 0 15px rgba(168, 85, 247, 0.5);
  transform: scale(1.05);
}


.dropdown-menu {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  min-width: 180px;
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.98) 0%, rgba(49, 46, 129, 0.98) 100%);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  opacity: 0;
  visibility: hidden;
  transform: translateY(-10px);
  transition: all 0.3s ease;
  z-index: 1001;
  padding: 8px;
}

.dropdown-menu.show {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.dropdown-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  transition: all 0.3s ease;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
}

.dropdown-item:hover {
  background: rgba(168, 85, 247, 0.2);
  color: white;
}

.dropdown-item i {
  margin-right: 10px;
  width: 16px;
  text-align: center;
}

/* Main Content */
.main-content {
  margin-left: 260px;
  margin-top: 80px;
  margin-bottom: 60px;
  transition: margin-left 0.3s ease;
  min-height: calc(100vh - 140px);
  position: relative;
  z-index: 1;
  width: calc(100% - 260px);
}

.main-sidebar-hide .main-content {
  margin-left: 0;
  width: 100%;
}

.side-content {
  padding: 0;
}

.container-fluid {
  width: 100%;
  padding-right: 30px;
  padding-left: 30px;
  padding-top: 40px;
  margin-right: auto;
  margin-left: auto;
  max-width: none;
  overflow-x: visible;
}

.inner-body {
  padding: 0;
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: none;
  overflow-x: visible;
}

/* Footer */
.main-footer {
  position: fixed;
  bottom: 0;
  left: 260px;
  right: 0;
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(49, 46, 129, 0.95) 100%);
  backdrop-filter: blur(10px);
  border-top: 1px solid rgba(168, 85, 247, 0.3);
  padding: 15px 30px;
  z-index: 100;
  transition: left 0.3s ease;
  box-shadow: 0 -4px 20px rgba(102, 126, 234, 0.2);
}

.main-sidebar-hide .main-footer {
  left: 0;
}

.footer-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: none;
}

.footer-left {
  display: flex;
  align-items: center;
}

.footer-text {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  font-family: 'Roboto', sans-serif;
}

.footer-link {
  color: #a855f7;
  text-decoration: none;
  font-weight: 600;
  transition: color 0.3s ease;
}

.footer-link:hover {
  color: #9333ea;
  text-decoration: underline;
}

.footer-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.footer-version {
  display: flex;
  align-items: center;
  gap: 6px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  font-family: 'Roboto', sans-serif;
}

.version-label {
  color: rgba(255, 255, 255, 0.6);
  font-weight: 500;
}

.version-value {
  color: #a855f7;
  font-weight: 600;
  font-family: 'Orbitron', monospace;
  letter-spacing: 0.5px;
}

/* Back to Top */
#back-to-top {
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 40px;
  height: 40px;
  background: #6259ca;
  color: white;
  border-radius: 50%;
  text-align: center;
  line-height: 40px;
  text-decoration: none;
  opacity: 0;
  visibility: hidden;
  transition: all 0.3s ease;
  z-index: 999;
  display: none;
}

#back-to-top.show {
  opacity: 1;
  visibility: visible;
}

#back-to-top:hover {
  background: #403fad;
  transform: translateY(-2px);
}

/* Loader */
.main-loader {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(15, 15, 35, 0.95);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loader-spinner {
  width: 60px;
  height: 60px;
  border: 4px solid rgba(168, 85, 247, 0.2);
  border-left: 4px solid #a855f7;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Responsividade */
@media (max-width: 1024px) {
  /* Sidebar começa fechado por padrão */
  .main-sidebar {
    transform: translateX(-100%);
  }

  .main-content {
    margin-left: 0;
    width: 100% !important;
  }

  .main-footer {
    margin-left: 0;
  }

  /* Quando main-sidebar-hide está presente, sidebar fica aberto */
  .main-sidebar-hide .main-sidebar {
    transform: translateX(0);
  }

  .main-sidebar-hide .main-content {
    margin-left: 0 !important;
    width: 100% !important;
  }

  .main-sidebar-hide .main-footer {
    margin-left: 260px;
  }

  .main-header {
    left: 0;
  }
}

@media (max-width: 768px) {
  .main-header {
    padding: 0 15px;
  }

  .main-content {
    padding: 20px 15px;
  }

  .footer-container {
    flex-direction: column;
    text-align: center;
  }

  .footer-right {
    justify-content: center;
  }

  #back-to-top {
    bottom: 20px;
    right: 20px;
    width: 45px;
    height: 45px;
  }
}

/* Sidebar Mobile Enhancements */

.sidebar-overlay {
  display: none;
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.sidebar-overlay.active {
  opacity: 1;
}

/* Botão de fechar dentro do sidebar - só aparece no mobile */
.sidebar-close-inside-btn {
  display: none; /* Escondido por padrão */
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(168, 85, 247, 0.9);
  border: 1px solid rgba(168, 85, 247, 0.5);
  color: white;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s ease;
  z-index: 999999 !important;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.sidebar-close-inside-btn:hover {
  background: rgba(168, 85, 247, 0.3);
  color: white;
  transform: translateY(-1px);
}

  /* Mobile Styles */
@media (max-width: 1024px) {
  .main-sidebar-hide .sidebar-close-inside-btn {
    display: flex !important;
    align-items: center;
    justify-content: center;
  }

  /* Overlay só aparece quando sidebar está aberto */
  .main-sidebar-hide .sidebar-overlay {
    display: block;
  }

  /* Footer sempre ocupa toda largura no mobile e não é sticky */
  .main-footer {
    left: 0 !important;
    right: 0 !important;
    width: 100% !important;
    position: relative !important;
    margin-top: 60px;
  }
}
</style>
