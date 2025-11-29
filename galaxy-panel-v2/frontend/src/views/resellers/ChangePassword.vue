<template>
  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-key mr-2"></i>
        Alterar Senha
      </h1>
      <p class="dashboard-subtitle">Mantenha sua conta segura alterando regularmente sua senha</p>
    </div>

    <!-- Card Principal -->
    <div class="action-card">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-shield-alt"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Configurações de Segurança</h3>
          <p class="action-description">Atualize sua senha para manter sua conta protegida</p>
        </div>
      </div>
      <div class="action-content">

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
                :type="showPasswords.current ? 'text' : 'password'"
                class="form-input"
                :class="{ 'error': errors.currentPassword }"
                placeholder="Digite sua senha atual"
                @blur="validateCurrentPassword"
                @input="clearFieldError('currentPassword')"
                required
              >
              <button type="button" class="password-toggle" @click="togglePasswordVisibility('current')">
                <i :class="showPasswords.current ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
              </button>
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
                :type="showPasswords.new ? 'text' : 'password'"
                class="form-input"
                :class="{ 'error': errors.newPassword }"
                placeholder="Digite sua nova senha"
                @blur="validateNewPassword"
                @input="clearFieldError('newPassword')"
                required
              >
              <button type="button" class="password-toggle" @click="togglePasswordVisibility('new')">
                <i :class="showPasswords.new ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
              </button>
            </div>
            <div v-if="errors.newPassword" class="error-message">
              <i class="fas fa-exclamation-circle"></i>
              {{ errors.newPassword }}
            </div>

            <!-- Barra de força da senha -->
            <div class="password-strength">
              <div class="strength-bar">
                <div class="strength-fill" :class="passwordStrength.class" :style="{ width: passwordStrength.width }"></div>
              </div>
              <span class="strength-text">{{ passwordStrength.text }}</span>
            </div>
          </div>

          <!-- Confirmar Nova Senha -->
          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-check-circle mr-2"></i>
              Confirmar Nova Senha
            </label>
            <div class="input-wrapper">
              <input
                v-model="form.confirmPassword"
                :type="showPasswords.confirm ? 'text' : 'password'"
                class="form-input"
                :class="{ 'error': errors.confirmPassword }"
                placeholder="Confirme sua nova senha"
                @blur="validateConfirmPassword"
                @input="clearFieldError('confirmPassword')"
                required
              >
              <button type="button" class="password-toggle" @click="togglePasswordVisibility('confirm')">
                <i :class="showPasswords.confirm ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
              </button>
            </div>
            <div v-if="errors.confirmPassword" class="error-message">
              <i class="fas fa-exclamation-circle"></i>
              {{ errors.confirmPassword }}
            </div>
          </div>

          <!-- Requisitos da senha -->
          <div class="password-requirements">
            <h4>Requisitos da senha:</h4>
            <ul>
              <li :class="{ 'met': requirements.length }">
                <i :class="requirements.length ? 'fas fa-check' : 'fas fa-times'"></i>
                Mínimo de 8 caracteres
              </li>
              <li :class="{ 'met': requirements.uppercase }">
                <i :class="requirements.uppercase ? 'fas fa-check' : 'fas fa-times'"></i>
                Pelo menos uma letra maiúscula
              </li>
              <li :class="{ 'met': requirements.lowercase }">
                <i :class="requirements.lowercase ? 'fas fa-check' : 'fas fa-times'"></i>
                Pelo menos uma letra minúscula
              </li>
              <li :class="{ 'met': requirements.number }">
                <i :class="requirements.number ? 'fas fa-check' : 'fas fa-times'"></i>
                Pelo menos um número
              </li>
              <li :class="{ 'met': requirements.special }">
                <i :class="requirements.special ? 'fas fa-check' : 'fas fa-times'"></i>
                Pelo menos um caractere especial
              </li>
            </ul>
          </div>

          <!-- Ações -->
          <div class="form-actions">
            <button type="submit" :disabled="submitting || !isFormValid" class="btn btn-primary">
              <i v-if="submitting" class="fas fa-spinner fa-spin mr-2"></i>
              <i v-else class="fas fa-save mr-2"></i>
              {{ submitting ? 'Alterando...' : 'Alterar Senha' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from '@/composables/useToast'

const router = useRouter()
const { success, error } = useToast()

// Dados reativos
const submitting = ref(false)
const showPasswords = reactive({
  current: false,
  new: false,
  confirm: false
})

const form = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const errors = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// Força da senha
const passwordStrength = computed(() => {
  const password = form.newPassword
  let score = 0
  let feedback = []

  if (password.length >= 8) score++
  if (/[a-z]/.test(password)) score++
  if (/[A-Z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^A-Za-z\d]/.test(password)) score++

  if (score <= 2) {
    return { width: '33%', class: 'weak', text: 'Fraca' }
  } else if (score <= 4) {
    return { width: '66%', class: 'medium', text: 'Média' }
  } else {
    return { width: '100%', class: 'strong', text: 'Forte' }
  }
})

// Requisitos da senha
const requirements = computed(() => ({
  length: form.newPassword.length >= 8,
  uppercase: /[A-Z]/.test(form.newPassword),
  lowercase: /[a-z]/.test(form.newPassword),
  number: /\d/.test(form.newPassword),
  special: /[^A-Za-z\d]/.test(form.newPassword)
}))

// Validação do formulário
const isFormValid = computed(() => {
  return !errors.currentPassword &&
         !errors.newPassword &&
         !errors.confirmPassword &&
         form.currentPassword &&
         form.newPassword &&
         form.confirmPassword &&
         Object.values(requirements.value).every(req => req)
})

// Funções
const togglePasswordVisibility = (field: string) => {
  showPasswords[field] = !showPasswords[field]
}

const clearFieldError = (field: string) => {
  errors[field] = ''
}

const validateCurrentPassword = () => {
  if (!form.currentPassword.trim()) {
    errors.currentPassword = 'Senha atual é obrigatória'
  } else {
    errors.currentPassword = ''
  }
}

const validateNewPassword = () => {
  errors.newPassword = ''

  if (!form.newPassword) {
    errors.newPassword = 'Nova senha é obrigatória'
    return
  }

  if (form.newPassword.length < 8) {
    errors.newPassword = 'A senha deve ter pelo menos 8 caracteres'
    return
  }

  if (!/[A-Z]/.test(form.newPassword)) {
    errors.newPassword = 'A senha deve conter pelo menos uma letra maiúscula'
    return
  }

  if (!/[a-z]/.test(form.newPassword)) {
    errors.newPassword = 'A senha deve conter pelo menos uma letra minúscula'
    return
  }

  if (!/\d/.test(form.newPassword)) {
    errors.newPassword = 'A senha deve conter pelo menos um número'
    return
  }

  if (!/[^A-Za-z\d]/.test(form.newPassword)) {
    errors.newPassword = 'A senha deve conter pelo menos um caractere especial'
    return
  }

  if (form.newPassword === form.currentPassword) {
    errors.newPassword = 'A nova senha deve ser diferente da atual'
    return
  }
}

const validateConfirmPassword = () => {
  if (!form.confirmPassword) {
    errors.confirmPassword = 'Confirmação de senha é obrigatória'
  } else if (form.confirmPassword !== form.newPassword) {
    errors.confirmPassword = 'As senhas não coincidem'
  } else {
    errors.confirmPassword = ''
  }
}

const handleSubmit = async () => {
  // Validar todos os campos
  validateCurrentPassword()
  validateNewPassword()
  validateConfirmPassword()

  if (!isFormValid.value) {
    error('Corrija os erros no formulário antes de continuar')
    return
  }

  submitting.value = true

  try {
    // Simulação da alteração de senha
    await new Promise(resolve => setTimeout(resolve, 2000))

    success('Senha alterada com sucesso!')

    // Limpar formulário
    form.currentPassword = ''
    form.newPassword = ''
    form.confirmPassword = ''

    // Resetar visibilidade das senhas
    Object.keys(showPasswords).forEach(key => {
      showPasswords[key] = false
    })

    // Redirecionar para o dashboard após alguns segundos
    setTimeout(() => {
      router.push('/resellers/dashboard')
    }, 2000)

  } catch (err) {
    error('Erro ao alterar senha. Tente novamente.')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  // Focar no primeiro campo
  const firstInput = document.querySelector('input[type="password"]') as HTMLInputElement
  if (firstInput) {
    firstInput.focus()
  }
})
</script>

<style scoped>
/* Formulário */
.password-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.form-group {
  width: 100%;
  margin-bottom: 16px;
}

.form-label {
  display: block;
  color: white;
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.input-wrapper {
  position: relative;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
  box-sizing: border-box;
}

.form-input:focus {
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.form-input.error {
  border-color: rgba(239, 68, 68, 0.6);
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
}

.password-toggle {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  padding: 4px;
  transition: color 0.3s ease;
}

.password-toggle:hover {
  color: white;
}

.error-message {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #ef4444;
  font-size: 12px;
  margin-top: 4px;
}

/* Força da senha */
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
  transition: all 0.3s ease;
}

.strength-fill.weak {
  background: linear-gradient(90deg, #ef4444 0%, #dc2626 100%);
}

.strength-fill.medium {
  background: linear-gradient(90deg, #f59e0b 0%, #d97706 100%);
}

.strength-fill.strong {
  background: linear-gradient(90deg, #22c55e 0%, #16a34a 100%);
}

.strength-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

/* Requisitos da senha */
.password-requirements {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.password-requirements h4 {
  color: white;
  margin-bottom: 12px;
  font-size: 14px;
}

.password-requirements ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.password-requirements li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  transition: color 0.3s ease;
}

.password-requirements li.met {
  color: #22c55e;
}

.password-requirements li i {
  font-size: 10px;
  width: 12px;
}

/* Ações */
.form-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 16px;
  margin-top: 32px;
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
  color: white;
  border: 1px solid rgba(168, 85, 247, 0.5);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
}

/* Responsividade */
@media (max-width: 768px) {
  .password-form {
    max-width: 100%;
  }


  .btn {
    min-width: auto;
    width: 100%;
    justify-content: center;
    padding: 16px 20px;
    font-size: 15px;
  }

  .form-actions {
    justify-content: center;
  }
}

/* Dashboard Header */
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

.mb-4 {
  margin-bottom: 24px;
}

.action-card {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  margin-bottom: 32px;
  transition: all 0.3s ease;
}

.action-card:hover {
  border-color: rgba(168, 85, 247, 0.5);
  box-shadow: 0 8px 32px rgba(168, 85, 247, 0.1);
}

.action-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.action-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
}

.action-info {
  flex: 1;
}

.action-title {
  color: white;
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 4px 0;
}

.action-description {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin: 0;
}

.action-content {
  border-top: 1px solid rgba(168, 85, 247, 0.2);
  padding-top: 20px;
}
</style>