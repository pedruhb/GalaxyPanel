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
          <a class="main-logo" href="/admin/dashboard">
            <span class="logo-text" style="color: #ffffff !important; -webkit-text-fill-color: #ffffff !important;">galaxypanel</span>
          </a>
        </div>
        <div class="main-sidebar-body">
          <ul class="nav">
            <li class="nav-header">
              <span class="nav-label">Painel Administrativo</span>
            </li>

            <!-- Dashboard -->
            <li class="nav-item">
              <router-link class="nav-link" :class="{ 'active': isActive('/admin/dashboard') }" to="/admin/dashboard">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-home sidemenu-icon"></i>
                <span class="sidemenu-label">Dashboard</span>
              </router-link>
            </li>

            <!-- Servidores -->
            <li class="nav-item">
              <a class="nav-link with-sub" href="#" @click.prevent="toggleSubmenu('servers')">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-server sidemenu-icon"></i>
                <span class="sidemenu-label">Servidores</span>
                <i class="angle fas fa-chevron-right" :class="{ 'rotate-90': openMenus.servers }"></i>
              </a>
              <ul class="nav-sub" :class="{ 'show': openMenus.servers }">
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/servers') }" to="/admin/servers">Lista de Servidores</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/servers/create') }" to="/admin/servers/create">Criar Servidor</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/servers/plans') }" to="/admin/servers/plans">Planos de Servidores</router-link>
                </li>
              </ul>
            </li>

            <!-- Gestão -->
            <li class="nav-item">
              <a class="nav-link with-sub" href="#" @click.prevent="toggleSubmenu('manage')">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-cog sidemenu-icon"></i>
                <span class="sidemenu-label">Gestão</span>
                <i class="angle fas fa-chevron-right" :class="{ 'rotate-90': openMenus.manage }"></i>
              </a>
              <ul class="nav-sub" :class="{ 'show': openMenus.manage }">
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/manage/cms') }" to="/admin/manage/cms">Gestão de CMS</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/manage/db') }" to="/admin/manage/db">Gestão de Banco</router-link>
                </li>
              </ul>
            </li>

            <!-- Revendedores -->
            <li class="nav-item">
              <a class="nav-link with-sub" href="#" @click.prevent="toggleSubmenu('resellers')">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-users sidemenu-icon"></i>
                <span class="sidemenu-label">Revendedores</span>
                <i class="angle fas fa-chevron-right" :class="{ 'rotate-90': openMenus.resellers }"></i>
              </a>
              <ul class="nav-sub" :class="{ 'show': openMenus.resellers }">
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/resellers') }" to="/admin/resellers">Lista de Revendedores</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/resellers/plans') }" to="/admin/resellers/plans">Planos de Revendedores</router-link>
                </li>
              </ul>
            </li>

            <!-- Activity Logs -->
            <li class="nav-item">
              <a class="nav-link with-sub" href="#" @click.prevent="toggleSubmenu('activity')">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-file-alt sidemenu-icon"></i>
                <span class="sidemenu-label">Logs de Atividade</span>
                <i class="angle fas fa-chevron-right" :class="{ 'rotate-90': openMenus.activity }"></i>
              </a>
              <ul class="nav-sub" :class="{ 'show': openMenus.activity }">
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/activity/admin') }" to="/admin/activity/admin">Logs de Admin</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/activity/resellers') }" to="/admin/activity/resellers">Logs de Revendedores</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/activity/servers') }" to="/admin/activity/servers">Logs de Servidores</router-link>
                </li>
              </ul>
            </li>

            <!-- Mensagens -->
            <li class="nav-item">
              <a class="nav-link with-sub" href="#" @click.prevent="toggleSubmenu('messages')">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-envelope sidemenu-icon"></i>
                <span class="sidemenu-label">Mensagens</span>
                <i class="angle fas fa-chevron-right" :class="{ 'rotate-90': openMenus.messages }"></i>
              </a>
              <ul class="nav-sub" :class="{ 'show': openMenus.messages }">
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/messages/servers') }" to="/admin/messages/servers">Para Servidores</router-link>
                </li>
                <li class="nav-sub-item">
                  <router-link class="nav-sub-link" :class="{ 'active': isActive('/admin/messages/resellers') }" to="/admin/messages/resellers">Para Revendedores</router-link>
                </li>
              </ul>
            </li>

            <!-- API -->
            <li class="nav-item">
              <router-link class="nav-link" :class="{ 'active': isActive('/admin/api') }" to="/admin/api">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="fas fa-code sidemenu-icon"></i>
                <span class="sidemenu-label">API & Documentação</span>
              </router-link>
            </li>
          </ul>
        </div>
      </div>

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
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const showUserMenu = ref(false)
const loading = ref(false)
const sidebarOpen = ref(true)
const openMenus = ref({
  servers: false,
  manage: false,
  resellers: false,
  activity: false,
  messages: false
})

