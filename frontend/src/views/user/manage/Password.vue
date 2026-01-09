<template>
  <div class="dashboard-galaxy">
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-key mr-2"></i>
        Alterar Senha
      </h1>
      <p class="dashboard-subtitle">Atualize sua senha do painel e do servidor</p>
    </div>

    <!-- Card de Alteração de Senha -->
    <div class="action-card">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-lock"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Alterar Senha</h3>
          <p class="action-description">Defina uma nova senha forte para proteger sua conta</p>
        </div>
      </div>
      <div class="action-content">

      <form @submit.prevent="handleChangePassword" class="password-form">
        <!-- Senha Atual -->
        <div class="form-group">
          <label class="form-label">
            <i class="fas fa-lock"></i> Senha Atual
          </label>
          <div class="input-wrapper">
            <input
              :type="showCurrentPassword ? 'text' : 'password'"
              class="form-input"
              v-model="form.currentPassword"
              placeholder="Digite sua senha atual"
              required
            >
            <button
              type="button"
              @click="showCurrentPassword = !showCurrentPassword"
              class="password-toggle"
              tabindex="-1"
            >
              <i :class="showCurrentPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
            </button>
          </div>
        </div>

        <!-- Nova Senha -->
        <div class="form-group">
          <label class="form-label">
            <i class="fas fa-key"></i> Nova Senha
          </label>
          <div class="input-wrapper">
            <input
              :type="showNewPassword ? 'text' : 'password'"
              class="form-input"
              v-model="form.newPassword"
              placeholder="Digite sua nova senha"
              @input="validatePassword"
              required
            >
            <button
              type="button"
              @click="showNewPassword = !showNewPassword"
              class="password-toggle"
              tabindex="-1"
            >
              <i :class="showNewPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
            </button>
          </div>
        </div>

        <!-- Confirmar Nova Senha -->
        <div class="form-group">
          <label class="form-label">
            <i class="fas fa-check-double"></i> Confirmar Nova Senha
          </label>
          <div class="input-wrapper">
            <input
              :type="showConfirmPassword ? 'text' : 'password'"
              class="form-input"
              v-model="form.confirmPassword"
              placeholder="Confirme sua nova senha"
              @input="validatePassword"
              required
            >
            <button
              type="button"
              @click="showConfirmPassword = !showConfirmPassword"
              class="password-toggle"
              tabindex="-1"
            >
              <i :class="showConfirmPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
            </button>
          </div>
        </div>

        <!-- Requisitos da Senha -->
        <div class="password-requirements">
          <h4>Requisitos da senha:</h4>
          <div class="requirements-list">
            <div class="requirement-item" :class="{ 'met': passwordRequirements.length }">
              <i :class="passwordRequirements.length ? 'fas fa-check' : 'fas fa-times'"></i>
              <span>Mínimo de 8 caracteres</span>
            </div>
            <div class="requirement-item" :class="{ 'met': passwordRequirements.uppercase }">
              <i :class="passwordRequirements.uppercase ? 'fas fa-check' : 'fas fa-times'"></i>
              <span>Pelo menos uma letra maiúscula</span>
            </div>
            <div class="requirement-item" :class="{ 'met': passwordRequirements.lowercase }">
              <i :class="passwordRequirements.lowercase ? 'fas fa-check' : 'fas fa-times'"></i>
              <span>Pelo menos uma letra minúscula</span>
            </div>
            <div class="requirement-item" :class="{ 'met': passwordRequirements.number }">
              <i :class="passwordRequirements.number ? 'fas fa-check' : 'fas fa-times'"></i>
              <span>Pelo menos um número</span>
            </div>
            <div class="requirement-item" :class="{ 'met': passwordRequirements.special }">
              <i :class="passwordRequirements.special ? 'fas fa-check' : 'fas fa-times'"></i>
              <span>Pelo menos um caractere especial</span>
            </div>
            <div class="requirement-item" :class="{ 'met': passwordRequirements.match }">
              <i :class="passwordRequirements.match ? 'fas fa-check' : 'fas fa-times'"></i>
              <span>As senhas coincidem</span>
            </div>
          </div>
        </div>


        <!-- Ações -->
        <div class="form-actions">
          <button
            type="submit"
            :disabled="!isFormValid || loading"
            class="btn btn-primary"
          >
            <i v-if="loading" class="fas fa-spinner fa-spin"></i>
            <i v-else class="fas fa-save"></i>
            Alterar Senha
          </button>
        </div>
      </form>
      </div>
    </div>


    <!-- Modal de Confirmação -->
    <div v-if="confirmModal.isOpen" class="custom-modal-overlay" @click="closeConfirmModal">
      <div class="custom-modal" @click.stop>
        <div class="custom-modal-header">
          <div class="modal-icon icon-warning">
            <i class="fas fa-exclamation-triangle"></i>
          </div>
          <h3 class="custom-modal-title">Confirmar Alteração de Senha</h3>
          <button @click="closeConfirmModal" class="custom-modal-close">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="custom-modal-body">
          <p class="modal-description">{{ confirmModal.message }}</p>
        </div>
        <div class="custom-modal-footer">
          <button v-if="confirmModal.showCancel" type="button" @click="closeConfirmModal" class="btn-secondary">
            Cancelar
          </button>
          <button @click="confirmPasswordChange" class="btn-primary">
            Confirmar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'
import axios from 'axios'

const { success, error } = useToast()

// Form state
const form = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// Password visibility toggles
const showCurrentPassword = ref(false)
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)

// Loading state
const loading = ref(false)

