<template>
  <div class="error-page">
    <!-- Estrelas de fundo animadas -->
    <div class="stars-layer stars-1"></div>
    <div class="stars-layer stars-2"></div>
    <div class="stars-layer stars-3"></div>
    
    <!-- Gradiente de fundo -->
    <div class="gradient-overlay"></div>
    
    <!-- Conteúdo -->
    <div class="error-content">
      <!-- Número 404 com efeito -->
      <div class="error-number">
        <span class="number-4">4</span>
        <div class="rocket-container">
          <i class="fas fa-rocket rocket-icon"></i>
        </div>
        <span class="number-4">4</span>
      </div>
      
      <!-- Título e mensagem -->
      <div class="error-text">
        <h1 class="error-title">Página Não Encontrada</h1>
        <p class="error-message">
          A página que você está procurando se perdeu no espaço...
        </p>
        <p class="error-submessage">
          Ela pode ter sido movida, removida ou nunca existiu.
        </p>
      </div>
      
      <!-- Botões de ação -->
      <div class="error-actions">
        <router-link to="/dashboard" class="btn-galaxy btn-primary">
          <i class="fas fa-home"></i>
          <span>Voltar ao Dashboard</span>
        </router-link>
        <button @click="goBack" class="btn-galaxy btn-secondary">
          <i class="fas fa-arrow-left"></i>
          <span>Voltar</span>
        </button>
      </div>
      
      <!-- Partículas flutuantes -->
      <div class="floating-particles">
        <div class="particle particle-1"></div>
        <div class="particle particle-2"></div>
        <div class="particle particle-3"></div>
        <div class="particle particle-4"></div>
        <div class="particle particle-5"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

const goBack = () => {
  if (window.history.length > 1) {
    router.go(-1)
  } else {
    router.push('/dashboard')
  }
}
</script>

<style scoped>
.error-page {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 20px;
}

/* Estrelas animadas - mesmo do preloader */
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
    radial-gradient(2px 2px at 160px 30px, rgba(139, 92, 246, 0.4), transparent),
    radial-gradient(1px 1px at 200px 60px, rgba(124, 58, 237, 0.3), transparent),
    radial-gradient(2px 2px at 240px 90px, rgba(168, 85, 247, 0.4), transparent),
    radial-gradient(1px 1px at 280px 20px, rgba(139, 92, 246, 0.3), transparent),
    radial-gradient(1px 1px at 320px 50px, rgba(124, 58, 237, 0.4), transparent),
    radial-gradient(2px 2px at 360px 80px, rgba(168, 85, 247, 0.3), transparent);
  background-repeat: repeat;
  background-size: 200px 100px;
  animation: twinkle 3s ease-in-out infinite;
  pointer-events: none;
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

/* Conteúdo */
.error-content {
  position: relative;
  z-index: 10;
  text-align: center;
  max-width: 800px;
  width: 100%;
  animation: fadeInUp 0.8s ease-out;
}

/* Número 404 */
.error-number {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-bottom: 40px;
  font-size: 120px;
  font-weight: 700;
  line-height: 1;
  font-family: 'Orbitron', 'Roboto', sans-serif;
}

.number-4 {
  color: #a855f7;
  text-shadow: 
    0 0 20px rgba(168, 85, 247, 0.8),
    0 0 40px rgba(168, 85, 247, 0.6),
    0 0 60px rgba(168, 85, 247, 0.4);
  animation: glow 2s ease-in-out infinite alternate;
}

.rocket-container {
  position: relative;
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.rocket-icon {
  font-size: 80px;
  color: #f59e0b;
  text-shadow: 
    0 0 20px rgba(245, 158, 11, 0.8),
    0 0 40px rgba(245, 158, 11, 0.6);
  animation: rocketFloat 3s ease-in-out infinite;
  transform-origin: center bottom;
}

@keyframes rocketFloat {
  0%, 100% {
    transform: translateY(0) rotate(-15deg);
  }
  50% {
    transform: translateY(-20px) rotate(15deg);
  }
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

/* Texto */
.error-text {
  margin-bottom: 50px;
}

.error-title {
  font-size: 36px;
  font-weight: 600;
  color: #ffffff;
  margin: 0 0 20px 0;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  letter-spacing: 1px;
}

.error-message {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0 0 10px 0;
  line-height: 1.6;
}

.error-submessage {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.7);
  margin: 0;
  line-height: 1.6;
}

/* Botões */
.error-actions {
  display: flex;
  gap: 20px;
  justify-content: center;
  flex-wrap: wrap;
}

.btn-galaxy {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 28px;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.btn-galaxy::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s ease;
}

.btn-galaxy:hover::before {
  left: 100%;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #ffffff;
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 30px rgba(102, 126, 234, 0.6);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  border: 2px solid rgba(168, 85, 247, 0.5);
  backdrop-filter: blur(10px);
}

.btn-secondary:hover {
  background: rgba(168, 85, 247, 0.2);
  border-color: #a855f7;
  transform: translateY(-2px);
  box-shadow: 0 8px 30px rgba(168, 85, 247, 0.4);
}

.btn-galaxy i {
  font-size: 18px;
}

/* Partículas flutuantes */
.floating-particles {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  background: rgba(168, 85, 247, 0.6);
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(168, 85, 247, 0.8);
  animation: float 8s ease-in-out infinite;
}

.particle-1 {
  top: 20%;
  left: 10%;
  animation-delay: 0s;
}

.particle-2 {
  top: 60%;
  left: 20%;
  animation-delay: 2s;
  width: 6px;
  height: 6px;
}

.particle-3 {
  top: 40%;
  right: 15%;
  animation-delay: 4s;
}

.particle-4 {
  bottom: 30%;
  left: 30%;
  animation-delay: 1s;
  width: 5px;
  height: 5px;
}

.particle-5 {
  top: 80%;
  right: 25%;
  animation-delay: 3s;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0) translateX(0);
    opacity: 0.3;
  }
  25% {
    transform: translateY(-30px) translateX(20px);
    opacity: 0.8;
  }
  50% {
    transform: translateY(-60px) translateX(-10px);
    opacity: 1;
  }
  75% {
    transform: translateY(-30px) translateX(-20px);
    opacity: 0.8;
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

/* Responsividade */
@media (max-width: 768px) {
  .error-number {
    font-size: 80px;
    gap: 15px;
  }

  .rocket-container {
    width: 80px;
    height: 80px;
  }

  .rocket-icon {
    font-size: 60px;
  }

  .error-title {
    font-size: 28px;
  }

  .error-message {
    font-size: 16px;
  }

  .error-submessage {
    font-size: 14px;
  }

  .btn-galaxy {
    padding: 12px 24px;
    font-size: 14px;
  }

  .error-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .btn-galaxy {
    width: 100%;
    justify-content: center;
  }
}

@media (max-width: 480px) {
  .error-number {
    font-size: 60px;
    gap: 10px;
  }

  .rocket-container {
    width: 60px;
    height: 60px;
  }

  .rocket-icon {
    font-size: 40px;
  }

  .error-title {
    font-size: 24px;
  }
}
</style>
