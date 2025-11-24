<template>
  <div style="background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.2); border-radius: 20px; padding: 30px;">
    <div style="text-align: center; margin-bottom: 30px;">
      <div style="width: 80px; height: 80px; background: linear-gradient(45deg, #667eea, #764ba2); border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
        <i class="fas fa-rocket" style="color: white; font-size: 30px;"></i>
      </div>
      <h2 style="color: white; font-size: 24px; margin: 0;">
        Galaxy<span style="color: #a855f7;">Panel</span>
      </h2>
      <p style="color: rgba(255,255,255,0.8); margin: 10px 0 0;">Portal de Administração Cósmica</p>
    </div>

    <form @submit.prevent="handleLogin" style="display: flex; flex-direction: column; gap: 20px;">
      <div>
        <label style="color: white; display: block; margin-bottom: 8px; font-weight: 600;">
          <i class="fas fa-user-astronaut" style="margin-right: 8px; color: #a855f7;"></i>
          Usuário Cósmico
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
          placeholder="Digite seu usuário galáctico"
        >
        <div v-if="errors.usuario" style="color: #fca5a5; font-size: 12px; margin-top: 5px;">
          <i class="fas fa-exclamation-circle" style="margin-right: 5px;"></i>
          {{ errors.usuario }}
        </div>
      </div>

      <div>
        <label style="color: white; display: block; margin-bottom: 8px; font-weight: 600;">
          <i class="fas fa-key" style="margin-right: 8px; color: #a855f7;"></i>
          Senha Estelar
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
          placeholder="Digite sua senha cósmica"
        >
        <div v-if="errors.senha" style="color: #fca5a5; font-size: 12px; margin-top: 5px;">
          <i class="fas fa-exclamation-circle" style="margin-right: 5px;"></i>
          {{ errors.senha }}
        </div>
        <div v-if="form.senha && !errors.senha" style="color: #86efac; font-size: 12px; margin-top: 5px;">
          <i class="fas fa-check-circle" style="margin-right: 5px;"></i>
          Senha válida
        </div>
      </div>

      <button
        type="submit"
        :disabled="loading"
        style="width: 100%; padding: 14px; background: linear-gradient(45deg, #667eea, #764ba2); color: white; border: none; border-radius: 12px; font-weight: bold; cursor: pointer; transition: all 0.3s;"
        :style="{ opacity: loading ? '0.5' : '1' }"
      >
        <span v-if="loading">
          <i class="fas fa-spinner fa-spin" style="margin-right: 8px;"></i>
          Conectando à Galáxia...
        </span>
        <span v-else>
          <i class="fas fa-rocket-launch" style="margin-right: 8px;"></i>
          Iniciar Jornada
        </span>
      </button>
    </form>

    <div v-if="errorMessage" style="margin-top: 20px; padding: 12px; background: rgba(239, 68, 68, 0.2); border: 1px solid rgba(239, 68, 68, 0.5); border-radius: 12px; color: #fca5a5;">
      <i class="fas fa-exclamation-triangle" style="margin-right: 8px;"></i>
      {{ errorMessage }}
    </div>

    <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.2);">
      <p style="color: rgba(255,255,255,0.6); font-size: 12px;">
        <i class="fas fa-shield-alt" style="margin-right: 6px; color: #a855f7;"></i>
        Portal Seguro GalaxyServers v2.0
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const loading = ref(false)
const errorMessage = ref('')
const errors = ref({
  usuario: '',
  senha: ''
})
const form = ref({
  usuario: '',
  senha: ''
})

// Validação de usuário
const validateUsuario = () => {
  const usuario = form.value.usuario.trim()
  
  if (!usuario) {
    errors.value.usuario = 'O usuário é obrigatório'
    return false
  }
  
  if (usuario.length < 3) {
    errors.value.usuario = 'O usuário deve ter pelo menos 3 caracteres'
    return false
  }
  
  if (usuario.length > 20) {
    errors.value.usuario = 'O usuário deve ter no máximo 20 caracteres'
    return false
  }
  
  if (!/^[a-zA-Z0-9_]+$/.test(usuario)) {
    errors.value.usuario = 'O usuário deve conter apenas letras, números e underscore'
    return false
  }
  
  errors.value.usuario = ''
  return true
}

// Validação de senha
const validateSenha = () => {
  const senha = form.value.senha
  
  if (!senha) {
    errors.value.senha = 'A senha é obrigatória'
    return false
  }
  
  if (senha.length < 6) {
    errors.value.senha = 'A senha deve ter pelo menos 6 caracteres'
    return false
  }
  
  if (senha.length > 50) {
    errors.value.senha = 'A senha deve ter no máximo 50 caracteres'
    return false
  }
  
  errors.value.senha = ''
  return true
}

// Limpar erro de campo específico
const clearFieldError = (field: 'usuario' | 'senha') => {
  errors.value[field] = ''
}

// Validação geral antes de submeter
const validateForm = () => {
  const usuarioValid = validateUsuario()
  const senhaValid = validateSenha()
  return usuarioValid && senhaValid
}

const handleLogin = async () => {
  if (loading.value) return

  // Validar formulário antes de enviar
  if (!validateForm()) {
    errorMessage.value = 'Por favor, corrija os erros no formulário'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    // Simulação de login cósmico
    await new Promise(resolve => setTimeout(resolve, 2000))

    // Simular validação básica
    if (form.value.usuario && form.value.senha) {
      // Simular sucesso
      localStorage.setItem('auth_token', 'galaxy_token_admin')
      localStorage.setItem('user', JSON.stringify({
        type: 'admin',
        usuario: form.value.usuario,
        galaxy_level: 'commander'
      }))

      // Redirecionar para dashboard
      router.push('/admin/dashboard')
    } else {
      throw new Error('Credenciais cósmicas inválidas')
    }
  } catch (error) {
    errorMessage.value = 'Credenciais cósmicas inválidas. Tente novamente.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* Tailwind CSS já cuida de todos os estilos necessários */
</style>