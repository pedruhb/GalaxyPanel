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
      <p class="login-subtitle">Expanda Seu Império Digital</p>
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
        :disabled="isLoading"
        class="login-button"
        :class="{ 'loading': isLoading }"
      >
        <span v-if="!isLoading" class="button-content">
          <i class="fas fa-rocket"></i>
          <span>Entrar no Portal</span>
        </span>
        <span v-else class="button-content">
          <i class="fas fa-spinner fa-spin"></i>
          <span>Carregando...</span>
        </span>
        <div class="button-shine"></div>
      </button>
    </form>

    <div v-if="errorMessage" class="alert-error">
      <i class="fas fa-exclamation-triangle"></i>
      {{ errorMessage }}
    </div>

    <!-- Link sutil para login de cliente -->
    <div class="client-link-container">
      <router-link to="/login" class="client-link">
        <i class="fas fa-user"></i>
        <span>Área do Cliente</span>
      </router-link>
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
/* Card Principal */
.login-card {
  position: relative;
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(49, 46, 129, 0.95) 100%);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 24px;
  padding: 40px;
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
    transform: translateY(-5px);
  }
}

/* Efeito de brilho animado no card */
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
  animation: shine 3s infinite;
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

/* Partículas no card */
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
  width: 3px;
  height: 3px;
  background: rgba(168, 85, 247, 0.6);
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(168, 85, 247, 0.8);
  animation: particleFloat 4s ease-in-out infinite;
}

.particle-1 {
  top: 20%;
  left: 10%;
  animation-delay: 0s;
}

.particle-2 {
  top: 60%;
  right: 15%;
  animation-delay: 1.5s;
}

.particle-3 {
  bottom: 30%;
  left: 20%;
  animation-delay: 3s;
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
  gap: 24px;
  position: relative;
  z-index: 2;
}

.form-group {
  position: relative;
}

.form-label {
  display: flex;
  align-items: center;
  color: white;
  margin-bottom: 10px;
  font-weight: 600;
  font-size: 14px;
  letter-spacing: 0.3px;
}

.label-icon {
  margin-right: 10px;
  color: #a855f7;
  font-size: 16px;
  text-shadow: 0 0 10px rgba(168, 85, 247, 0.8);
}

.input-wrapper {
  position: relative;
}

.form-input {
  width: 100%;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(168, 85, 247, 0.4);
  border-radius: 12px;
  color: white;
  font-size: 16px;
  transition: all 0.3s ease;
  position: relative;
  z-index: 1;
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.form-input:focus {
  outline: none;
  border-color: #a855f7;
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 
    0 0 0 4px rgba(168, 85, 247, 0.2),
    0 0 20px rgba(168, 85, 247, 0.4);
  transform: translateY(-2px);
}

.form-input.input-error {
  border-color: rgba(239, 68, 68, 0.8);
  box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.2);
}

.input-glow {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%);
  border-radius: 12px;
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
  z-index: 0;
}

.form-input:focus + .input-glow {
  opacity: 1;
}

.error-message {
  color: #fca5a5;
  font-size: 12px;
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  animation: errorShake 0.3s ease;
}

@keyframes errorShake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}

/* Botão */
.login-button {
  position: relative;
  width: 100%;
  padding: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #7c3aed 100%);
  border: none;
  border-radius: 12px;
  color: white;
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

/* Link sutil para cliente */
.client-link-container {
  margin-top: 28px;
  padding-top: 22px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
  text-align: center;
  position: relative;
  z-index: 2;
}

.client-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.5);
  text-decoration: none;
  font-size: 13px;
  transition: all 0.3s ease;
  padding: 8px 12px;
  border-radius: 8px;
  opacity: 0.7;
}

.client-link:hover {
  color: rgba(255, 255, 255, 0.9);
  background: rgba(168, 85, 247, 0.1);
  opacity: 1;
  transform: translateY(-1px);
  box-shadow: 0 0 15px rgba(168, 85, 247, 0.3);
}

.client-link i {
  font-size: 12px;
}

.client-link span {
  font-weight: 500;
  letter-spacing: 0.3px;
}

/* Responsividade */
@media (max-width: 480px) {
  .login-card {
    padding: 30px 20px;
  }

  .logo-container {
    width: 70px;
    height: 70px;
  }

  .logo-icon {
    font-size: 28px;
  }

  .login-title {
    font-size: 24px;
  }
}
</style>
