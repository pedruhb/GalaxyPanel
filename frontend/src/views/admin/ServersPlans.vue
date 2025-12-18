<template>
  <!-- Galaxy Modal -->
  <GalaxyModal
    :is-open="modal.isOpen"
    :title="modal.title"
    :message="modal.message"
    :type="modal.type"
    :show-cancel="modal.showCancel"
    @close="closeGalaxyModal"
    @confirm="handleModalConfirm"
  />

  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-box mr-2"></i>
        <span class="title-text">Planos de Servidores</span>
      </h1>
      <p class="dashboard-subtitle">Gerencie os planos disponíveis para criação de servidores</p>
    </div>


    <!-- Card de Planos -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-list"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Planos Cadastrados</h3>
            <p class="action-description">Gerencie os planos disponíveis para criação de servidores</p>
          </div>
          <button @click="openCreateModal" class="btn-galaxy-primary">
            <i class="fas fa-plus"></i>
            Novo Plano
          </button>
        </div>
        <div class="action-content">

        <!-- Filtros -->
          <div class="filters-section mb-4">
            <div class="search-container">
              <div class="search-input-wrapper">
                <i class="fas fa-search search-icon"></i>
                <input
                  v-model="filters.search"
                  type="text"
                  class="search-input"
                  placeholder="Buscar plano..."
                  @input="applyFilters"
                >
              </div>
            </div>
          </div>

          <!-- Tabela de Planos -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy" v-if="paginatedPlans.length > 0">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Pacote HCP</th>
                    <th>Espaço (MB)</th>
                    <th>RAM Emulador (MB)</th>
                    <th>Descrição</th>
                    <th>vCores</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="paginatedPlans.length === 0">
                    <td colspan="7" class="text-center empty-state">
                      <i class="fas fa-inbox"></i>
                      <p>Nenhum plano encontrado</p>
                    </td>
                  </tr>
                  <tr v-for="plan in paginatedPlans" :key="plan.id">
                    <td class="text-white">{{ plan.name }}</td>
                    <td class="text-white">{{ plan.hestia_code }}</td>
                    <td class="text-white">{{ plan.disk_space }}</td>
                    <td class="text-white">{{ plan.emulator_ram }}</td>
                    <td class="text-white">{{ plan.description || 'Sem descrição' }}</td>
                    <td class="text-white">{{ plan.vcores || '-' }}</td>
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
                </tbody>
              </table>

              <!-- Estado vazio -->
              <div v-else class="empty-state">
                <i class="fas fa-box-open"></i>
                <p>Nenhum plano encontrado.</p>
              </div>
            </div>
          </div>

          <!-- Paginação -->
          <div v-if="totalPages > 1" class="pagination-container">
            <div class="pagination-info">
              Mostrando {{ startIndex + 1 }} a {{ endIndex }} de {{ totalItems }} planos
            </div>
            <div class="pagination-controls">
              <button
                @click="currentPage--"
                :disabled="currentPage <= 1"
                class="btn btn-secondary btn-sm"
              >
                <i class="fas fa-chevron-left"></i>
              </button>

              <span class="pagination-current">
                Página {{ currentPage }} de {{ totalPages }}
              </span>

              <button
                @click="currentPage++"
                :disabled="currentPage >= totalPages"
                class="btn btn-secondary btn-sm"
              >
                <i class="fas fa-chevron-right"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal de Criar/Editar Plano -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showCreateModal || showEditModal" class="modal-overlay" @click.self="closeModal">
          <div class="modal-container">
            <div class="modal-card">
              <div class="modal-header">
                <h3 class="modal-title">
                  <i class="fas fa-plus-circle"></i>
                  {{ showCreateModal ? 'Criar Novo Plano' : 'Editar Plano' }}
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
                      v-model="currentPlan.name"
                      type="text"
                      class="form-input"
                      placeholder="Ex: Plano Básico"
                      required
                    >
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label for="hestiacpCode" class="form-label">Pacote HCP *</label>
                    <div class="custom-select-wrapper">
                      <div
                        class="custom-select"
                        @click="showPackagesDropdown = !showPackagesDropdown"
                      >
                        <span v-if="currentPlan.hestia_code" class="selected-value">
                          {{ currentPlan.hestia_code }}
                        </span>
                        <span v-else class="placeholder">Selecione um pacote HCP</span>
                        <i class="fas fa-chevron-down select-arrow"></i>
                      </div>
                      <div v-if="showPackagesDropdown" class="custom-select-dropdown">
                        <div
                          v-for="pkg in hestiaPackages"
                          :key="pkg.name"
                          class="custom-select-option"
                          @click="selectPackage(pkg)"
                        >
                          {{ pkg.name }}
                        </div>
                        <div v-if="hestiaPackages.length === 0" class="custom-select-option disabled">
                          Carregando packages...
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label for="planSpace" class="form-label">Espaço em Disco (MB) *</label>
                    <input
                      id="planSpace"
                      v-model.number="currentPlan.disk_space"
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
                    <label for="emulatorRam" class="form-label">Memória RAM para emulador (MB) *</label>
                    <input
                      id="emulatorRam"
                      v-model.number="currentPlan.emulator_ram"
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
                    <label for="vCores" class="form-label">vCores *</label>
                    <input
                      id="vCores"
                      v-model.number="currentPlan.vcores"
                      type="number"
                      class="form-input"
                      placeholder="Ex: 2"
                      min="1"
                      required
                    >
                    <small class="form-help">Será usado na flag -XX:ParallelGCThreads</small>
                  </div>
                </div>

                <div class="form-actions">
                  <button type="button" @click="closeModal" class="btn btn-secondary">
                    Cancelar
                  </button>
                  <button type="submit" :disabled="saving" class="btn btn-primary">
                    <i v-if="saving" class="fas fa-spinner fa-spin"></i>
                    {{ showCreateModal ? 'Criar Plano' : 'Salvar Alterações' }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

interface Plan {
  id: number
  name: string
  hestia_code: string
  disk_space: number
  emulator_ram: number
  vcores: number
  description?: string
  price?: string
}

// Modal state
const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'confirm' as 'confirm' | 'warning' | 'info' | 'success' | 'error',
  showCancel: true,
  onConfirm: null as (() => void) | null
})

