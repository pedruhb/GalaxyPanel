<template>
  <div class="login-wrapper">
    <div class="login-container">
      <div class="login-card">
        <div class="login-header">
          <div class="login-logo">
            <img src="/assets/img/brand/logo.png" alt="GalaxyPanel" />
          </div>
          <h2 class="login-title">GalaxyPanel Admin</h2>
          <p class="login-subtitle">Entre com suas credenciais</p>
        </div>

        <form @submit.prevent="login" class="login-form">
          <div class="form-group">
            <label for="username" class="form-label">Usuário</label>
            <InputText
              id="username"
              v-model="form.username"
              :class="{ 'p-invalid': errors.username }"
              class="w-full"
              placeholder="Digite seu usuário"
              :disabled="loading"
            />
            <small v-if="errors.username" class="p-error">{{ errors.username }}</small>
          </div>

          <div class="form-group">
            <label for="password" class="form-label">Senha</label>
            <Password
              id="password"
              v-model="form.password"
              :class="{ 'p-invalid': errors.password }"
              class="w-full"
              placeholder="Digite sua senha"
              :feedback="false"
              toggle-mask
              :disabled="loading"
            />
            <small v-if="errors.password" class="p-error">{{ errors.password }}</small>
          </div>

          <div class="form-group">
            <Button
              label="Entrar"
              icon="pi pi-sign-in"
              type="submit"
              :loading="loading"
              class="w-full p-button-lg"
            />
          </div>
        </form>

        <div class="login-footer">
          <p>&copy; {{ currentYear }} GalaxyPanel. Todos os direitos reservados.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'

// Types
interface LoginForm {
  username: string
  password: string
}

// Composables
const router = useRouter()
const toast = useToast()

// Reactive data
const loading = ref(false)
const form = reactive<LoginForm>({
  username: '',
  password: ''
})

const errors = reactive<Record<string, string>>({})
const currentYear = computed(() => new Date().getFullYear())

// Methods
const validateForm = (): boolean => {
  errors.username = ''
  errors.password = ''

  let isValid = true

  if (!form.username.trim()) {
    errors.username = 'Usuário é obrigatório'
    isValid = false
  }

  if (!form.password.trim()) {
    errors.password = 'Senha é obrigatória'
    isValid = false
  }

  return isValid
}

const login = async () => {
  if (!validateForm()) {
    return
  }

  loading.value = true

  try {
    // TODO: Call login API
    console.log('Login attempt:', form)

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500))

    // Mock successful login
    if (form.username === 'admin' && form.password === 'admin') {
      toast.add({
        severity: 'success',
        summary: 'Sucesso',
        detail: 'Login realizado com sucesso!',
        life: 3000
      })

      router.push('/dashboard')
    } else {
      throw new Error('Credenciais inválidas')
    }
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Usuário ou senha incorretos',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  // Check if already logged in
  // TODO: Check authentication status
})
</script>

<style scoped>
.login-wrapper {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-container {
  width: 100%;
  max-width: 400px;
}

.login-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.login-header {
  text-align: center;
  padding: 40px 30px 20px;
  background: #f8f9fa;
}

.login-logo {
  margin-bottom: 20px;
}

.login-logo img {
  max-width: 150px;
  height: auto;
}

.login-title {
  margin: 0 0 10px;
  font-size: 24px;
  font-weight: 600;
  color: #495057;
}

.login-subtitle {
  margin: 0;
  color: #6c757d;
  font-size: 14px;
}

.login-form {
  padding: 30px;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #495057;
}

.w-full {
  width: 100%;
}

.p-error {
  color: #dc3545;
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

.login-footer {
  text-align: center;
  padding: 20px 30px;
  background: #f8f9fa;
  border-top: 1px solid #dee2e6;
}

.login-footer p {
  margin: 0;
  color: #6c757d;
  font-size: 13px;
}

@media (max-width: 480px) {
  .login-wrapper {
    padding: 10px;
  }

  .login-form {
    padding: 20px;
  }

  .login-header {
    padding: 30px 20px 15px;
  }
}
</style>
