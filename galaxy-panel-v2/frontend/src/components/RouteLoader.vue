<template>
  <Transition name="fade">
    <div v-if="loading" class="route-loader">
      <div class="loader-content">
        <div class="galaxy-spinner-small">
          <div class="spinner-ring-small ring-1"></div>
          <div class="spinner-ring-small ring-2"></div>
          <div class="spinner-core-small">
            <i class="fas fa-rocket"></i>
          </div>
        </div>
        <p class="loader-text">Carregando...</p>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const loading = ref(false)

let hideTimeout: number | null = null

// Detectar início da navegação - mostrar IMEDIATAMENTE
router.beforeEach((to, from, next) => {
  // Mostrar loader imediatamente quando começar a navegação
  if (from.path !== to.path) {
    // Limpar timeout anterior
    if (hideTimeout) {
      clearTimeout(hideTimeout)
      hideTimeout = null
    }
    
    // Mostrar loader IMEDIATAMENTE (sem delay)
    loading.value = true
  }
  
  next()
})

// Detectar quando a navegação completa
router.afterEach(async () => {
  // Aguardar o próximo tick para garantir que o componente foi renderizado
  await nextTick()
  
  // Esconder loader rapidamente após renderização
  if (hideTimeout) {
    clearTimeout(hideTimeout)
  }
  
  hideTimeout = window.setTimeout(() => {
    loading.value = false
  }, 50)
})

// Fallback: esconder loader se a rota mudar
watch(() => route.path, async () => {
  await nextTick()
  
  // Esconder loader rapidamente
  if (hideTimeout) {
    clearTimeout(hideTimeout)
  }
  
  hideTimeout = window.setTimeout(() => {
    loading.value = false
  }, 50)
}, { immediate: false })
</script>

<style scoped>
.route-loader {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(15, 15, 35, 0.85);
  backdrop-filter: blur(5px);
  z-index: 9998;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.loader-content {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

/* Spinner galáctico pequeno */
.galaxy-spinner-small {
  position: relative;
  width: 60px;
  height: 60px;
}

.spinner-ring-small {
  position: absolute;
  border: 2px solid transparent;
  border-top-color: #a855f7;
  border-radius: 50%;
  animation: spin-small 1.5s linear infinite;
}

.ring-1 {
  width: 60px;
  height: 60px;
  top: 0;
  left: 0;
  border-top-color: #a855f7;
  box-shadow: 0 0 15px rgba(168, 85, 247, 0.6);
}

.ring-2 {
  width: 45px;
  height: 45px;
  top: 7.5px;
  left: 7.5px;
  border-top-color: #8b5cf6;
  animation-duration: 1s;
  animation-direction: reverse;
  box-shadow: 0 0 10px rgba(139, 92, 246, 0.6);
}

.spinner-core-small {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 25px;
  height: 25px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 20px rgba(168, 85, 247, 0.8);
  animation: pulse-small 1.5s ease-in-out infinite;
}

.spinner-core-small i {
  color: white;
  font-size: 12px;
  animation: rotate-small 2s linear infinite;
}

@keyframes spin-small {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes rotate-small {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(-360deg); }
}

@keyframes pulse-small {
  0%, 100% {
    transform: translate(-50%, -50%) scale(1);
    box-shadow: 0 0 20px rgba(168, 85, 247, 0.8);
  }
  50% {
    transform: translate(-50%, -50%) scale(1.1);
    box-shadow: 0 0 30px rgba(168, 85, 247, 1);
  }
}

.loader-text {
  font-family: 'Roboto', sans-serif;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  letter-spacing: 1px;
  margin: 0;
  text-transform: uppercase;
}

/* Transição fade - otimizada para velocidade */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

