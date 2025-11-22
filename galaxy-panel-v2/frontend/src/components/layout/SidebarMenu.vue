<template>
  <div class="main-sidebar main-sidebar-sticky side-menu" :class="{ 'sidebar-open': sidebarOpen }">
    <!-- Logo -->
    <div class="sidemenu-logo">
      <router-link to="/dashboard" class="main-logo">
        <img src="/assets/img/brand/logo-light.png" class="header-brand-img desktop-logo" alt="logo">
        <img src="/assets/img/brand/icon-light.png" class="header-brand-img icon-logo" alt="logo">
        <img src="/assets/img/brand/logo.png" class="header-brand-img desktop-logo theme-logo" alt="logo">
        <img src="/assets/img/brand/icon.png" class="header-brand-img icon-logo theme-logo" alt="logo">
      </router-link>
    </div>

    <!-- Menu Body -->
    <div class="main-sidebar-body">
      <ul class="nav">
        <li class="nav-header">
          <span class="nav-label">GalaxyPanel Admin</span>
        </li>

        <!-- Dashboard -->
        <li class="nav-item">
          <router-link to="/dashboard" class="nav-link" :class="{ active: $route.name === 'Dashboard' }">
            <span class="shape1"></span>
            <span class="shape2"></span>
            <i class="ti-home sidemenu-icon"></i>
            <span class="sidemenu-label">Principal</span>
          </router-link>
        </li>

        <!-- Hotels Menu -->
        <li class="nav-item">
          <a class="nav-link with-sub" @click="toggleHotelsMenu" :class="{ 'show': hotelsMenuOpen }">
            <span class="shape1"></span>
            <span class="shape2"></span>
            <i class="mdi mdi-newspaper sidemenu-icon"></i>
            <span class="sidemenu-label">Hotéis</span>
            <i class="angle fe fe-chevron-right" :class="{ 'rotate': hotelsMenuOpen }"></i>
          </a>
          <ul class="nav-sub" :class="{ 'show': hotelsMenuOpen }">
            <li class="nav-sub-item">
              <router-link to="/hotels/create" class="nav-sub-link" :class="{ active: $route.name === 'CreateHotel' }">
                Criar
              </router-link>
            </li>
            <li class="nav-sub-item">
              <router-link to="/hotels/list" class="nav-sub-link" :class="{ active: $route.name === 'HotelList' }">
                Lista
              </router-link>
            </li>
          </ul>
        </li>

        <!-- CMS Menu -->
        <li class="nav-item">
          <a class="nav-link with-sub" @click="toggleCMSMenus" :class="{ 'show': cmsMenuOpen }">
            <span class="shape1"></span>
            <span class="shape2"></span>
            <i class="mdi mdi-package-variant sidemenu-icon"></i>
            <span class="sidemenu-label">CMS</span>
            <i class="angle fe fe-chevron-right" :class="{ 'rotate': cmsMenuOpen }"></i>
          </a>
          <ul class="nav-sub" :class="{ 'show': cmsMenuOpen }">
            <li class="nav-sub-item">
              <router-link to="/cms/list" class="nav-sub-link" :class="{ active: $route.name === 'CMSList' }">
                Gerenciar
              </router-link>
            </li>
            <li class="nav-sub-item">
              <router-link to="/cms/create" class="nav-sub-link" :class="{ active: $route.name === 'CreateCMS' }">
                Adicionar
              </router-link>
            </li>
          </ul>
        </li>

        <!-- Revendedores Menu -->
        <li class="nav-item">
          <a class="nav-link with-sub" @click="toggleResellersMenu" :class="{ 'show': resellersMenuOpen }">
            <span class="shape1"></span>
            <span class="shape2"></span>
            <i class="mdi mdi-account-group sidemenu-icon"></i>
            <span class="sidemenu-label">Revendedores</span>
            <i class="angle fe fe-chevron-right" :class="{ 'rotate': resellersMenuOpen }"></i>
          </a>
          <ul class="nav-sub" :class="{ 'show': resellersMenuOpen }">
            <li class="nav-sub-item">
              <router-link to="/resellers/plans" class="nav-sub-link" :class="{ active: $route.name === 'ResellerPlans' }">
                Planos
              </router-link>
            </li>
            <li class="nav-sub-item">
              <router-link to="/resellers/accounts" class="nav-sub-link" :class="{ active: $route.name === 'ResellerAccounts' }">
                Contas
              </router-link>
            </li>
            <li class="nav-sub-item">
              <router-link to="/resellers/dashboard" class="nav-sub-link" :class="{ active: $route.name === 'ResellerDashboard' }">
                Dashboard
              </router-link>
            </li>
          </ul>
        </li>

        <!-- Moderação Menu -->
        <li class="nav-item">
          <a class="nav-link with-sub" @click="toggleModerationMenu" :class="{ 'show': moderationMenuOpen }">
            <span class="shape1"></span>
            <span class="shape2"></span>
            <i class="mdi mdi-shield-alert sidemenu-icon"></i>
            <span class="sidemenu-label">Moderação</span>
            <i class="angle fe fe-chevron-right" :class="{ 'rotate': moderationMenuOpen }"></i>
          </a>
          <ul class="nav-sub" :class="{ 'show': moderationMenuOpen }">
            <li class="nav-sub-item">
              <router-link to="/moderation/bans" class="nav-sub-link" :class="{ active: $route.name === 'ModerationBans' }">
                Bans
              </router-link>
            </li>
            <li class="nav-sub-item">
              <router-link to="/moderation/mutes" class="nav-sub-link" :class="{ active: $route.name === 'ModerationMutes' }">
                Mutes
              </router-link>
            </li>
            <li class="nav-sub-item">
              <router-link to="/moderation/kicks" class="nav-sub-link" :class="{ active: $route.name === 'ModerationKicks' }">
                Kicks
              </router-link>
            </li>
          </ul>
        </li>

        <!-- Filtros Menu -->
        <li class="nav-item">
          <router-link to="/filters" class="nav-link" :class="{ active: $route.name === 'Filters' }">
            <span class="shape1"></span>
            <span class="shape2"></span>
            <i class="mdi mdi-filter sidemenu-icon"></i>
            <span class="sidemenu-label">Filtros</span>
          </router-link>
        </li>

        <!-- Gerenciamento de Usuários Menu -->
        <li class="nav-item">
          <a class="nav-link with-sub" @click="toggleUserManagementMenu" :class="{ 'show': userManagementMenuOpen }">
            <span class="shape1"></span>
            <span class="shape2"></span>
            <i class="mdi mdi-account-cog sidemenu-icon"></i>
            <span class="sidemenu-label">Usuários</span>
            <i class="angle fe fe-chevron-right" :class="{ 'rotate': userManagementMenuOpen }"></i>
          </a>
          <ul class="nav-sub" :class="{ 'show': userManagementMenuOpen }">
            <li class="nav-sub-item">
              <router-link to="/users/list" class="nav-sub-link" :class="{ active: $route.name === 'UserList' }">
                Lista
              </router-link>
            </li>
            <li class="nav-sub-item">
              <router-link to="/users/staff" class="nav-sub-link" :class="{ active: $route.name === 'StaffList' }">
                Staff
              </router-link>
            </li>
            <li class="nav-sub-item">
              <router-link to="/users/rooms" class="nav-sub-link" :class="{ active: $route.name === 'RoomList' }">
                Quartos
              </router-link>
            </li>
          </ul>
        </li>

        <!-- Mobis Menu -->
        <li class="nav-item">
          <router-link to="/mobis" class="nav-link" :class="{ active: $route.name === 'Mobis' }">
            <span class="shape1"></span>
            <span class="shape2"></span>
            <i class="mdi mdi-cube-outline sidemenu-icon"></i>
            <span class="sidemenu-label">Mobis</span>
          </router-link>
        </li>

        <!-- Audit Menu -->
        <li class="nav-item">
          <router-link to="/audit" class="nav-link" :class="{ active: $route.name === 'AuditLogs' }">
            <span class="shape1"></span>
            <span class="shape2"></span>
            <i class="mdi mdi-shield-account sidemenu-icon"></i>
            <span class="sidemenu-label">Auditoria</span>
          </router-link>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const sidebarOpen = ref(false)
