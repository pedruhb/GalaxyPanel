<template>
  <div>
    <div class="clearfix"></div>
    <form @submit.prevent="handleForgotPassword" method="post">
      <h5 class="text-left mb-2">Esqueceu a Senha</h5>
      <p class="mb-4 text-muted tx-13 ml-0 text-left">Digite seu email para receber instruções de recuperação de senha.</p>

      <!-- Alert de sucesso -->
      <div v-if="successMessage" class="alert alert-solid-success mg-b-0" role="alert">
        <button aria-label="Close" class="close" data-dismiss="alert" type="button" @click="successMessage = ''">
          <span aria-hidden="true">&times;</span>
        </button>
        <strong>Sucesso!</strong> {{ successMessage }}
      </div>

      <!-- Alert de erro -->
      <div v-if="errorMessage" class="alert alert-solid-danger mg-b-0" role="alert">
        <button aria-label="Close" class="close" data-dismiss="alert" type="button" @click="errorMessage = ''">
          <span aria-hidden="true">&times;</span>
        </button>
        <strong>Erro!</strong> {{ errorMessage }}
      </div>

      <div class="form-group text-left">
        <label>Email</label>
        <input
          class="form-control"
          placeholder="Digite seu email"
          v-model="email"
          type="email"
          required
        >
      </div>

      <div class="form-actions">
        <button class="btn btn-primary" :disabled="loading" type="submit">
          <span v-if="loading" class="spinner mr-2"></span>
          {{ loading ? 'Enviando...' : 'Enviar Instruções' }}
        </button>
      </div>

      <div class="text-center mt-3">
        <router-link to="/login" class="text-primary">Voltar ao Login</router-link>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import axios from 'axios'

const loading = ref(false)
const successMessage = ref('')
const errorMessage = ref('')
const email = ref('')

const handleForgotPassword = async () => {
  if (loading.value) return

  loading.value = true
  successMessage.value = ''
  errorMessage.value = ''

  try {
    const response = await axios.post('/auth/forgot-password', {
      email: email.value
    })

    if (response.data.success) {
      successMessage.value = 'Instruções enviadas para seu email!'
      email.value = ''
    } else {
      throw new Error(response.data.message || 'Erro ao enviar instruções')
    }
  } catch (error) {
    errorMessage.value = 'Erro ao enviar instruções. Tente novamente.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.text-left {
  text-align: left;
}

.mb-2 {
  margin-bottom: 0.5rem;
}

.mb-4 {
  margin-bottom: 1rem;
}

.mb-3 {
  margin-bottom: 0.75rem;
}

.ml-0 {
  margin-left: 0;
}

.mt-3 {
  margin-top: 0.75rem;
}

.tx-13 {
  font-size: 13px;
}

.text-muted {
  color: #6c757d;
}

.text-primary {
  color: #6259ca;
}

.text-center {
  text-align: center;
}

.mg-b-0 {
  margin-bottom: 0;
}

.form-actions {
  display: flex;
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

.mr-2 {
  margin-right: 0.5rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
