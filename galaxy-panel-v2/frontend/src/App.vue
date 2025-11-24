<template>
  <div id="app">
    <!-- Preloader Galáctico -->
    <GalaxyLoader />
    
    <!-- Loader de Navegação -->
    <RouteLoader />
    
    <!-- Layout de Autenticação (apenas para rotas de login) -->
    <div v-if="isAuthRoute(currentPath)" class="stars-background">
      <div class="stars-layer"></div>
      <div class="stars-layer stars-layer-2"></div>
      <div class="stars-layer stars-layer-3"></div>
      <div class="gradient-overlay"></div>
      <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; position: relative; z-index: 10;">
        <div style="max-width: 400px; width: 100%; position: relative; z-index: 11;">
          <router-view v-slot="{ Component }">
            <Transition name="page" mode="out-in">
              <component :is="Component" />
            </Transition>
          </router-view>
        </div>
      </div>
    </div>

    <!-- Layout Admin/User/Reseller (rotas autenticadas) -->
    <router-view v-else v-slot="{ Component, route: currentRoute }">
      <Transition name="page" mode="out-in">
        <Suspense>
          <component :is="Component" :key="currentRoute.path" />
          <template #fallback>
            <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%);">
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
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-10px); }
}

@keyframes galaxy-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.galaxy-gradient:hover {
  animation: galaxy-float 2s ease-in-out infinite;
}

.galaxy-bg {
  background: radial-gradient(ellipse at center, #667eea 0%, #764ba2 50%, #1a1a2e 100%);
}

/* Fundo estrelado animado */
.stars-background {
  position: relative;
  overflow: hidden;
  min-height: 100vh;
  background: #0a0a1a;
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
    radial-gradient(3px 3px at 20px 30px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 60px 70px, rgba(255,255,255,0.95), transparent),
    radial-gradient(2px 2px at 90px 40px, rgba(255,255,255,1), transparent),
    radial-gradient(1px 1px at 130px 80px, rgba(255,255,255,0.9), transparent),
    radial-gradient(3px 3px at 160px 30px, rgba(255,255,255,0.95), transparent),
    radial-gradient(2px 2px at 200px 50px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 240px 90px, rgba(255,255,255,0.9), transparent),
    radial-gradient(1px 1px at 280px 20px, rgba(255,255,255,0.95), transparent),
    radial-gradient(3px 3px at 320px 60px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 360px 100px, rgba(255,255,255,0.95), transparent),
    radial-gradient(2px 2px at 400px 40px, rgba(255,255,255,1), transparent),
    radial-gradient(1px 1px at 440px 80px, rgba(255,255,255,0.9), transparent),
    radial-gradient(3px 3px at 480px 10px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 520px 70px, rgba(255,255,255,0.95), transparent),
    radial-gradient(2px 2px at 560px 30px, rgba(255,255,255,1), transparent),
    radial-gradient(1px 1px at 600px 90px, rgba(255,255,255,0.9), transparent),
    radial-gradient(3px 3px at 640px 50px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 680px 20px, rgba(255,255,255,0.95), transparent),
    radial-gradient(2px 2px at 720px 60px, rgba(255,255,255,1), transparent),
    radial-gradient(1px 1px at 100px 15px, rgba(255,255,255,0.9), transparent),
    radial-gradient(2px 2px at 180px 55px, rgba(255,255,255,1), transparent),
    radial-gradient(1px 1px at 260px 95px, rgba(255,255,255,0.95), transparent),
    radial-gradient(3px 3px at 340px 35px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 420px 75px, rgba(255,255,255,0.9), transparent),
    radial-gradient(1px 1px at 500px 5px, rgba(255,255,255,1), transparent),
    radial-gradient(2px 2px at 580px 45px, rgba(255,255,255,0.95), transparent),
    radial-gradient(1px 1px at 660px 85px, rgba(255,255,255,1), transparent),
    radial-gradient(3px 3px at 740px 25px, rgba(255,255,255,0.9), transparent);
  background-repeat: repeat;
  background-size: 1200px 800px;
  animation: twinkle 8s ease-in-out infinite;
  opacity: 1;
}

.stars-layer-2 {
  background-image: 
    radial-gradient(2px 2px at 50px 20px, rgba(168, 85, 247, 1), transparent),
    radial-gradient(1px 1px at 150px 60px, rgba(139, 92, 246, 0.9), transparent),
    radial-gradient(2px 2px at 250px 100px, rgba(124, 58, 237, 1), transparent),
    radial-gradient(1px 1px at 350px 40px, rgba(168, 85, 247, 0.8), transparent),
    radial-gradient(2px 2px at 450px 80px, rgba(139, 92, 246, 1), transparent),
    radial-gradient(1px 1px at 550px 20px, rgba(124, 58, 237, 0.9), transparent),
    radial-gradient(2px 2px at 650px 60px, rgba(168, 85, 247, 1), transparent),
    radial-gradient(1px 1px at 750px 100px, rgba(139, 92, 246, 0.8), transparent),
    radial-gradient(2px 2px at 100px 50px, rgba(168, 85, 247, 0.9), transparent),
    radial-gradient(1px 1px at 200px 80px, rgba(139, 92, 246, 1), transparent),
    radial-gradient(2px 2px at 300px 30px, rgba(124, 58, 237, 0.9), transparent),
    radial-gradient(1px 1px at 400px 70px, rgba(168, 85, 247, 1), transparent),
    radial-gradient(2px 2px at 500px 10px, rgba(139, 92, 246, 0.8), transparent),
    radial-gradient(1px 1px at 600px 90px, rgba(124, 58, 237, 1), transparent);
  background-size: 1200px 800px;
  animation: twinkle 6s ease-in-out infinite;
  animation-delay: 1s;
  opacity: 0.9;
}

.stars-layer-3 {
  background-image: 
    radial-gradient(2px 2px at 100px 50px, rgba(59, 130, 246, 0.9), transparent),
    radial-gradient(1px 1px at 300px 90px, rgba(37, 99, 235, 1), transparent),
    radial-gradient(2px 2px at 500px 30px, rgba(59, 130, 246, 0.8), transparent),
    radial-gradient(1px 1px at 700px 70px, rgba(37, 99, 235, 1), transparent),
    radial-gradient(2px 2px at 150px 25px, rgba(59, 130, 246, 1), transparent),
    radial-gradient(1px 1px at 250px 75px, rgba(37, 99, 235, 0.9), transparent),
    radial-gradient(2px 2px at 450px 15px, rgba(59, 130, 246, 0.9), transparent),
    radial-gradient(1px 1px at 550px 85px, rgba(37, 99, 235, 1), transparent);
  background-size: 1200px 800px;
  animation: twinkle 10s ease-in-out infinite;
  animation-delay: 2s;
  opacity: 0.8;
}

@keyframes twinkle {
  0%, 100% { 
    opacity: 0.8;
    transform: scale(1);
  }
  25% { 
    opacity: 1;
    transform: scale(1.1);
  }
  50% { 
    opacity: 0.6;
    transform: scale(0.9);
  }
  75% { 
    opacity: 0.9;
    transform: scale(1.05);
  }
}

.gradient-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, rgba(15, 15, 35, 0.85) 0%, rgba(26, 26, 46, 0.85) 50%, rgba(22, 33, 62, 0.85) 100%);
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
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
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
</style>