const toggleSidebar = () => {
  sidebarOpen.value = !sidebarOpen.value
  document.body.classList.toggle('main-sidebar-hide', !sidebarOpen.value)
}

const pageTitle = computed(() => {
  return route.meta?.title as string || 'Dashboard'
})

const isActive = (path: string) => {
  // Para rotas principais, só ativa se for exatamente a rota ou uma sub-rota direta
  // Mas não ativa se houver uma sub-rota específica ativa
  if (path === '/admin/servers' || path === '/admin/manage' || path === '/admin/resellers' || path === '/admin/activity' || path === '/admin/messages') {
    // Verifica se alguma sub-rota específica está ativa
    const subRoutes = {
      '/admin/servers': ['/admin/servers/create', '/admin/servers/plans'],
      '/admin/manage': ['/admin/manage/cms', '/admin/manage/db'],
      '/admin/resellers': ['/admin/resellers/plans'],
      '/admin/activity': ['/admin/activity/admin', '/admin/activity/resellers', '/admin/activity/servers'],
      '/admin/messages': ['/admin/messages/servers', '/admin/messages/resellers']
    }

    const currentSubRoutes = subRoutes[path as keyof typeof subRoutes] || []
    const isSubRouteActive = currentSubRoutes.some(subRoute => route.path === subRoute)

    // Se uma sub-rota específica está ativa, o menu principal não deve ficar ativo
    if (isSubRouteActive) {
      return false
    }

    // Caso contrário, ativa se for a rota principal ou começar com ela
    return route.path === path || route.path.startsWith(path + '/')
  }

  // Para rotas específicas (sublinks), só ativa se for exatamente igual
  return route.path === path
}

// Verifica se alguma rota filha está ativa e abre o submenu automaticamente
const checkActiveSubmenu = () => {
  const currentPath = route.path
  
  // Servidores
  if (currentPath.startsWith('/admin/servers')) {
    openMenus.value.servers = true
  }
  
  // Gestão
  if (currentPath.startsWith('/admin/manage')) {
    openMenus.value.manage = true
  }
  
  // Revendedores
  if (currentPath.startsWith('/admin/resellers')) {
    openMenus.value.resellers = true
  }
  
  // Activity Logs
  if (currentPath.startsWith('/admin/activity')) {
    openMenus.value.activity = true
  }
  
  // Mensagens
  if (currentPath.startsWith('/admin/messages')) {
    openMenus.value.messages = true
  }
}

const toggleSubmenu = (menu: string) => {
  // Fecha outros menus
  Object.keys(openMenus.value).forEach(key => {
    if (key !== menu) {
      openMenus.value[key as keyof typeof openMenus.value] = false
    }
  })
  // Toggle o menu clicado
  openMenus.value[menu as keyof typeof openMenus.value] = !openMenus.value[menu as keyof typeof openMenus.value]
}

// Observa mudanças na rota para abrir submenus automaticamente
watch(() => route.path, () => {
  checkActiveSubmenu()
}, { immediate: true })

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
  window.location.href = '/admin/login'
}

