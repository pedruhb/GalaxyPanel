<template>
  <div v-if="loading" class="galaxy-loader">
    <!-- Estrelas de fundo animadas -->
    <div class="stars-layer stars-1"></div>
    <div class="stars-layer stars-2"></div>
    <div class="stars-layer stars-3"></div>
    
    <!-- Gradiente de fundo -->
    <div class="gradient-overlay"></div>
    
    <!-- Conteúdo do loader -->
    <div class="loader-content">
      <!-- Logo/Texto -->
      <div class="loader-logo">
        <h1 class="loader-title">galaxypanel</h1>
        <p class="loader-subtitle">Inicializando sistema galáctico...</p>
      </div>
      
      <!-- Spinner animado -->
      <div class="spinner-container">
        <div class="galaxy-spinner">
          <div class="spinner-ring ring-1"></div>
          <div class="spinner-ring ring-2"></div>
          <div class="spinner-ring ring-3"></div>
          <div class="spinner-core">
            <i class="fas fa-rocket"></i>
          </div>
        </div>
      </div>
      
      <!-- Barra de progresso -->
      <div class="progress-bar-container">
        <div class="progress-bar" :style="{ width: progress + '%' }"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const loading = ref(true)
const progress = ref(0)

let progressInterval: number | null = null

// Função para verificar se a página está pronta
const isPageReady = (): Promise<void> => {
  return new Promise((resolve) => {
    // Verificar se o DOM está pronto
    if (document.readyState === 'complete') {
      resolve()
      return
    }

    // Aguardar o evento load
    const checkReady = () => {
      if (document.readyState === 'complete') {
        window.removeEventListener('load', checkReady)
        resolve()
      }
    }
    
    window.addEventListener('load', checkReady)
    
    // Fallback: resolver após um tempo máximo
    setTimeout(() => {
      window.removeEventListener('load', checkReady)
      resolve()
    }, 2000)
  })
}

onMounted(async () => {
  // Simular progresso de carregamento
  progressInterval = window.setInterval(() => {
    if (progress.value < 75) {
      progress.value += Math.random() * 8
    }
  }, 100)

  try {
    // Aguardar o próximo tick do Vue
    await nextTick()
    
    // Aguardar o evento load da página
    await isPageReady()
    
    // Aguardar o router estar pronto
    await router.isReady()
    
    // Aguardar mais um tick para garantir renderização completa
    await nextTick()
    
    // Aguardar um pouco mais para garantir que o componente da rota está renderizado
    await new Promise(resolve => setTimeout(resolve, 300))
    
    // Aguardar mais um tick final para garantir renderização completa
    await nextTick()
    
    // Aguardar mais um pouco para garantir que não há tela branca
    await new Promise(resolve => setTimeout(resolve, 200))
    
    // Completar o progresso
    progress.value = 100
    
    // Aguardar um pouco antes de esconder o loader (animação suave)
    await new Promise(resolve => setTimeout(resolve, 400))
    
    loading.value = false
  } catch (error) {
    console.error('Erro ao carregar:', error)
    // Em caso de erro, esconder o loader mesmo assim
    progress.value = 100
    setTimeout(() => {
      loading.value = false
    }, 300)
  } finally {
    if (progressInterval) {
      clearInterval(progressInterval)
    }
  }
})

onUnmounted(() => {
  if (progressInterval) {
    clearInterval(progressInterval)
  }
})
</script>

<style scoped>
.galaxy-loader {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%);
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  pointer-events: all;
}

/* Estrelas animadas */
.stars-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-image: 
    radial-gradient(2px 2px at 20px 30px, rgba(168, 85, 247, 0.4), transparent),
    radial-gradient(1px 1px at 40px 70px, rgba(139, 92, 246, 0.3), transparent),
    radial-gradient(1px 1px at 90px 40px, rgba(124, 58, 237, 0.4), transparent),
    radial-gradient(1px 1px at 130px 80px, rgba(168, 85, 247, 0.3), transparent),
    radial-gradient(2px 2px at 160px 30px, rgba(139, 92, 246, 0.4), transparent);
  background-repeat: repeat;
  background-size: 200px 100px;
  animation: twinkle 3s ease-in-out infinite;
}

.stars-1 {
  animation-delay: 0s;
}

.stars-2 {
  background-size: 250px 120px;
  animation-delay: 1s;
  opacity: 0.7;
}

.stars-3 {
  background-size: 180px 90px;
  animation-delay: 2s;
  opacity: 0.5;
}

@keyframes twinkle {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}

