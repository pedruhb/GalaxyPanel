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
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-box"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Planos de Revendedores</h3>
            <p class="action-description">Gerencie os planos disponíveis para revendedores</p>
          </div>
          <button @click="openCreateModal" class="btn-galaxy-primary">
            <i class="fas fa-plus"></i>
            Novo Plano
          </button>
        </div>
        <div class="action-content">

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
                    <th>RAM (MB)</th>
                    <th>Máx. Servidores</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="plan in paginatedPlans" :key="plan.id">
                    <td>{{ plan.nome }}</td>
                    <td>{{ plan.espaco }}</td>
                    <td>{{ plan.memoria_ram }}</td>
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
                    <td colspan="6" class="text-center">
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
                  <label for="planSpace" class="form-label">Espaço de Disco (MB) *</label>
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
                  <label for="planRam" class="form-label">Memória RAM (MB) *</label>
                  <input
                    id="planRam"
                    v-model.number="currentPlan.memoria_ram"
                    type="number"
                    class="form-input"
                    placeholder="Ex: 512"
                    min="1"
                    required
                  >
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="maxServers" class="form-label">Máximo de Servidores *</label>
                  <input
                    id="maxServers"
                    v-model.number="currentPlan.max_servidores"
                    type="number"
                    class="form-input"
                    placeholder="Ex: 10"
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
import axios from 'axios'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

interface Plan {
  id: number
  nome: string
  espaco: number
  memoria_ram: number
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
    const response = await axios.get('/admin/resellers/plans')

    if (response.data.success) {
      plans.value = response.data.data.map((plan: any) => ({
        id: plan.id,
        nome: plan.name,
        espaco: plan.max_disk_space,
        memoria_ram: plan.max_hotels, // Usando max_hotels como memória para compatibilidade
        max_servidores: plan.max_hotels,
        status: plan.is_active ? 'ativo' : 'inativo'
      }))
      applyFilters()
    } else {
      plans.value = []
      applyFilters()
    }
  } catch (err) {
    console.error('Erro ao carregar planos:', err)
    error('Erro ao carregar planos.')
    plans.value = []
    applyFilters()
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
  currentPlan.value = { id: 0, nome: '', espaco: 0, memoria_ram: 0, max_servidores: 0 }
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
      const planData = {
        name: currentPlan.value.nome.trim(),
        description: `Plano ${currentPlan.value.nome}`,
        max_hotels: currentPlan.value.max_servidores,
        max_disk_space: currentPlan.value.espaco,
        price: 0 // Será definido pelo admin depois
      }

      const response = await axios.post('/admin/resellers/plans', planData)

      if (response.data.success) {
        await loadPlans()
        closeModal()
        success('Plano criado com sucesso!')
      } else {
        throw new Error(response.data.message || 'Erro ao criar plano')
      }
    } else {
      // Editar plano existente
      const planData = {
        name: currentPlan.value.nome.trim(),
        max_hotels: currentPlan.value.max_servidores,
        max_disk_space: currentPlan.value.espaco
      }

      console.log('EDIT PLAN - Current plan data:', currentPlan.value)
      console.log('EDIT PLAN - Sending data:', planData)
      console.log('EDIT PLAN - Plan ID:', currentPlan.value.id)
      console.log('EDIT PLAN - API URL:', `/admin/resellers/plans/${currentPlan.value.id}`)

      try {
        const response = await axios.put(`/admin/resellers/plans/${currentPlan.value.id}`, planData)

        console.log('EDIT PLAN - Response:', response.data)
        console.log('EDIT PLAN - Response status:', response.status)

        if (response.data.success) {
          await loadPlans()
          closeModal()
          success('Plano atualizado com sucesso!')
        } else {
          throw new Error(response.data.message || 'Erro ao atualizar plano')
        }
      } catch (apiError: any) {
        console.error('EDIT PLAN - API Error:', apiError)
        console.error('EDIT PLAN - Response data:', apiError.response?.data)
        console.error('EDIT PLAN - Response status:', apiError.response?.status)
        throw apiError
      }
    }
  } catch (err: any) {
    console.error('Erro ao salvar plano:', err)
    error(err.response?.data?.message || 'Erro ao salvar plano.')
  } finally {
    saving.value = false
  }
}

// Galaxy Modal methods
const closeConfirmModal = () => {
  modal.value.isOpen = false
}

const confirmDeletePlan = (plan: Plan) => {
  modal.value = {
    isOpen: true,
    title: 'Confirmar Exclusão',
    message: `Tem certeza que deseja excluir o plano "${plan.nome}"? Esta ação não pode ser desfeita.`,
    type: 'confirm',
    showCancel: true
  }

  // Armazenar o plano para deletar
  ;(modal.value as any).planToDelete = plan
}

const handleModalConfirm = async () => {
  const modalData = modal.value as any

  if (modalData.planToDelete) {
    try {
      const plan = modalData.planToDelete
      console.log('🗑️ RESELLERS PLANS: Fazendo delete do plano', plan.id)

      const response = await axios.delete(`/admin/resellers/plans/${plan.id}`)

      if (response.data.success) {
        await loadPlans()
        success('Plano deletado com sucesso!')
        console.log('✅ RESELLERS PLANS: Delete realizado com sucesso')
      } else {
        throw new Error(response.data.message || 'Erro ao deletar plano')
      }
    } catch (err: any) {
      console.error('Erro ao deletar plano:', err)
      error(err.response?.data?.message || 'Erro ao deletar plano.')
    } finally {
      // Limpar dados do modal
      delete (modal.value as any).planToDelete
    }
  }

  modal.value.isOpen = false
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

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  padding: 20px;
}

.modal-container {
  width: 100%;
  max-width: 500px;
  position: relative;
}

.modal-card {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(49, 46, 129, 0.95) 100%);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 16px;
  overflow: hidden;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.modal-title {
  color: white;
  font-size: 18px;
  font-weight: 700;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 18px;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.btn-close:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}

.modal-body {
  padding: 24px;
}

.form-row {
  margin-bottom: 20px;
}

.form-group {
  width: 100%;
}

.form-label {
  display: block;
  color: white;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 8px;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(168, 85, 247, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  transition: all 0.2s ease;
}

.form-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.5);
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

/* Modal Animations */
.modal-enter-active {
  transition: opacity 0.3s ease;
}

.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-card {
  animation: modalSlideIn 0.3s ease;
}

.modal-leave-active .modal-card {
  animation: modalSlideOut 0.2s ease;
}

@keyframes modalSlideIn {
  from {
    transform: translateY(-50px) scale(0.9);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

@keyframes modalSlideOut {
  from {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
  to {
    transform: translateY(-50px) scale(0.9);
    opacity: 0;
  }
}
</style>