// Reactive data
const plans = ref<Plan[]>([])
const filteredPlans = ref<Plan[]>([])
const saving = ref(false)
const validationErrors = ref<string[]>([])

// Toast notifications
const { success, error } = useToast()

// Modal states
const showCreateModal = ref(false)
const showEditModal = ref(false)

// Current plan for editing
const currentPlan = ref({
  id: 0,
  name: '',
  hestia_code: '',
  disk_space: 0,
  emulator_ram: 0,
  vcores: 1,
  max_hotels: 0,
  description: '',
  price: ''
})

// HestiaCP packages
const hestiaPackages = ref<Array<{ name: string; diskQuota?: number; shell?: string }>>([])
const showPackagesDropdown = ref(false)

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
    const response = await axios.get('/plans')

    if (response.data.success) {
      plans.value = response.data.data.map((plan: any) => ({
        id: plan.id,
        name: plan.name,
        hestia_code: plan.hestia_code,
        disk_space: plan.disk_space,
        emulator_ram: plan.emulator_ram,
        vcores: plan.vcores || plan.v_cores || 0,
        description: plan.description,
        price: plan.price
      }))
      applyFilters()
    } else {
      // Fallback para dados mock
      plans.value = [
        { id: 1, name: 'Plano Básico', hestia_code: 'basic', disk_space: 1024, emulator_ram: 512, vcores: 2 },
        { id: 2, name: 'Plano Premium', hestia_code: 'premium', disk_space: 2560, emulator_ram: 1024, vcores: 4 },
        { id: 3, name: 'Plano Ultra', hestia_code: 'ultra', disk_space: 5120, emulator_ram: 2048, vcores: 8 }
      ]
      applyFilters()
    }
  } catch (err) {
    console.error('Erro ao carregar planos:', err)
    // Fallback para dados mock
    plans.value = []
    applyFilters()
  }
}

const applyFilters = () => {
  let result = [...plans.value]

  if (filters.value.search) {
    result = result.filter(plan =>
      plan.name.toLowerCase().includes(filters.value.search.toLowerCase())
    )
  }

  filteredPlans.value = result
  currentPage.value = 1
}