const hotelsMenuOpen = ref(false)
const cmsMenuOpen = ref(false)
const resellersMenuOpen = ref(false)
const moderationMenuOpen = ref(false)
const userManagementMenuOpen = ref(false)

const toggleHotelsMenu = () => {
  hotelsMenuOpen.value = !hotelsMenuOpen.value
}

const toggleCMSMenus = () => {
  cmsMenuOpen.value = !cmsMenuOpen.value
}

const toggleResellersMenu = () => {
  resellersMenuOpen.value = !resellersMenuOpen.value
}

const toggleModerationMenu = () => {
  moderationMenuOpen.value = !moderationMenuOpen.value
}

const toggleUserManagementMenu = () => {
  userManagementMenuOpen.value = !userManagementMenuOpen.value
}

const toggleSidebar = () => {
  sidebarOpen.value = !sidebarOpen.value
}

// Event listener for sidebar toggle
const handleSidebarToggle = () => {
  toggleSidebar()
}

onMounted(() => {
  const toggleBtn = document.getElementById('mainSidebarToggle')
  if (toggleBtn) {
    toggleBtn.addEventListener('click', handleSidebarToggle)
  }
})

onUnmounted(() => {
  const toggleBtn = document.getElementById('mainSidebarToggle')
  if (toggleBtn) {
    toggleBtn.removeEventListener('click', handleSidebarToggle)
  }
})
</script>

