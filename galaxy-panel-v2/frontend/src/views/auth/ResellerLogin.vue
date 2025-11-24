<template>
  <div style="background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.2); border-radius: 20px; padding: 30px;">
    <div style="text-align: center; margin-bottom: 30px;">
      <div style="width: 80px; height: 80px; background: linear-gradient(45deg, #667eea, #764ba2); border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
        <i class="fas fa-store" style="color: white; font-size: 30px;"></i>
      </div>
      <h2 style="color: white; font-size: 24px; margin: 0;">
        Galaxy<span style="color: #a855f7;">Panel</span>
      </h2>
      <p style="color: rgba(255,255,255,0.8); margin: 10px 0 0;">Portal de Revendedores</p>
    </div>

    <form @submit.prevent="handleLogin" style="display: flex; flex-direction: column; gap: 20px;">
      <div>
        <label style="color: white; display: block; margin-bottom: 8px; font-weight: 600;">
          <i class="fas fa-user-astronaut" style="margin-right: 8px; color: #a855f7;"></i>
          Usuário
        </label>
        <input
          v-model="form.usuario"
          type="text"
          required
          @blur="validateUsuario"
          @input="clearFieldError('usuario')"
          :style="{
            width: '100%',
            padding: '12px',
            background: 'rgba(255,255,255,0.1)',
            border: errors.usuario ? '1px solid rgba(239, 68, 68, 0.8)' : '1px solid rgba(168, 85, 247, 0.5)',
            borderRadius: '12px',
            color: 'white',
            fontSize: '16px',
            transition: 'all 0.3s'
          }"
          placeholder="Digite seu usuário"
        >
        <div v-if="errors.usuario" style="color: #fca5a5; font-size: 12px; margin-top: 5px;">
          <i class="fas fa-exclamation-circle" style="margin-right: 5px;"></i>
          {{ errors.usuario }}
        </div>
      </div>

      <div>
        <label style="color: white; display: block; margin-bottom: 8px; font-weight: 600;">
          <i class="fas fa-key" style="margin-right: 8px; color: #a855f7;"></i>
          Senha
        </label>
        <input
          v-model="form.senha"
          type="password"
          required
          @blur="validateSenha"
          @input="clearFieldError('senha')"
          :style="{
            width: '100%',
            padding: '12px',
            background: 'rgba(255,255,255,0.1)',
            border: errors.senha ? '1px solid rgba(239, 68, 68, 0.8)' : '1px solid rgba(168, 85, 247, 0.5)',
            borderRadius: '12px',
            color: 'white',
            fontSize: '16px',
            transition: 'all 0.3s'
          }"
          placeholder="Digite sua senha"
        >
        <div v-if="errors.senha" style="color: #fca5a5; font-size: 12px; margin-top: 5px;">
          <i class="fas fa-exclamation-circle" style="margin-right: 5px;"></i>
          {{ errors.senha }}
        </div>
      </div>

      <button
        type="submit"
        :disabled="isLoading"
        :style="{
          width: '100%',
          padding: '14px',
          background: isLoading ? 'rgba(168, 85, 247, 0.5)' : 'linear-gradient(45deg, #667eea, #764ba2)',
          border: 'none',
          borderRadius: '12px',
          color: 'white',
          fontSize: '16px',
          fontWeight: '600',
          cursor: isLoading ? 'not-allowed' : 'pointer',
          transition: 'all 0.3s',
          boxShadow: '0 4px 15px rgba(168, 85, 247, 0.4)'
        }"
        @mouseover="!isLoading && ($event.target.style.transform = 'translateY(-2px)')"
        @mouseleave="!isLoading && ($event.target.style.transform = 'translateY(0)')"
      >
        <span v-if="!isLoading">
          <i class="fas fa-rocket" style="margin-right: 8px;"></i>
          Entrar no Portal
        </span>
        <span v-else>
          <i class="fas fa-spinner fa-spin" style="margin-right: 8px;"></i>
          Carregando...
        </span>
      </button>
    </form>

    <div v-if="errorMessage" style="margin-top: 20px; padding: 12px; background: rgba(239, 68, 68, 0.2); border: 1px solid rgba(239, 68, 68, 0.5); border-radius: 12px; color: #fca5a5; text-align: center;">
      <i class="fas fa-exclamation-triangle" style="margin-right: 8px;"></i>
      {{ errorMessage }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const form = ref({
  usuario: '',
  senha: ''
})

const errors = ref({
  usuario: '',
  senha: ''
})

const isLoading = ref(false)
const errorMessage = ref('')

const validateUsuario = () => {
  const usuario = form.value.usuario.trim()
  if (!usuario) {
    errors.value.usuario = 'Usuário é obrigatório'
    return false
  }
  if (usuario.length < 3) {
    errors.value.usuario = 'Usuário deve ter no mínimo 3 caracteres'
    return false
  }
  if (usuario.length > 20) {
    errors.value.usuario = 'Usuário deve ter no máximo 20 caracteres'
    return false
  }
  if (!/^[a-zA-Z0-9_]+$/.test(usuario)) {
    errors.value.usuario = 'Usuário deve conter apenas letras, números e underscore'
    return false
  }
  errors.value.usuario = ''
  return true
}

const validateSenha = () => {
  const senha = form.value.senha
  if (!senha) {
    errors.value.senha = 'Senha é obrigatória'
    return false
  }
  if (senha.length < 6) {
    errors.value.senha = 'Senha deve ter no mínimo 6 caracteres'
    return false
  }
  if (senha.length > 50) {
    errors.value.senha = 'Senha deve ter no máximo 50 caracteres'
    return false
  }
  errors.value.senha = ''
  return true
}

const clearFieldError = (field: 'usuario' | 'senha') => {
  errors.value[field] = ''
  errorMessage.value = ''
}

const handleLogin = async () => {
  // Limpar mensagens de erro
  errorMessage.value = ''

  // Validar campos
  const isUsuarioValid = validateUsuario()
  const isSenhaValid = validateSenha()

  if (!isUsuarioValid || !isSenhaValid) {
    return
  }

  isLoading.value = true

  try {
    // TODO: Implementar chamada real à API
    // Por enquanto, simular login
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Simular token e dados do usuário
    const fakeToken = 'fake_reseller_token_' + Date.now()
    const fakeUser = {
      id: 1,
      username: form.value.usuario,
      type: 'reseller',
      name: 'Revendedor Teste'
    }

    // Salvar token e dados do usuário
    localStorage.setItem('auth_token', fakeToken)
    localStorage.setItem('user', JSON.stringify(fakeUser))

    // Redirecionar para dashboard
    router.push('/reseller/dashboard')
  } catch (error: any) {
    errorMessage.value = error.response?.data?.message || 'Erro ao fazer login. Tente novamente.'
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.8) !important;
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}
</style>

