<template>
  <div class="login-card">
    <!-- Efeito de brilho animado -->
    <div class="card-glow"></div>
    <div class="card-shine"></div>
    
    <!-- Partículas flutuantes no card -->
    <div class="card-particles">
      <div class="particle particle-1"></div>
      <div class="particle particle-2"></div>
      <div class="particle particle-3"></div>
    </div>

    <div class="login-header">
      <h2 class="login-title">
        <span class="logo-text">galaxypanel</span>
      </h2>
      <p class="login-subtitle">Comando Supremo da Galáxia</p>
    </div>

    <form @submit.prevent="handleLogin" class="login-form">
      <div class="form-group">
        <label class="form-label">
          <i class="fas fa-user-astronaut label-icon"></i>
          Usuário
        </label>
        <div class="input-wrapper">
          <input
            v-model="form.usuario"
            type="text"
            required
            @blur="validateUsuario"
            @input="clearFieldError('usuario')"
            class="form-input"
            :class="{ 'input-error': errors.usuario }"
            placeholder="Digite seu usuário"
          >
          <div class="input-glow"></div>
        </div>
        <div v-if="errors.usuario" class="error-message">
          <i class="fas fa-exclamation-circle"></i>
          {{ errors.usuario }}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">
          <i class="fas fa-key label-icon"></i>
          Senha
        </label>
        <div class="input-wrapper">
          <input
            v-model="form.senha"
            type="password"
            required
            @blur="validateSenha"
            @input="clearFieldError('senha')"
            class="form-input"
            :class="{ 'input-error': errors.senha }"
            placeholder="Digite sua senha"
          >
          <div class="input-glow"></div>
        </div>
        <div v-if="errors.senha" class="error-message">
          <i class="fas fa-exclamation-circle"></i>
          {{ errors.senha }}
        </div>
      </div>

      <button
        type="submit"
        :disabled="loading"
        class="login-button"
        :class="{ 'loading': loading }"
      >
        <span v-if="!loading" class="button-content">
          <i class="fas fa-rocket-launch"></i>
          <span>Iniciar Jornada</span>
        </span>
        <span v-else class="button-content">
          <i class="fas fa-spinner fa-spin"></i>
          <span>Conectando à Galáxia...</span>
        </span>
        <div class="button-shine"></div>
      </button>
    </form>

    <div v-if="errorMessage" class="alert-error">
      <i class="fas fa-exclamation-triangle"></i>
      {{ errorMessage }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()

const form = ref({
  usuario: '',
  senha: ''
})

const errors = ref({
  usuario: '',
  senha: ''
})

const loading = ref(false)
const errorMessage = ref('')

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

const clearFieldError = (field: 'usuario' | 'senha') => {
  errors.value[field] = ''
  errorMessage.value = ''
}

const handleLogin = async () => {
  errorMessage.value = ''

  const isUsuarioValid = validateUsuario()
  const isSenhaValid = validateSenha()

  if (!isUsuarioValid || !isSenhaValid) {
    return
  }

  loading.value = true

  try {
    const response = await axios.post('/admin/login', {
      username: form.value.usuario,
      password: form.value.senha
    })

    if (response.data.success) {
      const { tokens, user } = response.data.data
      const token = tokens.access_token

      // Salvar token e dados do usuário para admin
      localStorage.setItem('admin_auth_token', token)
      localStorage.setItem('admin_user', JSON.stringify(user))

      router.push('/admin/dashboard')
    } else {
      throw new Error(response.data.message || 'Erro ao fazer login')
    }
  } catch (error: any) {
    errorMessage.value = error.response?.data?.message || 'Erro ao fazer login. Tente novamente.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* Card de Login */
.login-card {
  position: relative;
  width: 100%;
  max-width: 420px;
  padding: 40px 35px;
  background: rgba(15, 15, 35, 0.85);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 24px;
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.4),
    0 0 0 1px rgba(168, 85, 247, 0.1) inset,
    0 0 60px rgba(168, 85, 247, 0.2);
  overflow: hidden;
  animation: cardFloat 6s ease-in-out infinite;
}

@keyframes cardFloat {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

.card-glow {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(168, 85, 247, 0.3) 0%, transparent 70%);
  animation: glowRotate 8s linear infinite;
  pointer-events: none;
}

@keyframes glowRotate {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.card-shine {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.1),
    transparent
  );
  animation: shine 3s ease-in-out infinite;
  pointer-events: none;
}

@keyframes shine {
  0% {
    left: -100%;
  }
  100% {
    left: 100%;
  }
}

.card-particles {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
}

.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  background: rgba(168, 85, 247, 0.6);
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(168, 85, 247, 0.8);
}

