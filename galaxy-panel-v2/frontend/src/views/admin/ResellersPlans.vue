<template>
  <!-- Galaxy Modal para confirmações -->
  <GalaxyModal
    :is-open="modal.isOpen"
    :title="modal.title"
    :message="modal.message"
    :type="modal.type"
    :show-cancel="modal.showCancel"
    @close="closeConfirmModal"
    @confirm="handleModalConfirm"
    @cancel="closeConfirmModal"
  />

  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-box mr-2"></i>
        <span class="title-text">Gestão de Planos de Revendedores</span>
      </h1>
      <p class="dashboard-subtitle">Gerencie os planos disponíveis para revendedores</p>
    </div>


    <!-- Card de Planos de Revendedores -->
    <div class="card-wrapper">
      <div class="galaxy-card">
        <div class="card-glow"></div>
        <div class="card-body">
          <div class="card-header-galaxy">
            <h3 class="card-title-galaxy">
              <i class="fas fa-box"></i>
              Planos de Revendedores
            </h3>
            <button @click="openCreateModal" class="btn-galaxy-primary">
              <i class="fas fa-plus"></i>
              Novo Plano
            </button>
          </div>

          <!-- Filtros -->
          <div class="filters-section">
            <div class="search-input-wrapper">
              <input
                v-model="filters.search"
                type="text"
                class="search-input"
                placeholder="Buscar por nome do plano..."
                @input="applyFilters"
              >
              <i class="fas fa-search search-icon"></i>
            </div>
          </div>

          <!-- Tabela de Planos -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Espaço (MB)</th>
                    <th>Máx. Servidores</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="plan in paginatedPlans" :key="plan.id">
                    <td>{{ plan.nome }}</td>
                    <td>{{ plan.espaco }}</td>
                    <td>{{ plan.max_servidores }}</td>
                    <td>
                      <span :class="getStatusBadgeClass(plan.status)">
                        {{ plan.status === 'ativo' ? 'Ativo' : 'Inativo' }}
                      </span>
                    </td>
                    <td>
                      <div class="action-buttons">
                        <button @click="openEditModal(plan)" class="btn btn-sm btn-warning" title="Editar">
                          <i class="fas fa-edit"></i>
                          Editar
                        </button>
                        <button @click="confirmDeletePlan(plan)" class="btn btn-sm btn-danger" title="Excluir">
                          <i class="fas fa-trash"></i>
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr v-if="paginatedPlans.length === 0">
                    <td colspan="5" class="text-center">
                      <div class="empty-state">
                        <i class="fas fa-box-open"></i>
                        <p>Nenhum plano encontrado</p>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal de criar/editar plano -->
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="showCreateModal || showEditModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal-container">
          <div class="modal-card" @click.stop>
            <div class="modal-header">
              <h3 class="modal-title">
                <i class="fas fa-plus-circle"></i>
                {{ showCreateModal ? 'Novo Plano de Revendedor' : 'Editar Plano de Revendedor' }}
              </h3>
              <button @click="closeModal" class="btn-close">
                <i class="fas fa-times"></i>
              </button>
            </div>
            <form @submit.prevent="submitPlan" class="modal-body">
              <div class="form-row">
                <div class="form-group">
                  <label for="planName" class="form-label">Nome do Plano *</label>
                  <input
                    id="planName"
                    v-model="currentPlan.nome"
                    type="text"
                    class="form-input"
                    placeholder="Ex: Plano Básico"
                    required
                  >
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="planSpace" class="form-label">Espaço (MB) *</label>
                  <input
                    id="planSpace"
                    v-model.number="currentPlan.espaco"
                    type="number"
                    class="form-input"
                    placeholder="Ex: 1024"
                    min="1"
                    required
                  >
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="maxServers" class="form-label">Máx. Servidores *</label>
                  <input
                    id="maxServers"
                    v-model.number="currentPlan.max_servidores"
                    type="number"
                    class="form-input"
                    placeholder="Ex: 5"
                    min="1"
                    required
                  >
                </div>
              </div>

              <div class="form-actions">
                <button type="button" @click="closeModal" class="btn-secondary">
                  <i class="fas fa-times"></i> Cancelar
                </button>
                <button type="submit" :disabled="saving" class="btn-primary">
                  <i class="fas fa-spinner fa-spin" v-if="saving"></i>
                  <i class="fas fa-save" v-else></i>
                  {{ showCreateModal ? 'Criar Plano' : 'Salvar Alterações' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

interface Plan {
  id: number
  nome: string
  espaco: number
  max_servidores: number
  status: 'ativo' | 'inativo'
}

// Modal state
const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'confirm' as 'confirm' | 'warning' | 'info',
  showCancel: true
})

