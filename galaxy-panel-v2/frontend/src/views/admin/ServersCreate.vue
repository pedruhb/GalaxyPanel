<template>
  <!-- Row -->
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12 col-md-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Criar Servidor</h6>
            <p class="text-muted card-sub-title">Preencha os dados abaixo para criar um servidor.</p>
          </div>

          <!-- Alertas de sucesso/erro -->
          <div v-if="successMessage" class="alert alert-solid-success mg-b-0" role="alert">
            <button aria-label="Close" class="close" data-dismiss="alert" type="button" @click="successMessage = ''">
              <span aria-hidden="true">&times;</span>
            </button>
            <strong>Sucesso!</strong> {{ successMessage }}
          </div>

          <div v-if="errorMessage" class="alert alert-solid-danger mg-b-0" role="alert">
            <button aria-label="Close" class="close" data-dismiss="alert" type="button" @click="errorMessage = ''">
              <span aria-hidden="true">&times;</span>
            </button>
            <strong>Erro!</strong> {{ errorMessage }}
          </div>

          <form @submit.prevent="handleCreateServer">
            <div class="row row-sm">
              <div class="col-md-6">
                <div class="form-group">
                  <p class="mg-b-10">Usuário</p>
                  <input
                    type="text"
                    class="form-control"
                    v-model="form.usuario"
                    placeholder="Usuário de login"
                    required
                  >
                </div>
              </div>
              <div class="col-md-6">
                <div class="form-group">
                  <p class="mg-b-10">Senha</p>
                  <input
                    type="text"
                    class="form-control"
                    v-model="form.senha"
                    placeholder="Senha"
                    required
                  >
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <p class="mg-b-10">Email cliente</p>
                  <input
                    type="email"
                    class="form-control"
                    v-model="form.email"
                    placeholder="Email cliente"
                    required
                  >
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <p class="mg-b-10">Nome Hotel</p>
                  <input
                    type="text"
                    class="form-control"
                    v-model="form.nome"
                    placeholder="Nome do hotel"
                    required
                  >
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <p class="mg-b-10">URL</p>
                  <input
                    type="text"
                    class="form-control"
                    v-model="form.url"
                    placeholder="Domínio do hotel"
                    required
                  >
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <p class="mg-b-10">Plano</p>
                  <select class="form-control" v-model="form.plano" required>
                    <option value="">Selecione um plano</option>
                    <option v-for="plan in plans" :key="plan.id" :value="plan.id">
                      {{ plan.nome }} - ({{ plan.vesta_nome }})
                    </option>
                  </select>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <p class="mg-b-10">Tipo de Proprietário</p>
                  <select class="form-control" v-model="form.dono_tipo" required>
                    <option value="admin">Administrador</option>
                    <option value="reseller">Revendedor</option>
                  </select>
                </div>
              </div>

              <div class="col-md-6" v-if="form.dono_tipo === 'reseller'">
                <div class="form-group">
                  <p class="mg-b-10">Revendedor</p>
                  <select class="form-control" v-model="form.reseller_id" required>
                    <option value="">Selecione um revendedor</option>
                    <option v-for="reseller in resellers" :key="reseller.id" :value="reseller.id">
                      {{ reseller.usuario }} - {{ reseller.email }}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <div class="form-group">
              <button class="btn ripple btn-main-primary" :disabled="loading" type="submit">
                <span v-if="loading" class="spinner-border spinner-border-sm mr-2" role="status"></span>
                {{ loading ? 'Criando servidor...' : 'Criar Servidor' }}
              </button>
            </div>
          </form>
        </div>
      </div>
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
    // Validações básicas
    if (!form.value.usuario || !form.value.senha || !form.value.email || !form.value.nome || !form.value.url || !form.value.plano) {
      throw new Error('Todos os campos são obrigatórios.')
    }

    if (form.value.dono_tipo === 'reseller' && !form.value.reseller_id) {
      throw new Error('Selecione um revendedor.')
    }

    // Simulação da criação do servidor - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 2000))

    // Simular sucesso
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

    // Redirecionar após alguns segundos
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
    // Dados simulados - será substituído pela API real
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
    // Dados simulados - será substituído pela API real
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
.main-content-label {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 0.25rem;
}

.card-sub-title {
  font-size: 13px;
  color: #64748b;
  margin-bottom: 1rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

.mg-b-10 {
  margin-bottom: 0.5rem;
}

.mg-b-0 {
  margin-bottom: 0;
}

.btn {
  padding: 8px 16px;
  border-radius: 4px;
  font-weight: 500;
  transition: all 0.3s ease;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.alert-solid-success {
  background: #d1fae5;
  color: #065f46;
  border: none;
}

.alert-solid-danger {
  background: #fee2e2;
  color: #dc2626;
  border: none;
}

.close {
  background: none;
  border: none;
  font-size: 1.25rem;
  line-height: 1;
  color: inherit;
  opacity: 0.8;
  cursor: pointer;
}

.close:hover {
  opacity: 1;
}

.spinner-border-sm {
  width: 1rem;
  height: 1rem;
}

.mr-2 {
  margin-right: 0.5rem;
}
</style>