.particle-1 {
  top: 20%;
  left: 10%;
  animation: particleFloat 6s ease-in-out infinite;
}

.particle-2 {
  top: 60%;
  right: 15%;
  animation: particleFloat 8s ease-in-out infinite 2s;
}

.particle-3 {
  bottom: 30%;
  left: 20%;
  animation: particleFloat 7s ease-in-out infinite 1s;
}

@keyframes particleFloat {
  0%, 100% {
    transform: translateY(0) translateX(0);
    opacity: 0.3;
  }
  50% {
    transform: translateY(-20px) translateX(10px);
    opacity: 1;
  }
}

/* Header */
.login-header {
  text-align: center;
  margin-bottom: 35px;
  position: relative;
  z-index: 2;
}

.login-title {
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-text {
  font-family: 'Starjedi', 'Orbitron', 'Roboto', sans-serif;
  font-weight: normal;
  font-size: 32px;
  letter-spacing: 4px;
  text-transform: lowercase;
  display: inline-block;
  position: relative;
  background: linear-gradient(135deg, #ffffff 0%, #e0e7ff 30%, #c7d2fe 50%, #a855f7 70%, #8b5cf6 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  background-size: 200% 200%;
  animation: titleFloat 4s ease-in-out infinite, gradientShift 5s ease infinite;
  filter: drop-shadow(0 0 10px rgba(168, 85, 247, 0.8)) drop-shadow(0 0 20px rgba(139, 92, 246, 0.6)) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.9));
}

@keyframes titleFloat {
  0%, 100% {
    transform: translateY(0) scale(1);
  }
  50% {
    transform: translateY(-5px) scale(1.02);
  }
}

@keyframes gradientShift {
  0% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0% 50%;
  }
}

.login-subtitle {
  color: rgba(255, 255, 255, 0.8);
  margin: 12px 0 0;
  font-size: 14px;
  letter-spacing: 0.5px;
}

/* Form */
.login-form {
  display: flex;
  flex-direction: column;
  gap: 22px;
  position: relative;
  z-index: 2;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.3px;
}

.label-icon {
  color: #a855f7;
  font-size: 14px;
}

.input-wrapper {
  position: relative;
}

.form-input {
  width: 100%;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: #ffffff;
  font-size: 15px;
  transition: all 0.3s ease;
  outline: none;
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.form-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input.input-error {
  border-color: rgba(239, 68, 68, 0.8);
  background: rgba(239, 68, 68, 0.1);
}

.input-glow {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.3), rgba(102, 126, 234, 0.3));
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
  z-index: -1;
}

.form-input:focus ~ .input-glow {
  opacity: 1;
}

.error-message {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #fca5a5;
  font-size: 12px;
  margin-top: 4px;
}

/* Button */
.login-button {
  width: 100%;
  padding: 16px;
  margin-top: 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #7c3aed 100%);
  border: none;
  border-radius: 12px;
  color: #ffffff;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
  box-shadow: 
    0 4px 20px rgba(102, 126, 234, 0.5),
    0 0 30px rgba(168, 85, 247, 0.3);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  position: relative;
}

.login-button:hover:not(:disabled) {
  transform: translateY(-3px);
  box-shadow: 
    0 8px 30px rgba(102, 126, 234, 0.7),
    0 0 50px rgba(168, 85, 247, 0.5);
}

.login-button:active:not(:disabled) {
  transform: translateY(-1px);
}

.login-button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.button-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  position: relative;
  z-index: 2;
}

.button-shine {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.3),
    transparent
  );
  transition: left 0.5s ease;
}

.login-button:hover:not(:disabled) .button-shine {
  left: 100%;
}

/* Alert */
.alert-error {
  margin-top: 20px;
  padding: 14px 16px;
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.5);
  border-radius: 12px;
  color: #fca5a5;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  animation: errorPulse 0.5s ease;
  position: relative;
  z-index: 2;
}

@keyframes errorPulse {
  0% {
    transform: scale(0.95);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

/* Responsividade */
@media (max-width: 480px) {
  .login-card {
    padding: 30px 20px;
  }

  .login-title {
    font-size: 24px;
  }
}
</style>