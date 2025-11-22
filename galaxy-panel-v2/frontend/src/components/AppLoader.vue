<template>
  <div v-if="loading" class="app-loader">
    <div class="loader-overlay">
      <div class="spinner">
        <div class="spinner-inner"></div>
      </div>
      <div class="loader-text">Carregando GalaxyPanel...</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

const loading = ref(true)

onMounted(() => {
  // Simular tempo de carregamento
  setTimeout(() => {
    loading.value = false
  }, 1000)
})
</script>

<style scoped>
.app-loader {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 9999;
  background: rgba(0, 0, 0, 0.8);
}

.loader-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  color: white;
}

.spinner {
  width: 50px;
  height: 50px;
  margin: 0 auto 20px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top-color: #fff;
  animation: spin 1s ease-in-out infinite;
}

.spinner-inner {
  width: 30px;
  height: 30px;
  margin: 6px;
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-radius: 50%;
  border-top-color: transparent;
  animation: spin 0.8s linear infinite reverse;
}

.loader-text {
  font-size: 16px;
  font-weight: 300;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