// Reactive data
const plans = ref<Plan[]>([])
const filteredPlans = ref<Plan[]>([])
// Toast notifications
const { success, error } = useToast()
const saving = ref(false)

// Modal states
const showCreateModal = ref(false)
const showEditModal = ref(false)

// Current plan for editing
const currentPlan = ref({
  id: 0,
  nome: '',
  espaco: 0,
  max_servidores: 0
})

// Filters
const filters = ref({
  search: ''
})

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(10)

// Computed properties
const paginatedPlans = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredPlans.value.slice(start, end)
})

const totalItems = computed(() => filteredPlans.value.length)
const totalPages = computed(() => Math.ceil(totalItems.value / itemsPerPage.value))
const startIndex = computed(() => (currentPage.value - 1) * itemsPerPage.value)
const endIndex = computed(() => Math.min(currentPage.value * itemsPerPage.value, totalItems.value))

// Methods
const loadPlans = async () => {
  try {
    // Simulação de dados - será substituído pela API
    plans.value = [
      { id: 1, nome: 'Plano Básico', espaco: 1024, max_servidores: 5, status: 'ativo' },
      { id: 2, nome: 'Plano Premium', espaco: 2560, max_servidores: 15, status: 'ativo' },
      { id: 3, nome: 'Plano Ultra', espaco: 5120, max_servidores: 20, status: 'ativo' }
    ]
    applyFilters()
  } catch (error) {
    error('Erro ao carregar planos.')
  }
}

const applyFilters = () => {
  let result = [...plans.value]

  if (filters.value.search) {
    result = result.filter(plan =>
      plan.nome.toLowerCase().includes(filters.value.search.toLowerCase())
    )
  }

  filteredPlans.value = result
  currentPage.value = 1
}

const getStatusBadgeClass = (status: string) => {
  return status === 'ativo'
    ? 'badge badge-success'
    : 'badge badge-danger'
}

// Modal methods
const openCreateModal = () => {
  currentPlan.value = { id: 0, nome: '', espaco: 0, max_servidores: 0 }
  showCreateModal.value = true
}

const openEditModal = (plan: Plan) => {
  currentPlan.value = { ...plan }
  showEditModal.value = true
}

const closeModal = () => {
  showCreateModal.value = false
  showEditModal.value = false
}

const submitPlan = async () => {
  if (saving.value) return

  try {
    saving.value = true
    if (showCreateModal.value) {
      // Criar novo plano
      const newPlan: Plan = {
        id: Date.now(),
        ...currentPlan.value,
        status: 'ativo'
      }
      plans.value.push(newPlan)
      success('Plano criado com sucesso!')
    } else {
      // Editar plano existente
      const index = plans.value.findIndex(p => p.id === currentPlan.value.id)
      if (index !== -1) {
        plans.value[index] = { ...currentPlan.value }
        success('Plano atualizado com sucesso!')
      }
    }
    applyFilters()
    closeModal()
  } catch (error) {
    error('Erro ao salvar plano.')
  } finally {
    saving.value = false
  }
}

// Galaxy Modal methods
const closeConfirmModal = () => {
  modal.value.isOpen = false
}

const handleModalConfirm = () => {
  modal.value.isOpen = false
}

const confirmDeletePlan = (plan: Plan) => {
  modal.value = {
    isOpen: true,
    title: 'Confirmar Exclusão',
    message: `Tem certeza que deseja excluir o plano "${plan.nome}"?`,
    type: 'warning',
    showCancel: true
  }
}

onMounted(() => {
  loadPlans()
})
</script>

<style scoped>
/* Estilos específicos da página */
.badge {
  display: inline-block;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
}

.badge-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
}

.badge-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
  color: rgba(255, 255, 255, 0.6);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  display: block;
}

.empty-state p {
  margin: 0;
  font-size: 16px;
}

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

.title-text {
  line-height: 1.2;
}

.title-text br {
  display: none;
}

/* Responsividade para o título */
@media (max-width: 768px) {
  .dashboard-title {
    font-size: 28px;
  }

  .title-text br {
    display: block;
  }
}

@media (max-width: 480px) {
  .dashboard-title {
    font-size: 24px;
  }
}
</style>