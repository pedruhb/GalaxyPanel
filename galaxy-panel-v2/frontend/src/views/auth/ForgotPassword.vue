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

      <button class="btn ripple btn-main-primary btn-block" :disabled="loading" type="submit">
        <span v-if="loading" class="spinner-border spinner-border-sm mr-2" role="status"></span>
        {{ loading ? 'Enviando...' : 'Enviar Instruções' }}
      </button>

      <div class="text-center mt-3">
        <router-link to="/login" class="text-primary">Voltar ao Login</router-link>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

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
    // Simulação de envio de email - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1500))

    successMessage.value = 'Instruções enviadas para seu email!'
    email.value = ''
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

.btn-block {
  width: 100%;
}

.mr-2 {
  margin-right: 0.5rem;
}

.spinner-border-sm {
  width: 1rem;
  height: 1rem;
}
</style>