// Fechar dropdown quando clicar fora
const handleClickOutside = (event: Event) => {
  const target = event.target as HTMLElement
  if (!target.closest('.main-profile-menu')) {
    showUserMenu.value = false
  }
}

onMounted(() => {
  // Verificar submenus ativos na inicialização
  checkActiveSubmenu()
  
  // Adicionar listener para fechar dropdown
  document.addEventListener('click', handleClickOutside)

  // Inicializar tooltips e outros componentes se necessário
  // Sidebar toggle functionality
  const sidebarToggle = document.getElementById('mainSidebarToggle')
  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', (e) => {
      e.preventDefault()
      document.body.classList.toggle('main-sidebar-hide')
    })
  }

  // Back to top functionality
  const backToTop = document.getElementById('back-to-top')
  if (backToTop) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 100) {
        backToTop.style.display = 'block'
      } else {
        backToTop.style.display = 'none'
      }
    })

    backToTop.addEventListener('click', (e) => {
      e.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }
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
.main-logo span {
  color: #ffffff !important;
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
  padding: 20px 0;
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

/* Submenu - Tema Galáxia */
.nav-sub {
  list-style: none;
  padding: 0;
  margin: 0;
  background: rgba(30, 27, 75, 0.5);
  max-height: 0;
  overflow: hidden;
  transition: all 0.3s ease;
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

.angle {
  margin-left: auto;
  transition: transform 0.3s ease;
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
}

.nav-link:hover .angle {
  color: white;
}

.rotate-90 {
  transform: rotate(90deg);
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
  object-fit: cover;
}

.profile-link:hover .profile-avatar {
  box-shadow: 0 0 15px rgba(168, 85, 247, 0.5);
  transform: scale(1.05);
}


.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  width: 180px;
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.98) 0%, rgba(49, 46, 129, 0.98) 100%);
  backdrop-filter: blur(10px);
  border: none;
  border-radius: 12px;
  box-shadow: 0 8px 30px rgba(102, 126, 234, 0.4);
  z-index: 1000;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-10px);
  transition: all 0.3s ease;
  margin-top: 10px;
}

.dropdown-menu.show {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.dropdown-item {
  display: block;
  padding: 12px 18px;
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  transition: all 0.3s ease;
  cursor: pointer;
  border-radius: 8px;
  margin: 4px 8px;
}

.dropdown-item:hover {
  color: white;
  background: rgba(168, 85, 247, 0.3);
  transform: translateX(5px);
}

.dropdown-item i {
  margin-right: 8px;
}

/* Main content */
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

.inner-body {
  padding: 0;
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: none;
  overflow-x: visible;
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

.main-sidebar-hide .main-content {
  margin-left: 0;
}

/* Back to top */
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

.main-sidebar-hide .main-footer {
  left: 0;
}

/* Loader */
.main-loader {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(255, 255, 255, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loader-spinner {
  display: flex;
  align-items: center;
  justify-content: center;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(102, 126, 234, 0.2);
  border-top: 4px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Responsive */
@media (max-width: 768px) {
  .main-sidebar {
    transform: translateX(-100%);
  }

  .main-header {
    left: 0;
    width: 100%;
    margin-left: 0;
  }

  .main-content {
    margin-left: 0;
    width: 100%;
  }
  
  .header-container {
    padding: 0 15px;
  }

  .main-sidebar.show {
    transform: translateX(0);
  }
  
  .main-footer {
    left: 0;
  }
  
  .main-content {
    margin-bottom: 80px;
  }
  
  .footer-container {
    flex-direction: column;
    gap: 12px;
    text-align: center;
    padding: 0;
  }
  
  .footer-right {
    flex-direction: column;
    gap: 8px;
  }
  
  .footer-text {
    font-size: 12px;
  }
  
  .footer-version {
    font-size: 12px;
  }
}
</style>
