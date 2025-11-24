<template>
  <div class="page-galaxy">
    <div class="page-header mb-4">
      <h1 class="page-title">
        <i class="fas fa-plus-circle mr-2"></i>
        Criar Servidor
      </h1>
      <p class="page-subtitle">Preencha os dados abaixo para criar um novo servidor</p>
    </div>

    <!-- Alertas -->
    <div v-if="successMessage" class="alert alert-success" role="alert">
      <button aria-label="Close" class="close" type="button" @click="successMessage = ''">
        <span aria-hidden="true">&times;</span>
      </button>
      <strong>Sucesso!</strong> {{ successMessage }}
    </div>

    <div v-if="errorMessage" class="alert alert-danger" role="alert">
      <button aria-label="Close" class="close" type="button" @click="errorMessage = ''">
        <span aria-hidden="true">&times;</span>
      </button>
      <strong>Erro!</strong> {{ errorMessage }}
    </div>

    <!-- Formulário -->
    <div class="galaxy-card">
      <form @submit.prevent="handleCreateServer">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-user"></i> Usuário
            </label>
            <input
              type="text"
              class="form-input"
              v-model="form.usuario"
              placeholder="Usuário de login"
              required
            >
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-lock"></i> Senha
            </label>
            <input
              type="password"
              class="form-input"
              v-model="form.senha"
              placeholder="Senha"
              required
            >
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-envelope"></i> Email Cliente
            </label>
            <input
              type="email"
              class="form-input"
              v-model="form.email"
              placeholder="Email cliente"
              required
            >
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-hotel"></i> Nome Hotel
            </label>
            <input
              type="text"
              class="form-input"
              v-model="form.nome"
              placeholder="Nome do hotel"
              required
            >
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-globe"></i> URL
            </label>
            <input
              type="text"
              class="form-input"
              v-model="form.url"
              placeholder="Domínio do hotel"
              required
            >
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-box"></i> Plano
            </label>
            <select class="form-input" v-model="form.plano" required>
              <option value="">Selecione um plano</option>
              <option v-for="plan in plans" :key="plan.id" :value="plan.id">
                {{ plan.nome }} - ({{ plan.vesta_nome }})
              </option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-user-tag"></i> Tipo de Proprietário
            </label>
            <select class="form-input" v-model="form.dono_tipo" required>
              <option value="admin">Administrador</option>
              <option value="reseller">Revendedor</option>
            </select>
          </div>

          <div class="form-group" v-if="form.dono_tipo === 'reseller'">
            <label class="form-label">
              <i class="fas fa-store"></i> Revendedor
            </label>
            <select class="form-input" v-model="form.reseller_id" required>
              <option value="">Selecione um revendedor</option>
              <option v-for="reseller in resellers" :key="reseller.id" :value="reseller.id">
                {{ reseller.usuario }} - {{ reseller.email }}
              </option>
            </select>
          </div>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" :disabled="loading" type="submit">
            <i v-if="!loading" class="fas fa-rocket mr-2"></i>
            <span v-if="loading" class="spinner mr-2"></span>
            {{ loading ? 'Criando servidor...' : 'Criar Servidor' }}
          </button>
          <button type="button" class="btn btn-secondary" @click="$router.push('/admin/servers')">
            <i class="fas fa-times mr-2"></i>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const loading = ref(false)
const successMessage = ref('')
const errorMessage = ref('')

const form = ref({
  usuario: '',
  senha: '',
  email: '',
  nome: '',
  url: '',
  plano: '',
  dono_tipo: 'admin',
  reseller_id: ''
})

const plans = ref([])
const resellers = ref([])

const handleCreateServer = async () => {
  if (loading.value) return

  loading.value = true
  successMessage.value = ''
  errorMessage.value = ''

  try {
    if (!form.value.usuario || !form.value.senha || !form.value.email || !form.value.nome || !form.value.url || !form.value.plano) {
      throw new Error('Todos os campos são obrigatórios.')
    }

    if (form.value.dono_tipo === 'reseller' && !form.value.reseller_id) {
      throw new Error('Selecione um revendedor.')
    }

    await new Promise(resolve => setTimeout(resolve, 2000))

    successMessage.value = 'Servidor criado com sucesso! Redirecionando...'
    form.value = {
      usuario: '',
      senha: '',
      email: '',
      nome: '',
      url: '',
      plano: '',
      dono_tipo: 'admin',
      reseller_id: ''
    }

    setTimeout(() => {
      router.push('/admin/servers')
    }, 2000)

  } catch (error: any) {
    errorMessage.value = error.message || 'Erro ao criar servidor.'
  } finally {
    loading.value = false
  }
}

const loadPlans = async () => {
  try {
    plans.value = [
      { id: 1, nome: 'Galaxy Basic', vesta_nome: 'galaxy_basic' },
      { id: 2, nome: 'Galaxy Pro', vesta_nome: 'galaxy_pro' },
      { id: 3, nome: 'Galaxy Ultra', vesta_nome: 'galaxy_ultra' }
    ]
  } catch (error) {
    console.error('Erro ao carregar planos:', error)
  }
}

const loadResellers = async () => {
  try {
    resellers.value = [
      { id: 1, usuario: 'revendedor1', email: 'revendedor1@galaxyservers.com' },
      { id: 2, usuario: 'revendedor2', email: 'revendedor2@galaxyservers.com' }
    ]
  } catch (error) {
    console.error('Erro ao carregar revendedores:', error)
  }
}

onMounted(() => {
  loadPlans()
  loadResellers()
})
</script>

<style scoped>
.page-galaxy {
  width: 100%;
}

.page-header {
  margin-bottom: 30px;
}

.page-title {
  color: white;
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
  text-shadow: 0 2px 20px rgba(168, 85, 247, 0.5);
  display: flex;
  align-items: center;
}

.page-subtitle {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin: 0;
}

.galaxy-card {
  background: rgba(30, 30, 50, 0.6);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.form-input {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 12px 14px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
}

.form-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, #a855f7 0%, #9333ea 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(168, 85, 247, 0.3);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(168, 85, 247, 0.4);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.2);
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.alert {
  padding: 16px 20px;
  border-radius: 12px;
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.alert-success {
  background: rgba(34, 197, 94, 0.2);
  border: 1px solid rgba(34, 197, 94, 0.4);
  color: #86efac;
}

.alert-danger {
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.4);
  color: #fca5a5;
}

.close {
  background: none;
  border: none;
  color: inherit;
  font-size: 20px;
  cursor: pointer;
  opacity: 0.7;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close:hover {
  opacity: 1;
}

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
}

@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
  
  .form-actions {
    flex-direction: column;
  }
  
  .btn {
    width: 100%;
    justify-content: center;
  }
}
</style>