// Password requirements validation
const passwordRequirements = ref({
  length: false,
  uppercase: false,
  lowercase: false,
  number: false,
  special: false,
  match: false
})


// Modal de confirmação
const confirmModal = ref({
  isOpen: false,
  message: '',
  showCancel: true
})

// Computed properties
const isFormValid = computed(() => {
  return form.value.currentPassword &&
         form.value.newPassword &&
         form.value.confirmPassword &&
         Object.values(passwordRequirements.value).every(req => req)
})

// Password validation
const validatePassword = () => {
  const password = form.value.newPassword
  const confirm = form.value.confirmPassword

  passwordRequirements.value = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
    match: password === confirm && password.length > 0
  }
}

// Form actions
const resetForm = () => {
  form.value = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  }
  passwordRequirements.value = {
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false,
    match: false
  }
  showCurrentPassword.value = false
  showNewPassword.value = false
  showConfirmPassword.value = false
}

const handleChangePassword = () => {
  if (!isFormValid.value) return

  confirmModal.value.message = `Tem certeza que deseja alterar sua senha? Esta ação irá:

• Atualizar sua senha de login no painel
• Alterar a senha no HestiaCP
• Reconfigurar o emulador automaticamente

Certifique-se de ter anotado a nova senha em local seguro.`
  confirmModal.value.isOpen = true
}

const confirmPasswordChange = async () => {
  loading.value = true
  closeConfirmModal()

  try {
    const response = await axios.post('/user-api/change-password', {
      currentPassword: form.value.currentPassword,
      newPassword: form.value.newPassword
    })

    if (response.data.success) {
      success(response.data.message || 'Senha alterada com sucesso! Você será desconectado em instantes.')

      // Reset form
      resetForm()

      // Logout automático após alguns segundos
      setTimeout(() => {
        // Redirecionar para login ou fazer logout
        window.location.href = '/login'
      }, 3000)
    } else {
      error(response.data.message || 'Erro ao alterar senha.')
    }

  } catch (err: any) {
    console.error('Erro ao alterar senha:', err)

    if (err.response?.data?.message) {
      error(err.response.data.message)
    } else if (err.response?.data?.errors) {
      // Mostrar erros específicos dos campos
      const errors = err.response.data.errors
      if (errors.currentPassword) {
        error(`Senha atual: ${errors.currentPassword}`)
      }
      if (errors.newPassword) {
        error(`Nova senha: ${errors.newPassword}`)
      }
    } else {
      error('Erro ao alterar senha. Tente novamente.')
    }
  } finally {
    loading.value = false
  }
}

const closeConfirmModal = () => {
  confirmModal.value.isOpen = false
}

// Load initial data
const loadPasswordData = async () => {
  try {
    // Simulação - será substituído pela API real
    console.log('Carregando dados de senha...')
  } catch (err) {
    console.error('Erro ao carregar dados:', err)
  }
}

onMounted(() => {
  loadPasswordData()
})
</script>

<style scoped>
/* Header */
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


.password-form {
  display: grid;
  gap: 20px;
}

/* Form Groups */
.form-group {
  display: flex;
  flex-direction: column;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: white;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 8px;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.form-input {
  flex: 1;
  padding: 12px 40px 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
}

.form-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.5);
}

.password-toggle {
  position: absolute;
  right: 12px;
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.3s ease;
}

.password-toggle:hover {
  color: rgba(255, 255, 255, 0.8);
  background: rgba(255, 255, 255, 0.1);
}

/* Password Requirements */
.password-requirements {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
  padding: 20px;
}

.password-requirements h4 {
  color: white;
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 16px 0;
}

.requirements-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.requirement-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: rgba(239, 68, 68, 0.8);
  transition: all 0.3s ease;
}

.requirement-item.met {
  color: rgba(34, 197, 94, 0.9);
}

.requirement-item i {
  font-size: 12px;
  width: 16px;
}


/* Form Actions */
.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
}


/* Botões */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
  min-width: 120px;
  justify-content: center;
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

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

/* Custom Modals */
.custom-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: modalSlideIn 0.3s ease;
}

.custom-modal {
  background: rgba(30, 27, 75, 0.95);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  max-width: 500px;
  width: 90%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.custom-modal-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.modal-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  flex-shrink: 0;
}

.icon-warning { background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); }

.custom-modal-title {
  color: white;
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  flex: 1;
}

.custom-modal-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  padding: 8px;
  border-radius: 6px;
  transition: all 0.3s ease;
}

.custom-modal-close:hover {
  color: white;
  background: rgba(255, 255, 255, 0.1);
}

.custom-modal-body {
  padding: 24px;
}

.modal-description {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  line-height: 1.5;
  margin-bottom: 20px;
}

.custom-modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding: 24px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
  background: rgba(0, 0, 0, 0.1);
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* Action Cards */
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

/* Responsividade */
@media (max-width: 768px) {
  .dashboard-title {
    font-size: 28px;
  }

  .action-card {
    padding: 20px;
  }

  .action-header {
    flex-direction: column;
    text-align: center;
    gap: 16px;
  }

  .requirements-list {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column;
  }

  .btn {
    width: 100%;
    min-width: auto;
  }


  .custom-modal {
    width: 95%;
    max-width: none;
  }

  .custom-modal-header,
  .custom-modal-body,
  .custom-modal-footer {
    padding: 20px;
  }

  .custom-modal-footer {
    flex-direction: column;
  }
}

@media (max-width: 480px) {
  .action-card {
    border-radius: 12px;
  }

  .password-history {
    border-radius: 12px;
  }

  .password-requirements {
    padding: 16px;
  }

  .password-impact {
    padding: 16px;
  }
}
</style>
