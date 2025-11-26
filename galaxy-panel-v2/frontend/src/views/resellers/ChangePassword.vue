<template>
  <!-- Alterar Senha Revendedor -->
  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-key mr-2"></i>
        Alterar Senha
      </h1>
      <p class="dashboard-subtitle">Mantenha sua conta segura alterando regularmente sua senha</p>
    </div>

    <!-- Card Principal -->
    <div class="galaxy-card mb-4">
      <div class="card-glow"></div>
      <div class="card-body">
        <div class="card-header-galaxy">
          <h3 class="card-title-galaxy">
            <i class="fas fa-shield-alt mr-2"></i>
            Configurações de Segurança
          </h3>
          <p class="card-subtitle-galaxy">Atualize sua senha para manter sua conta protegida</p>
        </div>

        <form @submit.prevent="handleSubmit" class="password-form">
          <!-- Senha Atual -->
          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-lock mr-2"></i>
              Senha Atual
            </label>
            <div class="input-wrapper">
              <input
                v-model="form.currentPassword"
                type="password"
                class="galaxy-input"
                :class="{ 'error': errors.currentPassword }"
                placeholder="Digite sua senha atual"
                @blur="validateCurrentPassword"
                @input="clearFieldError('currentPassword')"
                required
              >
              <div class="input-icon">
                <i class="fas fa-eye" @click="togglePasswordVisibility('current')" v-if="!showPasswords.current"></i>
                <i class="fas fa-eye-slash" @click="togglePasswordVisibility('current')" v-else></i>
              </div>
            </div>
            <div v-if="errors.currentPassword" class="error-message">
              <i class="fas fa-exclamation-circle"></i>
              {{ errors.currentPassword }}
            </div>
          </div>

          <!-- Nova Senha -->
          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-key mr-2"></i>
              Nova Senha
            </label>
            <div class="input-wrapper">
              <input
                v-model="form.newPassword"
                type="password"
                class="galaxy-input"
                :class="{ 'error': errors.newPassword }"
                placeholder="Digite sua nova senha"
                @blur="validateNewPassword"
                @input="clearFieldError('newPassword')"
                required
              >
              <div class="input-icon">
                <i class="fas fa-eye" @click="togglePasswordVisibility('new')" v-if="!showPasswords.new"></i>
                <i class="fas fa-eye-slash" @click="togglePasswordVisibility('new')" v-else></i>
              </div>
            </div>
            <div v-if="errors.newPassword" class="error-message">
              <i class="fas fa-exclamation-circle"></i>
              {{ errors.newPassword }}
            </div>
            <div v-if="form.newPassword && !errors.newPassword" class="success-message">
              <i class="fas fa-check-circle"></i>
              Senha forte e válida
            </div>
            <!-- Barra de força da senha -->
            <div v-if="form.newPassword" class="password-strength">
              <div class="strength-bar">
                <div class="strength-fill" :style="{ width: passwordStrength.percentage + '%' }" :class="passwordStrength.class"></div>
              </div>
              <span class="strength-text">{{ passwordStrength.text }}</span>
            </div>
          </div>

          <!-- Confirmar Nova Senha -->
          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-check-double mr-2"></i>
              Confirmar Nova Senha
            </label>
            <div class="input-wrapper">
              <input
                v-model="form.confirmPassword"
                type="password"
                class="galaxy-input"
                :class="{ 'error': errors.confirmPassword }"
                placeholder="Confirme sua nova senha"
                @blur="validateConfirmPassword"
                @input="clearFieldError('confirmPassword')"
                required
              >
              <div class="input-icon">
                <i class="fas fa-eye" @click="togglePasswordVisibility('confirm')" v-if="!showPasswords.confirm"></i>
                <i class="fas fa-eye-slash" @click="togglePasswordVisibility('confirm')" v-else></i>
              </div>
            </div>
            <div v-if="errors.confirmPassword" class="error-message">
              <i class="fas fa-exclamation-circle"></i>
              {{ errors.confirmPassword }}
            </div>
            <div v-if="form.confirmPassword && form.newPassword === form.confirmPassword && !errors.confirmPassword" class="success-message">
              <i class="fas fa-check-circle"></i>
              Senhas coincidem
            </div>
          </div>

          <!-- Botões de Ação -->
          <div class="form-actions">
            <button
              type="button"
              class="galaxy-btn galaxy-btn-secondary"
              @click="$router.back()"
              :disabled="loading"
            >
              <i class="fas fa-arrow-left mr-2"></i>
              Voltar
            </button>
            <button
              type="submit"
              class="galaxy-btn galaxy-btn-primary"
              :disabled="loading || !isFormValid"
            >
              <span v-if="loading">
                <i class="fas fa-spinner fa-spin mr-2"></i>
                Alterando Senha...
              </span>
              <span v-else>
                <i class="fas fa-save mr-2"></i>
                Alterar Senha
              </span>
            </button>
          </div>
        </form>

        <!-- Mensagem de Sucesso/Erro -->
        <div v-if="message" class="alert-message" :class="messageType">
          <i :class="messageIcon"></i>
          {{ message }}
        </div>
      </div>
    </div>

    <!-- Dicas de Segurança -->
    <div class="galaxy-card security-tips-card">
      <div class="card-glow"></div>
      <div class="card-body">
        <div class="card-header-galaxy">
          <h3 class="card-title-galaxy">
            <i class="fas fa-lightbulb mr-2"></i>
            Dicas de Segurança
          </h3>
          <p class="card-subtitle-galaxy">Mantenha sua conta sempre segura</p>
        </div>
        <div class="tips-list">
          <div class="tip-item">
            <i class="fas fa-check-circle tip-icon"></i>
            <span>Use pelo menos 8 caracteres</span>
          </div>
          <div class="tip-item">
            <i class="fas fa-check-circle tip-icon"></i>
            <span>Combine letras maiúsculas e minúsculas</span>
          </div>
          <div class="tip-item">
            <i class="fas fa-check-circle tip-icon"></i>
            <span>Inclua números e símbolos especiais</span>
          </div>
          <div class="tip-item">
            <i class="fas fa-check-circle tip-icon"></i>
            <span>Não use informações pessoais óbvias</span>
          </div>
          <div class="tip-item">
            <i class="fas fa-check-circle tip-icon"></i>
            <span>Altere sua senha regularmente</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'

