<template>
  <div class="min-h-screen bg-gray-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-md w-full space-y-8">
      <!-- Logo/Brand Section -->
      <div class="text-center">
        <div class="galaxy-gradient w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <i class="fas fa-rocket text-white text-2xl"></i>
        </div>
        <h2 class="text-3xl font-extrabold text-gray-900">
          GalaxyServers
        </h2>
        <p class="mt-2 text-sm text-gray-600">
          {{ subtitle }}
        </p>
      </div>

      <!-- Login Form Card -->
      <div class="bg-white py-8 px-6 shadow-xl rounded-lg border border-gray-200">
        <slot></slot>
      </div>

      <!-- Footer -->
      <div class="text-center">
        <p class="text-sm text-gray-500">
          © 2025 GalaxyServers. Todos os direitos reservados.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const subtitle = computed(() => {
  const path = route.path
  if (path.includes('/admin/login')) {
    return 'Sistema de Administração GalaxyServers'
  } else if (path.includes('/login')) {
    return 'Acesse sua conta GalaxyServers'
  } else if (path.includes('/reseller/login')) {
    return 'Área do Revendedor GalaxyServers'
  }
  return 'Sistema de Hospedagem Habbo GalaxyServers'
})
</script>

<style scoped>
.galaxy-gradient {
  background: linear-gradient(45deg, #667eea, #764ba2, #9b92ff);
}
</style>