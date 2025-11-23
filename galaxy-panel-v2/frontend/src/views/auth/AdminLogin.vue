<template>
  <div>
    <form @submit.prevent="handleLogin" class="space-y-6">
      <div>
        <h3 class="text-lg font-medium text-gray-900 text-center">
          Login Administrador
        </h3>
        <p class="mt-2 text-sm text-gray-600 text-center">
          Entre com suas credenciais para acessar o painel administrativo.
        </p>
      </div>

      <!-- Alert de erro -->
      <div v-if="errorMessage" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
        <div class="flex">
          <div class="flex-shrink-0">
            <i class="fas fa-exclamation-circle"></i>
          </div>
          <div class="ml-3">
            <p class="text-sm">{{ errorMessage }}</p>
          </div>
          <div class="ml-auto pl-3">
            <button
              @click="errorMessage = ''"
              class="inline-flex rounded-md bg-red-50 p-1.5 text-red-500 hover:bg-red-100"
            >
              <i class="fas fa-times text-sm"></i>
            </button>
          </div>
        </div>
      </div>

      <div class="space-y-4">
        <div>
          <label for="usuario" class="block text-sm font-medium text-gray-700">
            Usuário
          </label>
          <div class="mt-1">
            <input
              id="usuario"
              name="usuario"
              type="text"
              autocomplete="username"
              required
              class="block w-full appearance-none rounded-md border border-gray-300 px-3 py-2 placeholder-gray-400 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500"
              placeholder="Digite seu usuário"
              v-model="form.usuario"
            >
          </div>
        </div>

        <div>
          <label for="senha" class="block text-sm font-medium text-gray-700">
            Senha
          </label>
          <div class="mt-1">
            <input
              id="senha"
              name="senha"
              type="password"
              autocomplete="current-password"
              required
              class="block w-full appearance-none rounded-md border border-gray-300 px-3 py-2 placeholder-gray-400 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500"
              placeholder="Digite sua senha"
              v-model="form.senha"
            >
          </div>
        </div>
      </div>

      <div>
        <button
          type="submit"
          :disabled="loading"
          class="group relative flex w-full justify-center rounded-md border border-transparent bg-primary-600 py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span v-if="loading" class="absolute inset-y-0 left-0 flex items-center pl-3">
            <i class="fas fa-spinner fa-spin h-5 w-5 text-primary-500 group-hover:text-primary-400"></i>
          </span>
          {{ loading ? 'Entrando...' : 'Entrar' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const loading = ref(false)
const errorMessage = ref('')
const form = ref({
  usuario: '',
  senha: ''
})

const handleLogin = async () => {
  if (loading.value) return

  loading.value = true
  errorMessage.value = ''

  try {
    // Simulação de login - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Simular sucesso
    localStorage.setItem('auth_token', 'fake_token_admin')
    localStorage.setItem('user', JSON.stringify({ type: 'admin', usuario: form.value.usuario }))

    router.push('/admin/dashboard')
  } catch (error) {
    errorMessage.value = 'Credenciais inválidas. Tente novamente.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* Tailwind CSS já cuida de todos os estilos necessários */
</style>