// Modal methods
const openCreateModal = () => {
  currentPlan.value = {
    id: 0,
    name: '',
    hestia_code: '',
    disk_space: 0,
    emulator_ram: 0,
    vcores: 1,
    max_hotels: 0,
    description: '',
    price: ''
  }
  loadHestiaPackages()
  showCreateModal.value = true
}

const openEditModal = (plan: Plan) => {
  currentPlan.value = {
    id: plan.id,
    name: plan.name,
    hestia_code: plan.hestia_code,
    disk_space: plan.disk_space,
    emulator_ram: plan.emulator_ram,
    vcores: plan.vcores || 1,
    max_hotels: 0,
    description: plan.description || '',
    price: plan.price || ''
  }
  loadHestiaPackages()
  showEditModal.value = true
}

const closeModal = () => {
  showCreateModal.value = false
  showEditModal.value = false
  showPackagesDropdown.value = false
}

// Load HestiaCP packages
const loadHestiaPackages = async () => {
  try {
    const response = await axios.get('/plans/hestia-packages')
    if (response.data.success) {
      // Os dados já vêm filtrados e estruturados do backend
      hestiaPackages.value = response.data.data || []
    }
  } catch (error) {
    console.error('Erro ao carregar packages HestiaCP:', error)
    // Fallback com packages padrão quando HestiaCP não estiver disponível
    hestiaPackages.value = [
      { name: 'habbo_1', diskQuota: 2048, shell: 'bash' },
      { name: 'habbo_2', diskQuota: 4096, shell: 'bash' },
      { name: 'habbo_3', diskQuota: 6144, shell: 'bash' },
      { name: 'habbo_4', diskQuota: 10240, shell: 'bash' },
      { name: 'habbo_5', diskQuota: 20480, shell: 'bash' }
    ]
  }
}

const selectPackage = (packageData: any) => {
  currentPlan.value.hestia_code = packageData.name
  // Definir automaticamente o espaço em disco baseado no DISK_QUOTA do package
  if (packageData.diskQuota && packageData.diskQuota !== 'unlimited') {
    currentPlan.value.disk_space = packageData.diskQuota
  }
  showPackagesDropdown.value = false
}

const submitPlan = async () => {
  if (saving.value) return

  try {
    saving.value = true

    // Validação adicional no frontend
    if (!currentPlan.value.name?.trim()) {
      validationErrors.value.push('Nome do plano é obrigatório')
    }
    if (!currentPlan.value.hestia_code?.trim()) {
      validationErrors.value.push('Selecione um Pacote HCP')
    }
    if (!currentPlan.value.disk_space || currentPlan.value.disk_space <= 0) {
      validationErrors.value.push('Espaço em disco deve ser maior que 0')
    }
    if (!currentPlan.value.emulator_ram || currentPlan.value.emulator_ram <= 0) {
      validationErrors.value.push('Memória RAM deve ser maior que 0')
    }
    if (!currentPlan.value.vcores || currentPlan.value.vcores <= 0) {
      validationErrors.value.push('vCores deve ser maior que 0')
    }

    // Se há erros de validação, mostrar no toast
    if (validationErrors.value.length > 0) {
      error(validationErrors.value.join(' • '))
      return
    }

    // Limpar erros de validação se passou na validação
    validationErrors.value = []

    if (showCreateModal.value) {
      // Criar novo plano
      const requestData = {
        name: currentPlan.value.name.trim(),
        hestia_code: currentPlan.value.hestia_code.trim(),
        disk_space: Number(currentPlan.value.disk_space),
        emulator_ram: Number(currentPlan.value.emulator_ram),
        vcores: Number(currentPlan.value.vcores)
      }

      const response = await axios.post('/plans', requestData)

      if (response.data.success) {
        plans.value.push({
          id: response.data.data.id,
          name: response.data.data.name || response.data.data.nome,
          hestia_code: response.data.data.hestia_code,
          disk_space: response.data.data.disk_space,
          emulator_ram: response.data.data.emulator_ram,
          vcores: response.data.data.vcores || response.data.data.v_cores || 1,
          description: response.data.data.description,
          price: response.data.data.price
        })
        success('Plano criado com sucesso!')
        closeModal()
        await loadPlans()
      } else {
        throw new Error(response.data.message || 'Erro ao criar plano')
      }
    } else {
      // Editar plano existente
      const requestData = {
        name: currentPlan.value.name.trim(),
        hestia_code: currentPlan.value.hestia_code.trim(),
        disk_space: Number(currentPlan.value.disk_space),
        emulator_ram: Number(currentPlan.value.emulator_ram),
        vcores: Number(currentPlan.value.vcores)
      }

      const response = await axios.put(`/plans/${currentPlan.value.id}`, requestData)

      if (response.data.success) {
        success('Plano atualizado com sucesso!')
        closeModal()
        await loadPlans()
      } else {
        throw new Error(response.data.message || 'Erro ao atualizar plano')
      }
    }
    applyFilters()
    closeModal()
  } catch (error: any) {
    console.error('Erro ao salvar plano:', error)

    // Mostrar erro para o usuário
    error(error.response?.data?.message || error.message || 'Erro desconhecido ao salvar plano')
  } finally {
    saving.value = false
  }
}

