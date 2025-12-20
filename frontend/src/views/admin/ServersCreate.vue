<template>
  <div class="dashboard-galaxy">
    <div class="dashboard-header">
      <h1 class="dashboard-title">
        <i class="fas fa-plus-circle mr-2"></i>
        Criar Servidor
      </h1>
      <p class="dashboard-subtitle">Preencha os dados abaixo para criar um novo servidor</p>
    </div>

    <!-- Formulário -->
    <div class="action-card">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-server"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Criar Servidor</h3>
          <p class="action-description">Preencha os dados abaixo para criar um novo servidor</p>
        </div>
      </div>
      <div class="action-content">

      <form @submit.prevent="handleCreateServer">
        <div class="form-grid">
          <!-- Informações de Acesso -->
          <div class="form-group">
            <label class="form-label" :class="{ 'error': !isFieldValid('username') }">
              <i class="fas fa-user"></i> Usuário
            </label>
            <input
              type="text"
              class="form-input"
              :class="{ 'error': !isFieldValid('username') }"
              v-model="form.username"
              placeholder="Usuário de login"
              @blur="markFieldTouched('username')"
              @input="validateField('username', ($event.target as HTMLInputElement)?.value || '')"
              required
            >
            <div v-if="!isFieldValid('username')" class="field-error">
              <i class="fas fa-exclamation-circle"></i>
              {{ formErrors.username }}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" :class="{ 'error': !isFieldValid('password') }">
              <i class="fas fa-lock"></i> Senha
            </label>
            <input
              type="password"
              class="form-input"
              :class="{ 'error': !isFieldValid('password') }"
              v-model="form.password"
              placeholder="Senha"
              @blur="markFieldTouched('password')"
              @input="validateField('password', ($event.target as HTMLInputElement)?.value || '')"
              required
            >
            <div v-if="!isFieldValid('password')" class="field-error">
              <i class="fas fa-exclamation-circle"></i>
              {{ formErrors.password }}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" :class="{ 'error': !isFieldValid('client_email') }">
              <i class="fas fa-envelope"></i> Email Cliente
            </label>
            <input
              type="email"
              class="form-input"
              :class="{ 'error': !isFieldValid('client_email') }"
              v-model="form.client_email"
              placeholder="email@exemplo.com"
              @blur="markFieldTouched('client_email')"
              @input="validateField('client_email', ($event.target as HTMLInputElement)?.value || '')"
              required
            >
            <div v-if="!isFieldValid('client_email')" class="field-error">
              <i class="fas fa-exclamation-circle"></i>
              {{ formErrors.client_email }}
            </div>
          </div>

          <!-- Informações do Hotel -->
          <div class="form-group">
            <label class="form-label" :class="{ 'error': !isFieldValid('hotel_name') }">
              <i class="fas fa-hotel"></i> Nome Hotel
            </label>
            <input
              type="text"
              class="form-input"
              :class="{ 'error': !isFieldValid('hotel_name') }"
              v-model="form.hotel_name"
              placeholder="Nome do hotel"
              @blur="markFieldTouched('hotel_name')"
              @input="validateField('hotel_name', ($event.target as HTMLInputElement)?.value || '')"
              required
            >
            <div v-if="!isFieldValid('hotel_name')" class="field-error">
              <i class="fas fa-exclamation-circle"></i>
              {{ formErrors.hotel_name }}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" :class="{ 'error': !isFieldValid('hotel_url') }">
              <i class="fas fa-globe"></i> URL
            </label>
            <input
              type="text"
              class="form-input"
              :class="{ 'error': !isFieldValid('hotel_url') }"
              v-model="form.hotel_url"
              placeholder="exemplo.com ou https://exemplo.com"
              @blur="markFieldTouched('hotel_url')"
              @input="validateField('hotel_url', ($event.target as HTMLInputElement)?.value || '')"
              required
            >
            <div v-if="!isFieldValid('hotel_url')" class="field-error">
              <i class="fas fa-exclamation-circle"></i>
              {{ formErrors.hotel_url }}
            </div>
          </div>

          <!-- Configurações Técnicas -->
          <div class="form-group">
            <label class="form-label" :class="{ 'error': !isFieldValid('plan_id') }">
              <i class="fas fa-box"></i> Plano
            </label>
            <div class="custom-select-wrapper" :class="{ 'error': !isFieldValid('plan_id') }">
              <div
                class="custom-select"
                data-select="plan_id"
                @click="toggleSelect('plan_id')"
                :class="{ 'open': selectOpen.plan_id }"
              >
                <div class="custom-select-value">
                  <span v-if="!form.plan_id" class="placeholder">Selecione um plano</span>
                  <span v-else class="selected-value">
                    {{ plans.find(p => p.id === parseInt(form.plan_id))?.nome }} - ({{ plans.find(p => p.id === parseInt(form.plan_id))?.hestia_code }})
                  </span>
                </div>
                <div class="custom-select-arrow">
                  <i class="fas fa-chevron-down" :class="{ 'rotated': selectOpen.plan_id }"></i>
                </div>
              </div>
              <div class="custom-select-dropdown" v-show="selectOpen.plan_id">
                <div
                  class="custom-select-option"
                  v-for="plan in plans"
                  :key="plan.id"
                  @click="selectOption('plan_id', plan.id.toString())"
                  :class="{ 'selected': parseInt(form.plan_id) === plan.id }"
                >
                  {{ plan.nome }} - ({{ plan.hestia_code }})
                </div>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-user-tag"></i> Tipo de Proprietário
            </label>
            <div class="custom-select-wrapper">
              <div
                class="custom-select"
                data-select="owner_type"
                @click="toggleSelect('owner_type')"
                :class="{ 'open': selectOpen.owner_type }"
              >
                <div class="custom-select-value">
                  <span v-if="!form.owner_type" class="placeholder">Selecione o tipo</span>
                  <span v-else class="selected-value">
                    {{ form.owner_type === 'admin' ? 'Administrador' : 'Revendedor' }}
                  </span>
                </div>
                <div class="custom-select-arrow">
                  <i class="fas fa-chevron-down" :class="{ 'rotated': selectOpen.owner_type }"></i>
                </div>
              </div>
              <div class="custom-select-dropdown" v-show="selectOpen.owner_type">
                <div
                  class="custom-select-option"
                  @click="selectOption('owner_type', 'admin')"
                  :class="{ 'selected': form.owner_type === 'admin' }"
                >
                  Administrador
                </div>
                <div
                  class="custom-select-option"
                  @click="selectOption('owner_type', 'reseller')"
                  :class="{ 'selected': form.owner_type === 'reseller' }"
                >
                  Revendedor
                </div>
              </div>
            </div>
          </div>

          <!-- Revendedor (condicional) -->
          <div class="form-group" v-if="form.owner_type === 'reseller'">
            <label class="form-label">
              <i class="fas fa-store"></i> Selecionar Revendedor
            </label>
            <div class="custom-select-wrapper">
              <div
                class="custom-select"
                data-select="reseller"
                @click="toggleSelect('reseller')"
                :class="{ 'open': selectOpen.reseller }"
              >
                <div class="custom-select-value">
                  <span v-if="!form.reseller_id" class="placeholder">Selecione um revendedor</span>
                  <span v-else class="selected-value">
                    {{ resellers.find(r => r.id === parseInt(form.reseller_id))?.usuario }} - {{ resellers.find(r => r.id === parseInt(form.reseller_id))?.email }}
                  </span>
                </div>
                <div class="custom-select-arrow">
                  <i class="fas fa-chevron-down" :class="{ 'rotated': selectOpen.reseller }"></i>
                </div>
              </div>
              <div class="custom-select-dropdown" v-show="selectOpen.reseller">
                <div
                  class="custom-select-option"
                  v-for="reseller in resellers"
                  :key="reseller.id"
                  @click="selectOption('reseller', reseller.id.toString())"
                  :class="{ 'selected': parseInt(form.reseller_id) === reseller.id }"
                >
                  {{ reseller.usuario }} - {{ reseller.email }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" :disabled="loading" type="submit">
            <i v-if="!loading" class="fas fa-rocket mr-2"></i>
            <span v-if="loading" class="spinner mr-2"></span>
            {{ loading ? 'Criando servidor...' : 'Criar Servidor' }}
          </button>
        </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import axios from 'axios'
import { useToast } from '@/composables/useToast'

// Composables
const { success, error } = useToast()

// Types
interface Plan {
  id: number
  nome: string
  hestia_code: string
}


// Form data
const form = ref({
  username: '',
  password: '',
  client_email: '',
  hotel_name: '',
  hotel_url: '',
  plan_id: '',
  owner_type: 'admin',
  reseller_id: ''
})

// Form states
const loading = ref(false)
const fieldTouched = ref<Record<string, boolean>>({})
const formErrors = ref<Record<string, string>>({})

// Select states
const selectOpen = ref({
  plan_id: false,
  owner_type: false,
  reseller: false
})

// Search states
const searchQuery = ref({})

// Data
const plans = ref<Plan[]>([])
const resellers = ref<any[]>([])

interface Reseller {
  id: number
  usuario: string
  email: string
}
// Validation functions
const validateField = (field: string, value: string) => {
  let isValid = true
  let errorMessage = ''

  switch (field) {
    case 'username':
      if (!value.trim()) {
        errorMessage = 'Usuário é obrigatório'
        isValid = false
      } else if (value.length < 3) {
        errorMessage = 'Usuário deve ter pelo menos 3 caracteres'
        isValid = false
      } else if (!/^[a-zA-Z0-9_]+$/.test(value)) {
        errorMessage = 'Usuário deve conter apenas letras, números e underscore'
        isValid = false
      }
      break

    case 'password':
      if (!value) {
        errorMessage = 'Senha é obrigatória'
        isValid = false
      } else if (value.length < 6) {
        errorMessage = 'Senha deve ter pelo menos 6 caracteres'
        isValid = false
      }
      break

    case 'client_email':
      if (!value.trim()) {
        errorMessage = 'Email é obrigatório'
        isValid = false
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        errorMessage = 'Email inválido'
        isValid = false
      }
      break

    case 'hotel_name':
      if (!value.trim()) {
        errorMessage = 'Nome do hotel é obrigatório'
        isValid = false
      } else if (value.length < 3) {
        errorMessage = 'Nome deve ter pelo menos 3 caracteres'
        isValid = false
      }
      break

    case 'hotel_url':
      if (!value.trim()) {
        errorMessage = 'URL é obrigatória'
        isValid = false
      } else {
        // Remove http:// ou https:// para validação
        const cleanDomain = value.trim().replace(/^https?:\/\//i, '').split('/')[0]
        // Valida formato de domínio (aceita com ou sem protocolo)
        const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/
        if (!domainRegex.test(cleanDomain)) {
          errorMessage = 'Domínio inválido (ex: exemplo.com ou https://exemplo.com)'
          isValid = false
        }
      }
      break

    case 'plan_id':
      if (!value) {
        errorMessage = 'Plano é obrigatório'
        isValid = false
      }
      break

    case 'reseller_id':
      if (form.value.owner_type === 'reseller' && !value) {
        errorMessage = 'Revendedor é obrigatório quando o tipo é Revendedor'
        isValid = false
      }
      break

  }

  formErrors.value[field] = errorMessage
  return isValid
}

const markFieldTouched = (field: string) => {
  fieldTouched.value[field] = true
}

const isFieldValid = (field: string) => {
  if (!fieldTouched.value[field]) return true
  return !formErrors.value[field]
}

// Select functions
const toggleSelect = (field: string) => {
  const wasOpen = selectOpen.value[field as keyof typeof selectOpen.value]
  selectOpen.value[field as keyof typeof selectOpen.value] = !wasOpen

  // Calculate dropdown position for fixed positioning
  if (!wasOpen) {
    nextTick(() => {
      const selectEl = document.querySelector(`[data-select="${field}"]`) as HTMLElement
      if (selectEl) {
        const rect = selectEl.getBoundingClientRect()
        const dropdownWidth = rect.width
        const dropdownLeft = rect.left
        const dropdownTop = rect.bottom + 8

        selectEl.style.setProperty('--dropdown-width', `${dropdownWidth}px`)
        selectEl.style.setProperty('--dropdown-left', `${dropdownLeft}px`)
        selectEl.style.setProperty('--dropdown-top', `${dropdownTop}px`)
      }
    })
  }
}

const selectOption = (field: string, value: any) => {
  form.value[field as keyof typeof form.value] = value
  selectOpen.value[field as keyof typeof selectOpen.value] = false
  validateField(field, value.toString())
  markFieldTouched(field)
}

// Click outside handler
const handleClickOutsideSelect = (event: Event) => {
  const target = event.target as HTMLElement
  if (!target.closest('.custom-select-wrapper')) {
    Object.keys(selectOpen.value).forEach(key => {
      selectOpen.value[key as keyof typeof selectOpen.value] = false
    })
  }
}

// API functions
const loadPlans = async () => {
  try {
    const response = await axios.get('/admin/plans')

    if (response.data.success) {
      plans.value = response.data.data.map((plan: any) => ({
        id: plan.id,
        nome: plan.name,
        hestia_code: plan.hestia_code
      }))
    } else {
      // Fallback para dados mock
      plans.value = [
        { id: 1, nome: 'Básico', hestia_code: 'basic' },
        { id: 2, nome: 'Intermediário', hestia_code: 'intermediate' },
        { id: 3, nome: 'Premium', hestia_code: 'premium' }
      ]
    }
  } catch (err) {
    console.error('Erro ao carregar planos:', err)
    error('Erro ao carregar planos')
    // Fallback para dados mock
    plans.value = []
  }
}

const loadResellers = async () => {
  try {
    const response = await axios.get('/admin/resellers/accounts')
    if (response.data.success) {
      resellers.value = response.data.data.map((reseller: any) => ({
        id: reseller.id,
        usuario: reseller.username || reseller.usuario,
        email: reseller.email
      }))
    }
  } catch (err) {
    console.error('Erro ao carregar revendedores:', err)
    resellers.value = []
  }
}


// Form submission
const handleCreateServer = async () => {
  if (loading.value) return

  // Mark all fields as touched to show validations
  Object.keys(form.value).forEach(key => {
    fieldTouched.value[key] = true
    validateField(key, form.value[key as keyof typeof form.value] as string)
  })

  // Validate all fields
  const requiredFields = ['username', 'password', 'client_email', 'hotel_name', 'hotel_url', 'plan_id']
  const allValid = requiredFields.every(field => validateField(field, form.value[field as keyof typeof form.value] as string))

  // Validar revendedor se necessário
  if (form.value.owner_type === 'reseller') {
    if (!validateField('reseller_id', form.value.reseller_id)) {
      error('Selecione um revendedor')
      return
    }
  }


  if (!allValid) {
    error('Preencha todos os campos obrigatórios corretamente.')
    return
  }

  loading.value = true

  try {
    const response = await axios.post('/admin/servers', {
      hotel_name: form.value.hotel_name,
      username: form.value.username,
      password: form.value.password,
      client_email: form.value.client_email,
      plan_id: form.value.plan_id,
      hotel_url: form.value.hotel_url,
      owner_type: form.value.owner_type,
      reseller_id: form.value.owner_type === 'reseller' ? form.value.reseller_id : undefined
    })

    if (response.data.success) {
      success('Servidor criado com sucesso!')
      // Reset form
      form.value = {
        username: '',
        password: '',
        client_email: '',
        hotel_name: '',
        hotel_url: '',
        plan_id: '',
        owner_type: 'admin',
        reseller_id: ''
      }
      fieldTouched.value = {}
    } else {
      // Se success é false, mostrar mensagem específica
      const errorMessage = response.data.message || 'Erro ao criar servidor'
      error(errorMessage)
    }

  } catch (err: any) {
    // Extrair mensagem de erro da resposta da API
    let errorMessage = 'Erro ao criar servidor. Tente novamente.'

    if (err?.response?.data?.message) {
      // Se a API retornou uma mensagem específica, usar ela
      errorMessage = err.response.data.message
    } else if (err?.message) {
      // Se houver uma mensagem no erro, usar ela
      errorMessage = err.message
    }

    error(errorMessage)
    console.error('Erro ao criar servidor:', err)
  } finally {
    loading.value = false
  }
}

// Lifecycle hooks
onMounted(() => {
  loadPlans()
  loadResellers()

  // Event listener for closing selects when clicking outside
  document.addEventListener('click', handleClickOutsideSelect)
})

onUnmounted(() => {
  // Clean up event listeners
  document.removeEventListener('click', handleClickOutsideSelect)
})
</script>

<style scoped>
/* Form Styles */
.form-group {
  width: 100%;
  margin-bottom: 20px;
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

.form-label.error {
  color: rgba(239, 68, 68, 0.9);
}

.form-input,
select.form-input {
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

.form-input:focus,
select.form-input:focus {
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.form-input.error,
select.form-input.error {
  border-color: rgba(239, 68, 68, 0.6);
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
}

/* Remove default select styles */
select.form-input {
  appearance: none;
  background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
  background-position: right 12px center;
  background-repeat: no-repeat;
  background-size: 16px;
  padding-right: 40px;
  cursor: pointer;
}

select.form-input:focus {
  background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%23a855f7' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
}

.field-error {
  display: block;
  color: rgba(239, 68, 68, 0.9);
  font-size: 12px;
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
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
  min-height: 44px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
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

.btn-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
  color: white;
  border: 1px solid rgba(168, 85, 247, 0.5);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid transparent;
  border-top: 2px solid currentColor;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Custom Select Styles */
.custom-select-wrapper {
  position: relative;
  width: 100%;
}

.custom-select {
  background: linear-gradient(135deg, rgba(20, 20, 40, 0.9) 0%, rgba(30, 30, 60, 0.9) 100%);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 14px 16px;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  backdrop-filter: blur(10px);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 20px;
  overflow: hidden;
}

.custom-select::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(168, 85, 247, 0.1), transparent);
  transition: left 0.5s ease;
}

.custom-select:hover::before {
  left: 100%;
}

.custom-select:hover {
  border-color: rgba(168, 85, 247, 0.5);
  box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.08);
}

.custom-select.open {
  border-color: rgba(168, 85, 247, 0.8);
  box-shadow: 0 0 0 4px rgba(168, 85, 247, 0.15), 0 0 20px rgba(168, 85, 247, 0.1);
}

.custom-select-value {
  flex: 1;
  overflow: hidden;
}

.custom-select-value .placeholder {
  color: rgba(255, 255, 255, 0.5);
  font-style: italic;
}

.custom-select-value .selected-value {
  color: white;
  font-weight: 500;
}

.custom-select-arrow {
  margin-left: 12px;
  transition: transform 0.3s ease;
}

.custom-select-arrow .rotated {
  transform: rotate(180deg);
}

.custom-select-arrow i {
  color: rgba(168, 85, 247, 0.8);
  font-size: 14px;
}

.custom-select-dropdown {
  position: fixed;
  background: linear-gradient(135deg, rgba(20, 20, 40, 0.95) 0%, rgba(30, 30, 60, 0.95) 100%);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(168, 85, 247, 0.1);
  backdrop-filter: blur(20px);
  z-index: 9999;
  max-height: 200px;
  overflow-y: auto;
  animation: dropdownSlideIn 0.3s ease;
  width: var(--dropdown-width);
  left: var(--dropdown-left);
  top: var(--dropdown-top);
}

.custom-select-dropdown::-webkit-scrollbar {
  width: 6px;
}

.custom-select-dropdown::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 3px;
}

.custom-select-dropdown::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 3px;
}

.custom-select-dropdown::-webkit-scrollbar-thumb:hover {
  background: rgba(168, 85, 247, 0.7);
}

.custom-select-option {
  padding: 12px 16px;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  transition: all 0.2s ease;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  font-size: 14px;
}

.custom-select-option:last-child {
  border-bottom: none;
}

.custom-select-option:hover {
  background: rgba(168, 85, 247, 0.15);
  color: white;
}

.custom-select-option.selected {
  background: rgba(168, 85, 247, 0.2);
  color: white;
  border-left: 3px solid rgba(168, 85, 247, 0.8);
  font-weight: 600;
}

.custom-select-wrapper.error .custom-select {
  border-color: rgba(239, 68, 68, 0.6) !important;
  box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.15) !important;
}

@keyframes dropdownSlideIn {
  from {
    opacity: 0;
    transform: translateY(-10px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* Dashboard Header Styles */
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

/* Responsividade */
@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .form-actions {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }

  .btn {
    min-width: auto;
    width: 100%;
    justify-content: center;
    padding: 16px 20px;
    font-size: 15px;
  }

  .dashboard-title {
    font-size: 24px;
  }

  .dashboard-subtitle {
    font-size: 14px;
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
</style>