<style scoped>
.main-sidebar {
  position: fixed;
  top: 0;
  left: 0;
  width: 250px;
  height: 100vh;
  background: #fff;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  transform: translateX(-100%);
  transition: transform 0.3s ease;
}

.main-sidebar.sidebar-open {
  transform: translateX(0);
}

@media (min-width: 769px) {
  .main-sidebar {
    transform: translateX(0);
  }
}

.sidemenu-logo {
  padding: 20px;
  border-bottom: 1px solid #eee;
}

.main-logo {
  display: block;
  text-align: center;
}

.header-brand-img {
  max-width: 100%;
  height: auto;
}

.main-sidebar-body {
  padding: 20px 0;
}

.nav {
  list-style: none;
  margin: 0;
  padding: 0;
}

.nav-header {
  padding: 10px 20px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  color: #666;
  border-bottom: 1px solid #eee;
  margin-bottom: 10px;
}

.nav-item {
  margin-bottom: 5px;
}

.nav-link {
  display: flex;
  align-items: center;
  padding: 12px 20px;
  color: #333;
  text-decoration: none;
  transition: all 0.3s ease;
  position: relative;
  cursor: pointer;
}

.nav-link:hover,
.nav-link.active {
  background: #f8f9fa;
  color: #007bff;
}

.nav-link .shape1,
.nav-link .shape2 {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 100%;
  background: #007bff;
  transition: width 0.3s ease;
}

.nav-link.active .shape1 {
  width: 4px;
}

.nav-link.active .shape2 {
  width: 100%;
  opacity: 0.1;
}

.sidemenu-icon {
  margin-right: 12px;
  font-size: 18px;
  width: 20px;
  text-align: center;
}

.sidemenu-label {
  flex: 1;
}

.angle {
  transition: transform 0.3s ease;
}

.angle.rotate {
  transform: rotate(90deg);
}

.nav-sub {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.3s ease;
}

.nav-sub.show {
  max-height: 200px;
}

.nav-sub-item {
  margin: 0;
}

.nav-sub-link {
  display: block;
  padding: 8px 20px 8px 60px;
  color: #666;
  text-decoration: none;
  font-size: 14px;
  transition: all 0.3s ease;
}

.nav-sub-link:hover,
.nav-sub-link.active {
  background: #f8f9fa;
  color: #007bff;
}
</style>