// Router
const router = useRouter()

// Form state
const form = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// Validation errors
const errors = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// UI state
const loading = ref(false)
const message = ref('')
const messageType = ref('')
const showPasswords = ref({
  current: false,
  new: false,
  confirm: false
})

// Computed properties
const isFormValid = computed(() => {
  return form.value.currentPassword &&
         form.value.newPassword &&
         form.value.confirmPassword &&
         !errors.value.currentPassword &&
         !errors.value.newPassword &&
         !errors.value.confirmPassword &&
         form.value.newPassword === form.value.confirmPassword
})

const passwordStrength = computed(() => {
  const password = form.value.newPassword
  if (!password) return { percentage: 0, text: '', class: '' }

  let score = 0
  let feedback = []

  // Length check
  if (password.length >= 8) score += 25
  else feedback.push('Pelo menos 8 caracteres')

  // Lowercase check
  if (/[a-z]/.test(password)) score += 25
  else feedback.push('Letras minúsculas')

  // Uppercase check
  if (/[A-Z]/.test(password)) score += 25
  else feedback.push('Letras maiúsculas')

  // Numbers and symbols check
  if (/[\d\W]/.test(password)) score += 25
  else feedback.push('Números ou símbolos')

  let strength = { percentage: score, text: '', class: '' }

  if (score < 25) {
    strength.text = 'Muito fraca'
    strength.class = 'weak'
  } else if (score < 50) {
    strength.text = 'Fraca'
    strength.class = 'weak'
  } else if (score < 75) {
    strength.text = 'Média'
    strength.class = 'medium'
  } else if (score < 100) {
    strength.text = 'Forte'
    strength.class = 'strong'
  } else {
    strength.text = 'Muito forte'
    strength.class = 'very-strong'
  }

  return strength
})

