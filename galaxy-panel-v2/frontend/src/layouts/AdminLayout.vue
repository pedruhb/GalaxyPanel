<template>
  <div class="main-body leftmenu">
    <!-- Loader -->
    <div id="global-loader" class="main-loader" v-if="loading">
      <img src="/assets/img/loader.svg" class="loader-img" alt="Loader">
    </div>

    <!-- Page -->
    <div class="page">
      <!-- Main Sidebar -->
      <div class="main-sidebar main-sidebar-sticky side-menu">
        <div class="sidemenu-logo">
          <a class="main-logo" href="/admin/dashboard">
            <div class="galaxy-gradient p-2 rounded">
              <i class="fas fa-rocket text-white text-xl"></i>
            </div>
            <span class="logo-text ml-2">GalaxyServers</span>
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
                <i class="ti-home sidemenu-icon"></i>
                <span class="sidemenu-label">Dashboard</span>
              </router-link>
            </li>

            <!-- Servidores -->
            <li class="nav-item">
              <a class="nav-link with-sub" href="#" @click.prevent="toggleSubmenu('servers')">
                <span class="shape1"></span><span class="shape2"></span>
                <i class="mdi mdi-server sidemenu-icon"></i>
                <span class="sidemenu-label">Servidores</span>
                <i class="angle fe fe-chevron-right" :class="{ 'rotate-90': openMenus.servers }"></i>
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
                <i class="mdi mdi-settings sidemenu-icon"></i>
                <span class="sidemenu-label">Gestão</span>
                <i class="angle fe fe-chevron-right" :class="{ 'rotate-90': openMenus.manage }"></i>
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
                <i class="mdi mdi-account-multiple sidemenu-icon"></i>
                <span class="sidemenu-label">Revendedores</span>
                <i class="angle fe fe-chevron-right" :class="{ 'rotate-90': openMenus.resellers }"></i>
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
                <i class="mdi mdi-file-document sidemenu-icon"></i>
                <span class="sidemenu-label">Logs de Atividade</span>
                <i class="angle fe fe-chevron-right" :class="{ 'rotate-90': openMenus.activity }"></i>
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
                <i class="mdi mdi-message sidemenu-icon"></i>
                <span class="sidemenu-label">Mensagens</span>
                <i class="angle fe fe-chevron-right" :class="{ 'rotate-90': openMenus.messages }"></i>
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
                <i class="mdi mdi-api sidemenu-icon"></i>
                <span class="sidemenu-label">API & Documentação</span>
              </router-link>
            </li>
          </ul>
        </div>
      </div>

      <!-- Main Header-->
      <div class="main-header side-header sticky">
        <div class="container-fluid">
          <div class="main-header-left">
            <a class="main-header-menu-icon" href="#" id="mainSidebarToggle">
              <span></span>
            </a>
          </div>
          <div class="main-header-center">
            <div class="responsive-logo">
              <a href="/admin/dashboard">
                <div class="galaxy-gradient p-1 rounded">
                  <i class="fas fa-rocket text-white"></i>
                </div>
                <span class="logo-text ml-2 hidden sm:inline">GalaxyServers</span>
              </a>
            </div>
          </div>
          <div class="main-header-right">
            <div class="dropdown main-profile-menu">
              <a class="d-flex" href="#" @click.prevent="showUserMenu = !showUserMenu">
                <img alt="avatar" style="height: 32px; margin-top: 1px;" src="https://i.imgur.com/a2gSpMA.gif">
              </a>
              <div class="dropdown-menu" :class="{ 'show': showUserMenu }">
                <div class="dropdown-item cursor-pointer" @click="logout">
                  <i class="fe fe-power"></i> Sair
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

    <!-- Back-to-top -->
    <a href="#top" id="back-to-top">
      <i class="fe fe-arrow-up"></i>
    </a>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const showUserMenu = ref(false)
const loading = ref(false)
const openMenus = ref({
  servers: false,
  manage: false,
  resellers: false,
  activity: false,
  messages: false
})

const pageTitle = computed(() => {
  return route.meta?.title as string || 'Dashboard'
})