// Galaxy Modal methods
const closeConfirmModal = () => {
  modal.value.isOpen = false
}

const showModal = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' | 'confirm' = 'info', showCancel = false, onConfirm: (() => void) | null = null) => {
  modal.value = {
    isOpen: true,
    title,
    message,
    type,
    showCancel,
    onConfirm
  }
}

const closeGalaxyModal = () => {
  modal.value.isOpen = false
  modal.value.onConfirm = null
}

const handleModalConfirm = async () => {
  const modalData = modal.value as any

  if (modalData.planToDelete) {
    try {
      const plan = modalData.planToDelete
      console.log('🗑️ SERVERS PLANS: Fazendo delete do plano', plan.id)

      await deletePlan(plan.id)
      await loadPlans()
      success('Plano excluído com sucesso!')
      console.log('✅ SERVERS PLANS: Delete realizado com sucesso')
    } catch (err: any) {
      console.error('Erro ao excluir plano:', err)
      error(err.response?.data?.message || 'Erro ao excluir plano.')
    } finally {
      // Limpar dados do modal
      delete (modal.value as any).planToDelete
    }
  }

  modal.value.isOpen = false
  modal.value.onConfirm = null
}

const confirmDeletePlan = (plan: Plan) => {
  modal.value = {
    isOpen: true,
    title: 'Confirmar Exclusão',
    message: `Tem certeza que deseja excluir o plano "${plan.name}"? Esta ação não pode ser desfeita.`,
    type: 'confirm',
    showCancel: true,
    onConfirm: null
  }

  // Armazenar o plano para deletar
  ;(modal.value as any).planToDelete = plan
}

const deletePlan = async (planId: number) => {
  const response = await axios.delete(`/plans/${planId}`)

  if (response.data && !response.data.success) {
    throw new Error(response.data.message || 'Erro ao excluir plano')
  }
}

// Função mantida para compatibilidade, mas agora handleModalConfirm faz o trabalho principal
const executeDeletePlan = async () => {
  // Esta função agora é chamada pelo handleModalConfirm
}

onMounted(() => {
  loadPlans()
})
</script>

<style scoped>
/* Galaxy Card Components */
.galaxy-card {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.8) 0%, rgba(49, 46, 129, 0.8) 100%);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  position: relative;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.2);
  margin-bottom: 24px;
}

.galaxy-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 40px rgba(168, 85, 247, 0.4);
  border-color: rgba(168, 85, 247, 0.5);
}

.card-glow {
  position: absolute;
  top: -50%;
  right: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(168, 85, 247, 0.1) 0%, transparent 70%);
  pointer-events: none;
  animation: pulse 3s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.1); }
}

.card-body {
  position: relative;
  z-index: 1;
}

.card-header-galaxy {
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title-galaxy {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-subtitle-galaxy {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  margin: 0;
}

/* Filtros */
.filters-section {
  margin-bottom: 24px;
}

.search-container {
  max-width: 400px;
}

.search-input-wrapper {
  position: relative;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.5);
}

.search-input {
  width: 100%;
  padding: 12px 12px 12px 40px;
  background: rgba(168, 85, 247, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 14px;
}

.search-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.5);
}