const messageIcon = computed(() => {
  return messageType.value === 'success' ? 'fas fa-check-circle' :
         messageType.value === 'error' ? 'fas fa-exclamation-triangle' :
         'fas fa-info-circle'
})

// Methods
const validateCurrentPassword = () => {
  const password = form.value.currentPassword.trim()

  if (!password) {
    errors.value.currentPassword = 'A senha atual é obrigatória'
    return false
  }

  errors.value.currentPassword = ''
  return true
}

const validateNewPassword = () => {
  const password = form.value.newPassword

  if (!password) {
    errors.value.newPassword = 'A nova senha é obrigatória'
    return false
  }

  if (password.length < 8) {
    errors.value.newPassword = 'A senha deve ter pelo menos 8 caracteres'
    return false
  }

  if (password.length > 50) {
    errors.value.newPassword = 'A senha deve ter no máximo 50 caracteres'
    return false
  }

  if (password === form.value.currentPassword) {
    errors.value.newPassword = 'A nova senha deve ser diferente da atual'
    return false
  }

  // Check for at least one lowercase, one uppercase, one number or symbol
  const hasLowerCase = /[a-z]/.test(password)
  const hasUpperCase = /[A-Z]/.test(password)
  const hasNumberOrSymbol = /[\d\W]/.test(password)

  if (!hasLowerCase || !hasUpperCase || !hasNumberOrSymbol) {
    errors.value.newPassword = 'A senha deve conter letras maiúsculas, minúsculas e números/símbolos'
    return false
  }

  errors.value.newPassword = ''
  return true
}

const validateConfirmPassword = () => {
  const confirmPassword = form.value.confirmPassword
  const newPassword = form.value.newPassword

  if (!confirmPassword) {
    errors.value.confirmPassword = 'A confirmação da senha é obrigatória'
    return false
  }

  if (confirmPassword !== newPassword) {
    errors.value.confirmPassword = 'As senhas não coincidem'
    return false
  }

  errors.value.confirmPassword = ''
  return true
}

const clearFieldError = (field: keyof typeof errors.value) => {
  errors.value[field] = ''
}

const togglePasswordVisibility = (field: 'current' | 'new' | 'confirm') => {
  showPasswords.value[field] = !showPasswords.value[field]
}

const validateForm = () => {
  const currentValid = validateCurrentPassword()
  const newValid = validateNewPassword()
  const confirmValid = validateConfirmPassword()

  return currentValid && newValid && confirmValid
}

const handleSubmit = async () => {
  if (loading.value) return

  if (!validateForm()) {
    message.value = 'Por favor, corrija os erros no formulário'
    messageType.value = 'error'
    return
  }

  loading.value = true
  message.value = ''

  try {
    // Simulação da API call
    await new Promise(resolve => setTimeout(resolve, 2000))

    // Aqui seria feita a chamada real para a API
    // const response = await api.changePassword({
    //   currentPassword: form.value.currentPassword,
    //   newPassword: form.value.newPassword
    // })

    // Simular sucesso
    message.value = 'Senha alterada com sucesso! Você será redirecionado em instantes.'
    messageType.value = 'success'

    // Limpar formulário
    form.value = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }

    // Redirecionar após sucesso
    setTimeout(() => {
      router.push('/reseller/dashboard')
    }, 3000)

  } catch (error) {
    message.value = 'Erro ao alterar senha. Verifique sua senha atual e tente novamente.'
    messageType.value = 'error'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  // Foco no primeiro campo
  const firstInput = document.querySelector('input[type="password"]') as HTMLInputElement
  if (firstInput) firstInput.focus()
})
</script>

<style scoped>

.dashboard-header {
  margin-top: 0;
  margin-bottom: 30px;
}

.dashboard-title {
  color: white;
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
  text-shadow: 0 2px 20px rgba(168, 85, 247, 0.5);
  display: flex;
  align-items: center;
}

.dashboard-subtitle {
  color: rgba(255, 255, 255, 0.7);
  font-size: 16px;
  margin: 0;
}

.mr-2 {
  margin-right: 8px;
}

