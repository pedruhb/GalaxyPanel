<template>
  <div id="app">
    <!-- Preloader Galáctico -->
    <GalaxyLoader />

    <!-- Loader de Navegação -->
    <RouteLoader />

    <!-- Sistema de Toast Global -->
    <GalaxyToast />

    <!-- Layout de Autenticação (apenas para rotas de login) -->
    <div v-if="isAuthRoute(currentPath)" class="stars-background">
      <div class="stars-layer"></div>
      <div class="stars-layer stars-layer-2"></div>
      <div class="stars-layer stars-layer-3"></div>
      <div class="gradient-overlay"></div>
      <div
           style="min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; position: relative; z-index: 10;">
        <div style="max-width: 400px; width: 100%; position: relative; z-index: 11;">
          <router-view v-slot="{ Component }">
            <Transition name="login" mode="out-in">
              <component :is="Component" :key="route.path" />
            </Transition>
          </router-view>
        </div>
      </div>
      <!-- Badge Powered by -->
      <a href="https://galaxyservers.com.br" target="_blank" rel="noopener noreferrer" class="powered-by-badge">
        <span class="powered-by-text">Powered by</span>
        <span class="powered-by-brand">GalaxyServers</span>
      </a>
    </div>

    <!-- Layout Admin/User/Reseller (rotas autenticadas) -->
    <router-view v-else v-slot="{ Component, route: currentRoute }">
      <Transition name="page" mode="out-in">
        <Suspense>
          <component :is="Component" :key="currentRoute.path" />
          <template #fallback>
            <div
                 style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%);">
              <div class="spinner" style="margin: 0 auto;"></div>
            </div>
          </template>
        </Suspense>
      </Transition>
    </router-view>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import GalaxyLoader from './components/GalaxyLoader.vue'
import RouteLoader from './components/RouteLoader.vue'
import GalaxyToast from './components/GalaxyToast.vue'

const route = useRoute()

// Detectar se é uma rota de autenticação
const isAuthRoute = (path: string) => {
  const authRoutes = ['/login', '/admin/login', '/reseller/login', '/forgot-password']
  return authRoutes.includes(path)
}

// Computed para reatividade
const currentPath = computed(() => route.path)
</script>

<style>
.galaxy-gradient {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #1a1a2e 100%);
  box-shadow: 0 0 20px rgba(102, 126, 234, 0.3);
}

#app {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  min-height: 100vh;
  position: relative;
}

/* Efeitos especiais para o tema galáxia */
@keyframes galaxy-float {

  0%,
  100% {
    transform: translateY(0px);
  }

  50% {
    transform: translateY(-10px);
  }
}

@keyframes galaxy-pulse {

  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.7;
  }
}

.galaxy-gradient:hover {
  animation: galaxy-float 2s ease-in-out infinite;
}

.galaxy-bg {
  background: radial-gradient(ellipse at center, #667eea 0%, #764ba2 50%, #1a1a2e 100%);
}

/* Fundo estrelado animado - mesmo da página 404 */
.stars-background {
  position: relative;
  overflow: hidden;
  min-height: 100vh;
  background: linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%);
}

.stars-layer {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
  background-image: 
    radial-gradient(2px 2px at 20px 30px, rgba(168, 85, 247, 0.4), transparent),
    radial-gradient(1px 1px at 40px 70px, rgba(139, 92, 246, 0.3), transparent),
    radial-gradient(1px 1px at 90px 40px, rgba(124, 58, 237, 0.4), transparent),
    radial-gradient(1px 1px at 130px 80px, rgba(168, 85, 247, 0.3), transparent),
    radial-gradient(2px 2px at 160px 30px, rgba(139, 92, 246, 0.4), transparent),
    radial-gradient(1px 1px at 200px 60px, rgba(124, 58, 237, 0.3), transparent),
    radial-gradient(2px 2px at 240px 90px, rgba(168, 85, 247, 0.4), transparent),
    radial-gradient(1px 1px at 280px 20px, rgba(139, 92, 246, 0.3), transparent),
    radial-gradient(1px 1px at 320px 50px, rgba(124, 58, 237, 0.4), transparent),
    radial-gradient(2px 2px at 360px 80px, rgba(168, 85, 247, 0.3), transparent);
  background-repeat: repeat;
  background-size: 200px 100px;
  animation: twinkle 3s ease-in-out infinite;
  animation-delay: 0s;
}

.stars-layer.stars-layer-2 {
  background-size: 250px 120px;
  animation-delay: 1s;
  opacity: 0.7;
}

.stars-layer.stars-layer-3 {
  background-size: 180px 90px;
  animation-delay: 2s;
  opacity: 0.5;
}

@keyframes twinkle {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}

.gradient-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 50%, rgba(124, 58, 237, 0.1) 100%);
  pointer-events: none;
  z-index: 2;
}

/* Gradientes personalizados */
.gradient-purple {
  background: linear-gradient(135deg, #667eea, #764ba2);
}

.gradient-indigo {
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
}

.gradient-cosmic {
  background: linear-gradient(135deg, #1e1b4b, #312e81, #4c1d95);
}

/* Efeitos de hover */
.hover-lift:hover {
  transform: translateY(-2px);
  transition: transform 0.3s ease;
}

.glow-effect {
  box-shadow: 0 0 20px rgba(139, 92, 246, 0.3);
}

.glow-effect:hover {
  box-shadow: 0 0 30px rgba(139, 92, 246, 0.5);
}

/* Spinner de carregamento */
.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid rgba(255, 255, 255, 0.2);
  border-top: 4px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}

/* Transições de página - otimizadas para velocidade */
.page-enter-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.page-leave-active {
  transition: opacity 0.1s ease, transform 0.1s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(5px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}

.page-enter-to,
.page-leave-from {
  opacity: 1;
  transform: translateY(0);
}

/* Transições de login - mais rápidas */
.login-enter-active {
  transition: opacity 0.1s ease, transform 0.1s ease;
}

.login-leave-active {
  transition: opacity 0.05s ease, transform 0.05s ease;
}

.login-enter-from {
  opacity: 0;
  transform: scale(0.98);
}

.login-leave-to {
  opacity: 0;
  transform: scale(0.98);
}

.login-enter-to,
.login-leave-from {
  opacity: 1;
  transform: scale(1);
}

/* Badge Powered by */
.powered-by-badge {
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 100;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  text-decoration: none;
  transition: all 0.3s ease;
  font-size: 11px;
  opacity: 0.7;
}

.powered-by-badge:hover {
  opacity: 1;
  background: rgba(30, 27, 75, 0.95);
  border-color: rgba(168, 85, 247, 0.5);
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(168, 85, 247, 0.3);
}

.powered-by-text {
  color: rgba(255, 255, 255, 0.6);
  font-weight: 500;
  letter-spacing: 0.5px;
}

.powered-by-brand {
  color: #a855f7;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-shadow: 0 0 10px rgba(168, 85, 247, 0.6);
}
</style>
