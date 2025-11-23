<template>
  <!-- Row -->
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12 col-md-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Gestão de Planos de Servidores</h6>
            <p class="text-muted card-sub-title">Gerencie os planos disponíveis para criação de servidores.</p>
          </div>

          <!-- Botão adicionar -->
          <div class="mb-4">
            <button class="btn ripple btn-main-primary" @click="showCreateModal = true">
              <i class="fas fa-plus mr-2"></i>
              Adicionar Plano
            </button>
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

          <!-- Tabela de planos -->
          <div class="table-responsive">
            <table class="table" id="example1">
              <thead>
                <tr>
                  <th>Nome do Plano</th>
                  <th>Nome no HestiaCP</th>
                  <th>Espaço Disponível</th>
                  <th>Permissões</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="plan in plans" :key="plan.id">
                  <td class="text-primary">{{ plan.nome }}</td>
                  <td class="text-primary">{{ plan.vesta_nome }}</td>
                  <td class="text-primary">{{ plan.espaco }}MB</td>
                  <td class="text-primary">
                    <span class="badge badge-info">{{ plan.permissoes_count }} permissões</span>
                  </td>
                  <td class="text-primary">
                    <button @click="editPlan(plan)" class="btn-action mr-2">
                      <i class="fas fa-edit"></i> Editar
                    </button>
                    <button @click="deletePlan(plan.id)" class="btn-action btn-danger">
                      <i class="fas fa-trash"></i> Excluir
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal de criar/editar plano -->
  <div class="modal fade" :class="{ 'show d-block': showCreateModal || showEditModal }" tabindex="-1" role="dialog">
    <div class="modal-dialog modal-lg" role="document">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">{{ isEditing ? 'Editar Plano' : 'Criar Novo Plano' }}</h5>
          <button type="button" class="close" @click="closeModal">
            <span>&times;</span>
          </button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleSavePlan">
            <div class="row">
              <div class="col-md-6">
                <div class="form-group">
                  <label>Nome do Plano</label>
                  <input
                    type="text"
                    class="form-control"
                    v-model="planForm.nome"
                    placeholder="Ex: Galaxy Basic"
                    required
                  >
                </div>
              </div>
              <div class="col-md-6">
                <div class="form-group">
                  <label>Nome no HestiaCP</label>
                  <input
                    type="text"
                    class="form-control"
                    v-model="planForm.vesta_nome"
                    placeholder="Ex: galaxy_basic"
                    required
                  >
                </div>
              </div>
              <div class="col-md-6">
                <div class="form-group">
                  <label>Espaço Disponível (MB)</label>
                  <input
                    type="number"
                    class="form-control"
                    v-model="planForm.espaco"
                    placeholder="Ex: 1024"
                    required
                  >
                </div>
              </div>
            </div>

            <!-- Sistema de Permissões -->
            <div class="form-group">
              <label>Permissões do Plano</label>
              <p class="text-muted small">Selecione quais páginas e funcionalidades os usuários com este plano poderão acessar.</p>

              <div class="permissions-grid">
                <div v-for="permission in availablePermissions" :key="permission.id" class="permission-item">
                  <label class="permission-label">
                    <input
                      type="checkbox"
                      v-model="planForm.permissoes"
                      :value="permission.id"
                    >
                    <span class="checkmark"></span>
                    {{ permission.name }}
                  </label>
                  <small class="text-muted">{{ permission.description }}</small>
                </div>
              </div>
            </div>

            <div class="form-group text-right">
              <button type="button" class="btn btn-secondary mr-2" @click="closeModal">Cancelar</button>
              <button class="btn ripple btn-main-primary" :disabled="saving" type="submit">
                <span v-if="saving" class="spinner-border spinner-border-sm mr-2" role="status"></span>
                {{ saving ? 'Salvando...' : 'Salvar' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>

  <!-- Backdrop do modal -->
  <div v-if="showCreateModal || showEditModal" class="modal-backdrop fade show" @click="closeModal"></div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'

interface Plan {
  id: number
  nome: string
  vesta_nome: string
  espaco: number
  permissoes: number[]
  permissoes_count: number
}

interface Permission {
  id: number
  name: string
  description: string
}

const plans = ref<Plan[]>([])
const availablePermissions = ref<Permission[]>([])
const showCreateModal = ref(false)
const showEditModal = ref(false)
const isEditing = ref(false)
const saving = ref(false)
const successMessage = ref('')
const errorMessage = ref('')

const planForm = reactive({
  id: null as number | null,
  nome: '',
  vesta_nome: '',
  espaco: 0,
  permissoes: [] as number[]
})

const availablePermissionsList: Permission[] = [
  { id: 1, name: 'Dashboard', description: 'Acesso ao painel principal' },
  { id: 2, name: 'Gerenciar Hotel', description: 'Configurações básicas do hotel' },
  { id: 3, name: 'Emulador', description: 'Controle do emulador' },
  { id: 4, name: 'Banco de Dados', description: 'Gerenciamento de banco' },
  { id: 5, name: 'CMS', description: 'Sistema de gerenciamento de conteúdo' },
  { id: 6, name: 'Moderação', description: 'Ferramentas de moderação' },
  { id: 7, name: 'Usuários', description: 'Gerenciamento de usuários' },
  { id: 8, name: 'Quartos', description: 'Controle de quartos' },
  { id: 9, name: 'Catálogo', description: 'Editor de catálogo' },
  { id: 10, name: 'Emblemas', description: 'Sistema de emblemas' },
  { id: 11, name: 'Filtros', description: 'Filtros de palavras' },
  { id: 12, name: 'Logs', description: 'Visualização de logs' },
  { id: 13, name: 'Backup', description: 'Sistema de backup' },
  { id: 14, name: 'Reinstalação', description: 'Ferramentas de reinstalação' }
]

const resetForm = () => {
  planForm.id = null
  planForm.nome = ''
  planForm.vesta_nome = ''
  planForm.espaco = 0
  planForm.permissoes = []
}

const closeModal = () => {
  showCreateModal.value = false
  showEditModal.value = false
  isEditing.value = false
  resetForm()
}

const editPlan = (plan: Plan) => {
  planForm.id = plan.id
  planForm.nome = plan.nome
  planForm.vesta_nome = plan.vesta_nome
  planForm.espaco = plan.espaco
  planForm.permissoes = [...plan.permissoes]
  isEditing.value = true
  showEditModal.value = true
}

const handleSavePlan = async () => {
  if (saving.value) return

  saving.value = true
  successMessage.value = ''
  errorMessage.value = ''

  try {
    // Validações
    if (!planForm.nome || !planForm.vesta_nome || !planForm.espaco) {
      throw new Error('Todos os campos são obrigatórios.')
    }

    // Simulação da API - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1000))

    if (isEditing.value) {
      // Atualizar plano existente
      const index = plans.value.findIndex(p => p.id === planForm.id)
      if (index !== -1) {
        plans.value[index] = {
          ...plans.value[index],
          nome: planForm.nome,
          vesta_nome: planForm.vesta_nome,
          espaco: planForm.espaco,
          permissoes: [...planForm.permissoes],
          permissoes_count: planForm.permissoes.length
        }
      }
      successMessage.value = 'Plano atualizado com sucesso!'
    } else {
      // Criar novo plano
      const newPlan: Plan = {
        id: Date.now(), // Simulação de ID
        nome: planForm.nome,
        vesta_nome: planForm.vesta_nome,
        espaco: planForm.espaco,
        permissoes: [...planForm.permissoes],
        permissoes_count: planForm.permissoes.length
      }
      plans.value.push(newPlan)
      successMessage.value = 'Plano criado com sucesso!'
    }

    closeModal()
  } catch (error: any) {
    errorMessage.value = error.message || 'Erro ao salvar plano.'
  } finally {
    saving.value = false
  }
}

const deletePlan = async (planId: number) => {
  if (!confirm('Tem certeza que deseja excluir este plano? Esta ação não pode ser desfeita.')) {
    return
  }

  try {
    // Simulação da API - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 500))

    plans.value = plans.value.filter(p => p.id !== planId)
    successMessage.value = 'Plano excluído com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao excluir plano.'
  }
}

const loadPlans = async () => {
  try {
    // Dados simulados - será substituído pela API real
    plans.value = [
      {
        id: 1,
        nome: 'Galaxy Basic',
        vesta_nome: 'galaxy_basic',
        espaco: 1024,
        permissoes: [1, 2, 3, 6, 7],
        permissoes_count: 5
      },
      {
        id: 2,
        nome: 'Galaxy Pro',
        vesta_nome: 'galaxy_pro',
        espaco: 2048,
        permissoes: [1, 2, 3, 4, 5, 6, 7, 8, 9],
        permissoes_count: 9
      },
      {
        id: 3,
        nome: 'Galaxy Ultra',
        vesta_nome: 'galaxy_ultra',
        espaco: 5120,
        permissoes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
        permissoes_count: 14
      }
    ]
  } catch (error) {
    errorMessage.value = 'Erro ao carregar planos.'
  }
}

onMounted(() => {
  availablePermissions.value = availablePermissionsList
  loadPlans()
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

.text-primary {
  color: #6259ca !important;
}

.btn-action {
  background-color: transparent !important;
  border: none;
  padding: 4px 8px;
  color: #9b92ff;
  cursor: pointer;
  font-size: 12px;
  border-radius: 4px;
  transition: all 0.3s ease;
}

.btn-action:hover {
  background: rgba(155, 146, 255, 0.1);
  color: #6259ca;
}

.btn-danger {
  color: #dc2626 !important;
}

.btn-danger:hover {
  color: #b91c1c !important;
  background: rgba(220, 38, 38, 0.1) !important;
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

/* Modal styles */
.modal {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1055;
  width: 100%;
  height: 100%;
  overflow: hidden;
  outline: 0;
  display: none;
}

.modal.show {
  display: block;
}

.modal-dialog {
  position: relative;
  width: auto;
  margin: 0.5rem;
  pointer-events: none;
}

.modal-lg {
  max-width: 800px;
}

.modal-content {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  pointer-events: auto;
  background-color: #fff;
  background-clip: padding-box;
  border: 1px solid rgba(0,0,0,.2);
  border-radius: 0.3rem;
  outline: 0;
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 1rem;
  border-bottom: 1px solid #dee2e6;
  border-top-left-radius: calc(0.3rem - 1px);
  border-top-right-radius: calc(0.3rem - 1px);
}

.modal-title {
  margin-bottom: 0;
  line-height: 1.5;
}

.modal-body {
  position: relative;
  flex: 1 1 auto;
  padding: 1rem;
}

.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1050;
  width: 100vw;
  height: 100vh;
  background-color: #000;
}

.permissions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 15px;
  margin-top: 10px;
}

.permission-item {
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #f8fafc;
}

.permission-label {
  display: flex;
  align-items: center;
  cursor: pointer;
  font-weight: 500;
  margin-bottom: 4px;
}

.permission-label input[type="checkbox"] {
  margin-right: 8px;
}

.text-right {
  text-align: right;
}

.mr-2 {
  margin-right: 0.5rem;
}

.spinner-border-sm {
  width: 1rem;
  height: 1rem;
}

.badge {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1;
  text-align: center;
  white-space: nowrap;
  vertical-align: baseline;
  border-radius: 0.25rem;
}

.badge-info {
  background-color: #06b6d4;
  color: white;
}
</style>
