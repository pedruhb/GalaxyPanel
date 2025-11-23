<template>
  <div>
    <div class="clearfix"></div>
    <form @submit.prevent="handleLogin" method="post">
      <h5 class="text-left mb-2">Login Revendedor</h5>
      <p class="mb-4 text-muted tx-13 ml-0 text-left">Entre com suas credenciais para acessar o painel de revendedor.</p>

      <!-- Alert de erro -->
      <div v-if="errorMessage" class="alert alert-solid-danger mg-b-0" role="alert">
        <button aria-label="Close" class="close" data-dismiss="alert" type="button" @click="errorMessage = ''">
          <span aria-hidden="true">&times;</span>
        </button>
        <strong>Erro!</strong> {{ errorMessage }}
      </div>

      <div class="form-group text-left">
        <label>Usuário</label>
        <input
          class="form-control"
          placeholder="Digite seu usuário"
          v-model="form.usuario"
          type="text"
          required
        >
      </div>

      <div class="form-group text-left">
        <label>Senha</label>
        <input
          class="form-control"
          placeholder="Digite sua senha"
          v-model="form.senha"
          type="password"
          required
        >
      </div>

      <div class="form-group text-left">
        <div class="custom-control custom-checkbox">
          <input type="checkbox" class="custom-control-input" id="remember">
          <label class="custom-control-label" for="remember">Lembrar-me</label>
        </div>
      </div>

      <button class="btn ripple btn-main-primary btn-block" :disabled="loading" type="submit">
        <span v-if="loading" class="spinner-border spinner-border-sm mr-2" role="status"></span>
        {{ loading ? 'Entrando...' : 'Entrar' }}
      </button>

      <div class="text-center mt-3">
        <router-link to="/forgot-password" class="text-primary">Esqueceu sua senha?</router-link>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const loading = ref(false)
const errorMessage = ref('')
const form = ref({
  usuario: '',
  senha: ''
})

const handleLogin = async () => {
  if (loading.value) return

  loading.value = true
  errorMessage.value = ''

  try {
    // Simulação de login - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Simular sucesso
    localStorage.setItem('auth_token', 'fake_token_reseller')
    localStorage.setItem('user', JSON.stringify({ type: 'reseller', usuario: form.value.usuario }))

    router.push('/reseller/dashboard')
  } catch (error) {
    errorMessage.value = 'Credenciais inválidas. Tente novamente.'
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

.custom-control {
  position: relative;
  display: block;
  min-height: 1.5rem;
  padding-left: 1.5rem;
}

.custom-control-input {
  position: absolute;
  left: 0;
  z-index: -1;
  width: 1rem;
  height: 1.25rem;
  opacity: 0;
}

.custom-control-input:checked ~ .custom-control-label::before {
  color: #fff;
  border-color: #6259ca;
  background-color: #6259ca;
}

.custom-control-label {
  position: relative;
  margin-bottom: 0;
  vertical-align: top;
}

.custom-control-label::before {
  position: absolute;
  left: -1.5rem;
  top: 0.25rem;
  display: block;
  width: 1rem;
  height: 1rem;
  pointer-events: none;
  content: "";
  background-color: #fff;
  border: #adb5bd solid 1px;
}

.custom-control-label::after {
  position: absolute;
  left: -1.5rem;
  top: 0.25rem;
  display: block;
  width: 1rem;
  height: 1rem;
  content: "";
  background: no-repeat 50% / 50% 50%;
}

.custom-checkbox .custom-control-input:checked ~ .custom-control-label::after {
  background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8' viewBox='0 0 8 8'%3e%3cpath fill='%23fff' d='M6.564.75l-3.59 3.612-1.538-1.55L0 4.26l2.974 2.99L8 2.193z'/%3e%3c/svg%3e");
}
</style>