/* Tabela */
.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

.table-container {
  min-width: 100%;
}

.table-galaxy {
  width: 100%;
  border-collapse: collapse;
  color: white;
}

.table-galaxy thead {
  background: rgba(168, 85, 247, 0.2);
}

.table-galaxy th {
  padding: 16px;
  text-align: left;
  font-weight: 600;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 2px solid rgba(168, 85, 247, 0.3);
}

.table-galaxy tbody td {
  padding: 16px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.table-galaxy tbody tr {
  transition: all 0.2s ease;
}

.table-galaxy tbody tr:hover {
  background: rgba(168, 85, 247, 0.1);
}

.text-white {
  color: rgba(255, 255, 255, 0.8) !important;
}

.text-center {
  text-align: center;
}

/* Badges */
.badge {
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-success {
  background: rgba(34, 197, 94, 0.2);
  color: #86efac;
}

.badge-danger {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
}

/* Botões */
.btn-galaxy-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
  border: 1px solid rgba(168, 85, 247, 0.5);
  color: white;
  padding: 10px 20px;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-galaxy-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
}

.btn-secondary,
.btn-primary {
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

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.badge {
  display: inline-block;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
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

/* Paginação */
.pagination-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.pagination-info {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pagination-current {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  font-weight: 500;
}

/* Estado vazio */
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

/* Modal */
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

/* Formulários */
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

/* Alertas */
.alert {
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 20px;
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.alert-success {
  background: rgba(34, 197, 94, 0.1);
  border: 1px solid rgba(34, 197, 94, 0.3);
  color: #86efac;
}

.alert-danger {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #fca5a5;
}

.alert strong {
  font-weight: 600;
}

.close {
  background: none;
  border: none;
  color: inherit;
  font-size: 18px;
  cursor: pointer;
  padding: 0;
  margin-left: auto;
  opacity: 0.7;
  transition: opacity 0.2s ease;
}

.close:hover {
  opacity: 1;
}

/* Animações */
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

/* Responsividade */
@media (max-width: 768px) {
  .galaxy-card {
    padding: 16px;
  }

  .card-header-galaxy {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .table-galaxy th,
  .table-galaxy td {
    padding: 12px 8px;
    font-size: 13px;
  }

  .pagination-container {
    flex-direction: column;
    gap: 16px;
    text-align: center;
  }

  .modal-container {
    width: 95%;
  }

  .form-actions {
    flex-direction: column-reverse;
  }

  .form-actions .btn {
    width: 100%;
    justify-content: center;
  }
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

/* Custom Select/Dropdown Styles */
.custom-select-wrapper {
  position: relative;
}

.custom-select {
  width: 100%;
  padding: 12px 16px;
  background: rgba(30, 30, 50, 0.8);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: #ffffff;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.3s ease;
  min-height: 48px;
}

.custom-select:hover {
  border-color: rgba(168, 85, 247, 0.5);
  box-shadow: 0 0 10px rgba(168, 85, 247, 0.2);
}

.custom-select .selected-value {
  color: #ffffff;
  font-weight: 500;
}

.custom-select .placeholder {
  color: rgba(255, 255, 255, 0.5);
}

.custom-select .select-arrow {
  color: rgba(168, 85, 247, 0.8);
  transition: transform 0.3s ease;
}

.custom-select-wrapper.active .select-arrow {
  transform: rotate(180deg);
}

.custom-select-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: rgba(20, 20, 40, 0.95);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-top: none;
  border-radius: 0 0 8px 8px;
  max-height: 200px;
  overflow-y: auto;
  z-index: 1000;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}

.custom-select-option {
  padding: 12px 16px;
  color: #ffffff;
  cursor: pointer;
  transition: background-color 0.2s ease;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.custom-select-option:hover {
  background: rgba(168, 85, 247, 0.2);
}

.custom-select-option:last-child {
  border-bottom: none;
}

.custom-select-option.disabled {
  color: rgba(255, 255, 255, 0.4);
  cursor: not-allowed;
}

.custom-select-option.disabled:hover {
  background: transparent;
}
</style>