/* Gradiente overlay */
.gradient-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 50%, rgba(124, 58, 237, 0.1) 100%);
  pointer-events: none;
}

/* Conteúdo do loader */
.loader-content {
  position: relative;
  z-index: 10;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 40px;
}

/* Logo/Texto */
.loader-logo {
  animation: fadeInUp 0.8s ease-out;
}

.loader-title {
  font-family: 'Starjedi', 'Orbitron', sans-serif;
  font-size: 48px;
  font-weight: normal;
  color: #ffffff;
  letter-spacing: 5px;
  text-transform: lowercase;
  margin: 0;
  text-shadow: 
    0 0 20px rgba(168, 85, 247, 0.8),
    0 0 40px rgba(168, 85, 247, 0.6),
    0 0 60px rgba(168, 85, 247, 0.4);
  animation: glow 2s ease-in-out infinite alternate;
}

.loader-subtitle {
  font-family: 'Roboto', sans-serif;
  font-size: 16px;
  color: rgba(255, 255, 255, 0.7);
  margin: 10px 0 0 0;
  letter-spacing: 2px;
}

@keyframes glow {
  from {
    text-shadow: 
      0 0 20px rgba(168, 85, 247, 0.8),
      0 0 40px rgba(168, 85, 247, 0.6),
      0 0 60px rgba(168, 85, 247, 0.4);
  }
  to {
    text-shadow: 
      0 0 30px rgba(168, 85, 247, 1),
      0 0 60px rgba(168, 85, 247, 0.8),
      0 0 90px rgba(168, 85, 247, 0.6);
  }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Spinner galáctico */
.spinner-container {
  animation: fadeInUp 1s ease-out 0.3s both;
}

.galaxy-spinner {
  position: relative;
  width: 120px;
  height: 120px;
  margin: 0 auto;
}

.spinner-ring {
  position: absolute;
  border: 3px solid transparent;
  border-top-color: #a855f7;
  border-radius: 50%;
  animation: spin 2s linear infinite;
}

.ring-1 {
  width: 120px;
  height: 120px;
  top: 0;
  left: 0;
  border-top-color: #a855f7;
  box-shadow: 0 0 20px rgba(168, 85, 247, 0.5);
}

.ring-2 {
  width: 90px;
  height: 90px;
  top: 15px;
  left: 15px;
  border-top-color: #8b5cf6;
  animation-duration: 1.5s;
  animation-direction: reverse;
  box-shadow: 0 0 15px rgba(139, 92, 246, 0.5);
}

.ring-3 {
  width: 60px;
  height: 60px;
  top: 30px;
  left: 30px;
  border-top-color: #7c3aed;
  animation-duration: 1s;
  box-shadow: 0 0 10px rgba(124, 58, 237, 0.5);
}

.spinner-core {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 30px rgba(168, 85, 247, 0.8);
  animation: pulse 1.5s ease-in-out infinite;
}

.spinner-core i {
  color: white;
  font-size: 18px;
  animation: rotate 2s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes rotate {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(-360deg); }
}

@keyframes pulse {
  0%, 100% {
    transform: translate(-50%, -50%) scale(1);
    box-shadow: 0 0 30px rgba(168, 85, 247, 0.8);
  }
  50% {
    transform: translate(-50%, -50%) scale(1.1);
    box-shadow: 0 0 50px rgba(168, 85, 247, 1);
  }
}

/* Barra de progresso */
.progress-bar-container {
  width: 300px;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  overflow: hidden;
  position: relative;
  animation: fadeInUp 1s ease-out 0.6s both;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 50%, #7c3aed 100%);
  border-radius: 10px;
  box-shadow: 0 0 20px rgba(168, 85, 247, 0.8);
  transition: width 0.3s ease;
  position: relative;
  overflow: hidden;
}

.progress-bar::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.3),
    transparent
  );
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

/* Responsividade */
@media (max-width: 768px) {
  .loader-title {
    font-size: 32px;
    letter-spacing: 3px;
  }
  
  .loader-subtitle {
    font-size: 14px;
  }
  
  .galaxy-spinner {
    width: 100px;
    height: 100px;
  }
  
  .ring-1 {
    width: 100px;
    height: 100px;
  }
  
  .ring-2 {
    width: 75px;
    height: 75px;
    top: 12.5px;
    left: 12.5px;
  }
  
  .ring-3 {
    width: 50px;
    height: 50px;
    top: 25px;
    left: 25px;
  }
  
  .progress-bar-container {
    width: 250px;
  }
}
</style>