const isActive = (path: string) => {
  return route.path === path || route.path.startsWith(path + '/')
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

const logout = () => {
  // Limpar dados de autenticação
  localStorage.removeItem('auth_token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('user')
  sessionStorage.removeItem('auth_token')
  sessionStorage.removeItem('refresh_token')
  sessionStorage.removeItem('user')

  // Redirecionar para login
  router.push('/admin/login')
}

// Fechar dropdown quando clicar fora
const handleClickOutside = (event: Event) => {
  const target = event.target as HTMLElement
  if (!target.closest('.main-profile-menu')) {
    showUserMenu.value = false
  }
}

onMounted(() => {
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
/* Layout principal */
.main-body {
  font-family: 'Roboto', sans-serif;
  background-color: #eaedf7;
  min-height: 100vh;
}

.page {
  display: flex;
  min-height: 100vh;
}

/* Sidebar */
.main-sidebar {
  width: 240px;
  background: white;
  box-shadow: 0 10px 30px 0 rgba(24, 28, 33, 0.05);
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: 1000;
  transition: all 0.3s ease;
}

.main-sidebar-hide .main-sidebar {
  transform: translateX(-100%);
}

.sidemenu-logo {
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid #eceef5;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.main-logo {
  display: flex;
  align-items: center;
  text-decoration: none;
  color: white;
  font-weight: bold;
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
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.nav-item {
  position: relative;
}

.nav-link {
  display: flex;
  align-items: center;
  padding: 12px 24px;
  color: #64748b;
  text-decoration: none;
  transition: all 0.3s ease;
  position: relative;
  border-left: 3px solid transparent;
}

.nav-link:hover {
  color: #6259ca;
  background: rgba(98, 89, 202, 0.05);
}

.nav-link.active {
  color: #6259ca;
  background: rgba(98, 89, 202, 0.1);
  border-left-color: #6259ca;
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
}

.sidemenu-label {
  flex: 1;
  font-size: 14px;
  font-weight: 500;
}

/* Submenu */
.nav-sub {
  list-style: none;
  padding: 0;
  margin: 0;
  background: #f8f9fa;
  max-height: 0;
  overflow: hidden;
  transition: all 0.3s ease;
}

.nav-sub.show {
  max-height: 200px;
}

.nav-sub-item {
  position: relative;
}

.nav-sub-link {
  display: block;
  padding: 8px 24px 8px 56px;
  color: #64748b;
  text-decoration: none;
  font-size: 13px;
  transition: all 0.3s ease;
  border-left: 3px solid transparent;
}

.nav-sub-link:hover {
  color: #6259ca;
  background: rgba(98, 89, 202, 0.05);
}

.nav-sub-link.active {
  color: #6259ca;
  background: rgba(98, 89, 202, 0.1);
  border-left-color: #6259ca;
}

.angle {
  margin-left: auto;
  transition: transform 0.3s ease;
}

.rotate-90 {
  transform: rotate(90deg);
}

/* Header */
.main-header {
  height: 70px;
  background: white;
  border-bottom: 1px solid #eceef5;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  margin-left: 240px;
  transition: margin-left 0.3s ease;
}

.main-sidebar-hide .main-header {
  margin-left: 0;
}

.main-header-left {
  float: left;
  display: flex;
  align-items: center;
  height: 100%;
}

.main-header-menu-icon {
  display: inline-block;
  width: 40px;
  height: 40px;
  line-height: 40px;
  text-align: center;
  color: #64748b;
  text-decoration: none;
  margin: 15px;
  border-radius: 4px;
  transition: all 0.3s ease;
}

.main-header-menu-icon:hover {
  background: #f8f9fa;
  color: #6259ca;
}

.main-header-menu-icon span {
  display: block;
  width: 18px;
  height: 2px;
  background: currentColor;
  margin: 4px auto;
  transition: all 0.3s ease;
}

.main-header-menu-icon span::before,
.main-header-menu-icon span::after {
  content: '';
  display: block;
  width: 18px;
  height: 2px;
  background: currentColor;
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  transition: all 0.3s ease;
}

.main-header-menu-icon span::before {
  top: -6px;
}

.main-header-menu-icon span::after {
  top: 6px;
}

.main-header-center {
  float: left;
  height: 100%;
  display: flex;
  align-items: center;
}

.main-header-right {
  float: right;
  display: flex;
  align-items: center;
  height: 100%;
}

/* Profile menu */
.main-profile-menu {
  position: relative;
  margin-right: 15px;
}

.main-profile-menu a {
  display: inline-block;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid #eceef5;
  transition: all 0.3s ease;
}

.main-profile-menu a:hover {
  border-color: #6259ca;
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  width: 180px;
  background: white;
  border: 1px solid #eceef5;
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  z-index: 1000;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-10px);
  transition: all 0.3s ease;
}

.dropdown-menu.show {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.dropdown-item {
  display: block;
  padding: 10px 15px;
  color: #64748b;
  text-decoration: none;
  transition: all 0.3s ease;
  cursor: pointer;
}

.dropdown-item:hover {
  color: #6259ca;
  background: #f8f9fa;
}

.dropdown-item i {
  margin-right: 8px;
}

/* Main content */
.main-content {
  margin-left: 240px;
  transition: margin-left 0.3s ease;
  min-height: calc(100vh - 70px);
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

.loader-img {
  width: 50px;
  height: 50px;
}

/* Responsive */
@media (max-width: 768px) {
  .main-sidebar {
    transform: translateX(-100%);
  }

  .main-header {
    margin-left: 0;
  }

  .main-content {
    margin-left: 0;
  }

  .main-sidebar.show {
    transform: translateX(0);
  }

  .responsive-logo {
    display: block !important;
  }

  .logo-text {
    display: none;
  }
}
</style>
