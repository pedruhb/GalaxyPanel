<template>
  <div class="main-header side-header sticky">
    <div class="container-fluid">
      <!-- Left Section -->
      <div class="main-header-left">
        <a class="main-header-menu-icon" id="mainSidebarToggle" href="#">
          <span></span>
        </a>
      </div>

      <!-- Center Section -->
      <div class="main-header-center">
        <div class="responsive-logo">
          <router-link to="/dashboard">
            <img src="/assets/img/brand/logo.png" class="mobile-logo" alt="logo">
          </router-link>
          <router-link to="/dashboard">
            <img src="/assets/img/brand/logo-light.png" class="mobile-logo-dark" alt="logo">
          </router-link>
        </div>
      </div>

      <!-- Right Section -->
      <div class="main-header-right">
        <!-- Fullscreen Toggle -->
        <div class="dropdown d-md-flex full-screen-link">
          <a class="nav-link icon" @click="toggleFullscreen" href="#">
            <i class="fe fe-maximize fullscreen-button fullscreen header-icons"></i>
            <i class="fe fe-minimize fullscreen-button exit-fullscreen header-icons"></i>
          </a>
        </div>

        <!-- Profile Menu -->
        <div class="dropdown main-profile-menu">
          <a class="d-flex" href="#" @click="toggleProfileMenu">
            <img alt="avatar" style="margin-top: 1px;" src="https://i.imgur.com/a2gSpMA.gif">
          </a>
          <div class="dropdown-menu" :class="{ 'show': profileMenuOpen }">
            <a class="dropdown-item" @click="logout">
              <i class="fe fe-power"></i> Sair
            </a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const profileMenuOpen = ref(false)

const toggleFullscreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
  } else {
    document.exitFullscreen()
  }
}

const toggleProfileMenu = () => {
  profileMenuOpen.value = !profileMenuOpen.value
}

const logout = () => {
  // Implementar logout
  router.push('/login')
}
</script>

<style scoped>
.main-header {
  background: #fff;
  border-bottom: 1px solid #eee;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 100;
  height: 60px;
}

.container-fluid {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 20px;
}

.main-header-left {
  flex: 0 0 auto;
}

.main-header-menu-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: #f8f9fa;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s ease;
}

.main-header-menu-icon:hover {
  background: #e9ecef;
}

.main-header-menu-icon span {
  display: block;
  width: 20px;
  height: 2px;
  background: #333;
  position: relative;
}

.main-header-menu-icon span::before,
.main-header-menu-icon span::after {
  content: '';
  display: block;
  width: 20px;
  height: 2px;
  background: #333;
  position: absolute;
  transition: all 0.3s ease;
}

.main-header-menu-icon span::before {
  top: -6px;
}

.main-header-menu-icon span::after {
  top: 6px;
}

.main-header-center {
  flex: 1;
  text-align: center;
}

.responsive-logo img {
  height: 40px;
  width: auto;
}

.main-header-right {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 15px;
}

.full-screen-link .nav-link {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: #f8f9fa;
  border-radius: 4px;
  color: #333;
  text-decoration: none;
  transition: background 0.3s ease;
}

.full-screen-link .nav-link:hover {
  background: #e9ecef;
}

.header-icons {
  font-size: 18px;
}

.main-profile-menu {
  position: relative;
}

.main-profile-menu img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  cursor: pointer;
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  min-width: 150px;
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
  display: flex;
  align-items: center;
  padding: 10px 15px;
  color: #333;
  text-decoration: none;
  cursor: pointer;
  transition: background 0.3s ease;
}

.dropdown-item:hover {
  background: #f8f9fa;
}

.dropdown-item i {
  margin-right: 10px;
}

@media (max-width: 768px) {
  .responsive-logo {
    display: none;
  }
}
</style>