.mb-6 {
  margin-bottom: 24px;
}

/* Galaxy Card Styles */
.galaxy-card {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.8) 0%, rgba(49, 46, 129, 0.8) 100%);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  position: relative;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.2);
  margin-bottom: 24px;
}

.galaxy-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 40px rgba(168, 85, 247, 0.4);
  border-color: rgba(168, 85, 247, 0.5);
}

.card-glow {
  position: absolute;
  top: -50%;
  right: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(168, 85, 247, 0.1) 0%, transparent 70%);
  pointer-events: none;
  animation: pulse 3s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.1); }
}

.card-header-galaxy {
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.card-title-galaxy {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
}

.card-subtitle-galaxy {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  margin: 0;
}

.card-body {
  position: relative;
  z-index: 1;
}

/* Form Styles */
.password-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.form-group {
  position: relative;
}

.form-label {
  color: white;
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  font-size: 14px;
  display: flex;
  align-items: center;
}

.input-wrapper {
  position: relative;
}

.galaxy-input {
  width: 100%;
  padding: 12px 45px 12px 12px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.5);
  border-radius: 12px;
  color: white;
  font-size: 16px;
  transition: all 0.3s ease;
}

.galaxy-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.8);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.2);
  background: rgba(255, 255, 255, 0.15);
}

.galaxy-input::placeholder {
  color: rgba(255, 255, 255, 0.5);
}

.galaxy-input.error {
  border-color: rgba(239, 68, 68, 0.8);
}

.galaxy-input.error:focus {
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.2);
}

.input-icon {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  transition: color 0.3s ease;
}

.input-icon:hover {
  color: rgba(168, 85, 247, 0.8);
}

.error-message {
  color: #fca5a5;
  font-size: 12px;
  margin-top: 5px;
  display: flex;
  align-items: center;
  gap: 5px;
}

.success-message {
  color: #86efac;
  font-size: 12px;
  margin-top: 5px;
  display: flex;
  align-items: center;
  gap: 5px;
}

/* Password Strength */
.password-strength {
  margin-top: 8px;
}

.strength-bar {
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 4px;
}

.strength-fill {
  height: 100%;
  border-radius: 2px;
  transition: all 0.3s ease;
}

.strength-fill.weak {
  background: linear-gradient(90deg, #ef4444, #dc2626);
}

.strength-fill.medium {
  background: linear-gradient(90deg, #f59e0b, #d97706);
}

.strength-fill.strong {
  background: linear-gradient(90deg, #22c55e, #16a34a);
}

.strength-fill.very-strong {
  background: linear-gradient(90deg, #22c55e, #16a34a);
}

.strength-text {
  color: rgba(255, 255, 255, 0.7);
  font-size: 11px;
  font-weight: 500;
}

/* Form Actions */
.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.galaxy-btn {
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 120px;
}

.galaxy-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.galaxy-btn-primary {
  background: linear-gradient(45deg, #667eea, #764ba2);
  color: white;
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
}

.galaxy-btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 25px rgba(102, 126, 234, 0.6);
}

.galaxy-btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: 1px solid rgba(168, 85, 247, 0.5);
}

.galaxy-btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(168, 85, 247, 0.8);
}

/* Alert Messages */
.alert-message {
  margin-top: 20px;
  padding: 12px 16px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.alert-message.success {
  background: rgba(34, 197, 94, 0.2);
  border: 1px solid rgba(34, 197, 94, 0.5);
  color: #86efac;
}

.alert-message.error {
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.5);
  color: #fca5a5;
}

/* Security Tips */
.security-tips-card {
  margin-top: 24px;
}

.tips-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tip-item {
  display: flex;
  align-items: center;
  gap: 12px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
}

.tip-icon {
  color: #22c55e;
  font-size: 16px;
  min-width: 16px;
}

/* Responsividade */
@media (max-width: 768px) {
  .dashboard-title {
    font-size: 28px;
  }

  .form-actions {
    flex-direction: column-reverse;
  }

  .galaxy-btn {
    width: 100%;
  }

  .tips-list {
    gap: 8px;
  }
}
</style>
