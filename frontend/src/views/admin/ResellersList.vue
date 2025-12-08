<template>
  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-store mr-2"></i>
        Lista de Revendedores
      </h1>
      <p class="dashboard-subtitle">Gerencie os revendedores do sistema</p>
    </div>


    <!-- Card de Revendedores -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-users"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Revendedores</h3>
            <p class="action-description">Gerencie todos os revendedores do sistema</p>
          </div>
          <button @click="openCreateModal" class="btn-galaxy-primary">
            <i class="fas fa-plus"></i>
            Novo Revendedor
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
                placeholder="Buscar por usuário ou email..."
                @input="applyFilters"
              >
              <i class="fas fa-search search-icon"></i>
            </div>
          </div>

          <!-- Tabela de Revendedores -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy">
          <thead>
            <tr>
              <th>Usuário</th>
              <th>Email</th>
              <th>Uso</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="paginatedResellers.length === 0">
              <td colspan="5" class="text-center empty-state">
                <i class="fas fa-inbox"></i>
                <p>Nenhum revendedor encontrado</p>
              </td>
            </tr>
            <tr v-for="reseller in paginatedResellers" :key="reseller.id">
              <td class="text-white">{{ reseller.usuario }}</td>
              <td class="text-white">{{ reseller.email }}</td>
              <td class="text-white">
                <div class="usage-info">
                  <div class="usage-item">
                    <i class="fas fa-server"></i>
                    {{ reseller.used_hotels || 0 }}/{{ reseller.plan_max_hotels || 0 }}
                  </div>
                  <div class="usage-item">
                    <i class="fas fa-hdd"></i>
                    {{ formatBytes(reseller.used_disk_space || 0) }}/{{ formatBytes(reseller.plan_disk_space || 0) }}
                  </div>
                  <div class="usage-item">
                    <i class="fas fa-memory"></i>
                    {{ formatMB(reseller.used_memory || 0) }}/{{ formatMB(reseller.plan_ram_memory || 0) }}
                  </div>
                </div>
              </td>
              <td>
                <span :class="getStatusBadgeClass(reseller.status)">
                  {{ reseller.status === 'active' ? 'Ativo' : 'Inativo' }}
                </span>
              </td>
              <td>
                <div class="action-buttons">
                  <button @click="editReseller(reseller)" class="btn btn-warning btn-sm">
                    <i class="fas fa-edit"></i> Editar
                  </button>
                  <button @click="toggleStatus(reseller.id)" class="btn btn-sm" :class="reseller.status === 'active' ? 'btn-secondary' : 'btn-success'">
                    <i :class="reseller.status === 'active' ? 'fas fa-ban' : 'fas fa-check'"></i>
                    {{ reseller.status === 'active' ? 'Desativar' : 'Ativar' }}
                  </button>
                  <button @click="confirmDeleteReseller(reseller)" class="btn btn-danger btn-sm">
                    <i class="fas fa-trash"></i>
                    Apagar
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
            </div>
          </div>

          <!-- Paginação -->
      <div class="pagination-container" v-if="totalPages > 1">
        <div class="pagination-info">
          Mostrando {{ startIndex + 1 }} - {{ endIndex }} de {{ filteredResellers.length }} revendedores
        </div>
        <div class="pagination-controls">
          <button
            @click="currentPage = 1"
            :disabled="currentPage === 1"
            class="btn btn-pagination"
          >
            <i class="fas fa-angle-double-left"></i>
          </button>
          <button
            @click="currentPage--"
            :disabled="currentPage === 1"
            class="btn btn-pagination"
          >
            <i class="fas fa-angle-left"></i>
          </button>
          <span class="pagination-page">
            Página {{ currentPage }} de {{ totalPages }}
          </span>
          <button
            @click="currentPage++"
            :disabled="currentPage === totalPages"
            class="btn btn-pagination"
          >
            <i class="fas fa-angle-right"></i>
          </button>
          <button
            @click="currentPage = totalPages"
            :disabled="currentPage === totalPages"
            class="btn btn-pagination"
          >
            <i class="fas fa-angle-double-right"></i>
          </button>
        </div>
        <div class="pagination-size">
          <label>Itens por página:</label>
          <select v-model="itemsPerPage" @change="currentPage = 1" class="pagination-select">
            <option :value="10">10</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
          </select>
        </div>
      </div>
        </div>
      </div>
    </div>

  </div>

  <!-- Modal de criar revendedor -->
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="showCreateModal" class="modal-overlay" @click="closeModal">
        <div class="modal-container">
          <div class="modal-card" @click.stop>
            <div class="modal-header">
              <h3 class="modal-title">
                <i class="fas fa-user-plus"></i>
                {{ isEditing ? 'Editar Revendedor' : 'Criar Novo Revendedor' }}
              </h3>
              <button @click="closeModal" class="btn-close">
                <i class="fas fa-times"></i>
              </button>
            </div>

            <form @submit.prevent="submitReseller" class="modal-body">
              <div class="form-row">
                <div class="form-group">
                  <label for="resellerName" class="form-label">Nome do Revendedor *</label>
                  <input
                    id="resellerName"
                    v-model="currentReseller.nome"
                    type="text"
                    class="form-input"
                    placeholder="Ex: João Silva"
                    required
                  >
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="resellerEmail" class="form-label">Email *</label>
                  <input
                    id="resellerEmail"
                    v-model="currentReseller.email"
                    type="email"
                    class="form-input"
                    placeholder="Ex: joao@exemplo.com"
                    required
                  >
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="resellerUsername" class="form-label">Nome de Usuário *</label>
                  <input
                    id="resellerUsername"
                    v-model="currentReseller.usuario"
                    type="text"
                    class="form-input"
                    placeholder="Ex: joaosilva"
                    required
                  >
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="resellerPassword" class="form-label">Senha {{ isEditing ? '(deixe vazio para manter)' : '*' }}</label>
                  <input
                    id="resellerPassword"
                    v-model="currentReseller.senha"
                    type="password"
                    class="form-input"
                    :placeholder="isEditing ? 'Digite nova senha (opcional)' : 'Digite uma senha segura'"
                    :required="!isEditing"
                  >
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">
                    <i class="fas fa-box"></i> Plano *
                  </label>
                  <div class="custom-select-wrapper">
                    <div
                      class="custom-select"
                      data-select="plano"
                      @click="toggleSelect('plano')"
                      :class="{ 'open': selectOpen.plano }"
                    >
                      <div class="custom-select-value">
                        <span v-if="!currentReseller.plano_id" class="placeholder">Selecione um plano...</span>
                        <span v-else class="selected-value">
                          {{ getSelectedPlanName(currentReseller.plano_id) }}
                        </span>
                      </div>
                      <div class="custom-select-arrow">
                        <i class="fas fa-chevron-down" :class="{ 'rotated': selectOpen.plano }"></i>
                      </div>
                    </div>
                    <div class="custom-select-dropdown" v-show="selectOpen.plano">
                      <div
                        class="custom-select-option"
                        v-for="plan in availablePlans"
                        :key="plan.id"
                        @click="selectOption('plano', plan.id)"
                        :class="{ 'selected': currentReseller.plano_id === plan.id }"
                      >
                        {{ plan.name }}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="form-actions">
                <button type="button" @click="closeModal" class="btn btn-secondary">
                  Cancelar
                </button>
                <button type="submit" :disabled="saving" class="btn btn-primary">
                  <i v-if="saving" class="fas fa-spinner fa-spin"></i>
                  <i v-else class="fas fa-save"></i>
                  {{ saving ? (isEditing ? 'Atualizando...' : 'Criando...') : (isEditing ? 'Atualizar Revendedor' : 'Criar Revendedor') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- Modal de confirmação de exclusão -->
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="showDeleteModal" class="modal-overlay" @click="closeDeleteModal">
        <div class="modal-container">
          <div class="modal-card" @click.stop>
            <div class="modal-header">
              <h3 class="modal-title">
                <i class="fas fa-exclamation-triangle"></i>
                Confirmar Exclusão
              </h3>
              <button @click="closeDeleteModal" class="btn-close">
                <i class="fas fa-times"></i>
              </button>
            </div>

            <form class="modal-body">
              <div class="warning-message">
                <div class="warning-icon">
                  <i class="fas fa-exclamation-triangle"></i>
                </div>
                <div class="warning-content">
                  <h4>ATENÇÃO: Ação Irreversível</h4>
                  <p>Você está prestes a excluir a revenda <strong>{{ resellerToDelete?.usuario }}</strong>.</p>
                  <p class="danger-text">Esta ação irá excluir permanentemente:</p>
                  <ul class="danger-list">
                    <li>✅ A conta da revenda</li>
                    <li>❌ Todos os hotéis criados por esta revenda</li>
                    <li>❌ Todos os dados dos hotéis</li>
                    <li>❌ Todos os usuários dos hotéis</li>
                  </ul>
                </div>
              </div>

              <!-- Lista de hotéis -->
              <div v-if="resellerHotels.length > 0" class="hotels-list">
                <h5>Hotéis que serão excluídos:</h5>
                <div class="hotels-grid">
                  <div v-for="hotel in resellerHotels" :key="hotel.id" class="hotel-item">
                    <div class="hotel-info">
                      <i class="fas fa-building"></i>
                      <div>
                        <strong>{{ hotel.name }}</strong>
                        <small>
                          <a :href="hotel.url" target="_blank" class="hotel-link">
                            {{ hotel.url }}
                          </a>
                        </small>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="confirmation-text">
                <p>Digite <strong>"EXCLUIR"</strong> para confirmar:</p>
                <input
                  v-model="deleteConfirmation"
                  type="text"
                  class="form-input confirmation-input"
                  placeholder="Digite EXCLUIR"
                >
              </div>

              <div class="form-actions">
                <button type="button" @click="closeDeleteModal" class="btn-secondary">
                  <i class="fas fa-times"></i> Cancelar
                </button>
                <button
                  @click="deleteReseller"
                  :disabled="!canDelete || deleting"
                  class="btn-primary"
                >
                  <i v-if="deleting" class="fas fa-spinner fa-spin"></i>
                  <i v-else class="fas fa-trash"></i>
                  {{ deleting ? 'Excluindo...' : 'Excluir Revenda' }}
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
import { ref, computed, onMounted, onUnmounted } from 'vue'
import axios from 'axios'
import { useToast } from '@/composables/useToast'

interface Reseller {
  id: number
  usuario: string
  email: string
  plan_id?: number
  servidores_count: number
  used_hotels: number
  plan_max_hotels: number
  used_disk_space: number
  plan_disk_space: number
  used_memory: number
  plan_ram_memory: number
  status: 'active' | 'inativo'
}

interface Plan {
  id: number
  name: string
  disk_space: number
  ram_memory: number
  max_hotels: number
  status: 'active' | 'inactive'
}

const resellers = ref<Reseller[]>([])
const loadingAction = ref<number | null>(null)
// Toast notifications
const { success, error } = useToast()
const currentPage = ref(1)
const itemsPerPage = ref(10)

// Modal state
const showCreateModal = ref(false)
const isEditing = ref(false)
const saving = ref(false)
const currentReseller = ref({
  nome: '',
  email: '',
  usuario: '',
  senha: '',
  plano_id: ''
})
const availablePlans = ref<Plan[]>([])

// Custom select state
const selectOpen = ref({
  plano: false
})

// Delete modal state
const showDeleteModal = ref(false)
const resellerToDelete = ref<Reseller | null>(null)
const resellerHotels = ref<any[]>([])
const deleteConfirmation = ref('')
const deleting = ref(false)

const filters = ref({
  search: '',
  status: ''
})

const getStatusBadgeClass = (status: string) => {
  return status === 'active'
    ? 'badge badge-success'
    : 'badge badge-danger'
}

const filteredResellers = computed(() => {
  let result = [...resellers.value]

  if (filters.value.search) {
    const search = filters.value.search.toLowerCase()
    result = result.filter(r =>
      r.usuario.toLowerCase().includes(search) ||
      r.email.toLowerCase().includes(search)
    )
  }

  if (filters.value.status) {
    result = result.filter(r => r.status === filters.value.status)
  }

  return result
})

const totalPages = computed(() => {
  return Math.ceil(filteredResellers.value.length / itemsPerPage.value)
})

const startIndex = computed(() => {
  return (currentPage.value - 1) * itemsPerPage.value
})

const endIndex = computed(() => {
  return Math.min(startIndex.value + itemsPerPage.value, filteredResellers.value.length)
})

const paginatedResellers = computed(() => {
  return filteredResellers.value.slice(startIndex.value, endIndex.value)
})

const applyFilters = () => {
  currentPage.value = 1
}

const clearFilters = () => {
  filters.value = {
    search: '',
    status: ''
  }
  currentPage.value = 1
}

const editReseller = (reseller: Reseller) => {
  console.log('Editar revendedor:', reseller)
  currentReseller.value = {
    id: reseller.id,
    nome: reseller.usuario, // O nome do revendedor é o usuário
    email: reseller.email,
    usuario: reseller.usuario,
    senha: '', // Senha vazia para edição (não mostra senha atual)
    plano_id: reseller.plan_id
  }
  isEditing.value = true
  showCreateModal.value = true
}

// Modal functions
const openCreateModal = () => {
  currentReseller.value = {
    nome: '',
    email: '',
    usuario: '',
    senha: '',
    plano_id: ''
  }
  isEditing.value = false
  showCreateModal.value = true
}

const closeModal = () => {
  showCreateModal.value = false
  isEditing.value = false
}

// Custom select functions
const toggleSelect = (selectName: string) => {
  selectOpen.value[selectName] = !selectOpen.value[selectName]
}

const selectOption = (selectName: string, value: any) => {
  if (selectName === 'plano') {
    currentReseller.value.plano_id = value
  }
  selectOpen.value[selectName] = false
}

const getSelectedPlanName = (planId: any) => {
  const plan = availablePlans.value.find(p => p.id === planId)
  return plan ? plan.name : ''
}

// Funções de formatação
const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

const formatMB = (mb: number) => {
  if (mb === 0) return '0 MB'
  if (mb < 1024) return `${mb} MB`
  return `${(mb / 1024).toFixed(1)} GB`
}
}

// Click outside handler for custom selects
const handleClickOutside = (event: Event) => {
  const target = event.target as HTMLElement
  if (!target.closest('.custom-select-wrapper')) {
    selectOpen.value.plano = false
  }
}

const submitReseller = async () => {
  if (saving.value) return

  try {
    saving.value = true

    // Validação básica - senha só é obrigatória na criação
    if (!currentReseller.value.nome || !currentReseller.value.email ||
        !currentReseller.value.usuario || !currentReseller.value.plano_id) {
      error('Preencha todos os campos obrigatórios.')
      return
    }

    // Senha só é obrigatória na criação
    if (!isEditing.value && !currentReseller.value.senha) {
      error('A senha é obrigatória para novos revendedores.')
      return
    }

    let resellerData: any = {
      username: currentReseller.value.usuario.trim(),
      email: currentReseller.value.email.trim(),
      plan_id: parseInt(currentReseller.value.plano_id)
    }

    // Incluir senha apenas se foi fornecida (criação ou alteração)
    if (currentReseller.value.senha) {
      resellerData.password = currentReseller.value.senha
    }

    console.log(`${isEditing.value ? 'EDIT' : 'CREATE'} RESELLER - Sending data:`, resellerData)

    let response
    if (isEditing.value) {
      // Edição
      console.log('EDIT RESELLER - Making API call to:', `/admin/resellers/accounts/${currentReseller.value.id}`)
      response = await axios.put(`/admin/resellers/accounts/${currentReseller.value.id}`, resellerData)
    } else {
      // Criação
      console.log('CREATE RESELLER - Making API call to:', '/admin/resellers/accounts')
      response = await axios.post('/admin/resellers/accounts', resellerData)
    }

    console.log(`${isEditing.value ? 'EDIT' : 'CREATE'} RESELLER - Response status:`, response.status)
    console.log(`${isEditing.value ? 'EDIT' : 'CREATE'} RESELLER - Response:`, response.data)

    if (response.data.success) {
      await loadResellers()
      closeModal()
      success(`Revendedor ${isEditing.value ? 'atualizado' : 'criado'} com sucesso!`)
    } else {
      throw new Error(response.data.message || `Erro ao ${isEditing.value ? 'atualizar' : 'criar'} revendedor`)
    }

  } catch (err: any) {
    console.error(`Erro ao ${isEditing.value ? 'atualizar' : 'criar'} revendedor:`, err)
    error(err.response?.data?.message || `Erro ao ${isEditing.value ? 'atualizar' : 'criar'} revendedor.`)
  } finally {
    saving.value = false
  }
}

// Delete modal functions
const confirmDeleteReseller = (reseller: Reseller) => {
  resellerToDelete.value = reseller

  // Simular busca de hotéis criados pela revenda
  resellerHotels.value = [
    { id: 1, name: 'Hotel Paradise', url: 'https://hotelparadise.com' },
    { id: 2, name: 'Galaxy Resort', url: 'https://galaxyresort.com' },
    { id: 3, name: 'Starlight Hotel', url: 'https://starlighthotel.com' }
  ]

  deleteConfirmation.value = ''
  showDeleteModal.value = true
}

const closeDeleteModal = () => {
  showDeleteModal.value = false
  resellerToDelete.value = null
  resellerHotels.value = []
  deleteConfirmation.value = ''
}

const canDelete = computed(() => {
  return deleteConfirmation.value.toUpperCase() === 'EXCLUIR'
})

const deleteReseller = async () => {
  if (!canDelete.value || deleting.value || !resellerToDelete.value) return

  try {
    deleting.value = true

    console.log('DELETE RESELLER - Starting deletion for:', resellerToDelete.value.usuario)
    console.log('DELETE RESELLER - Making API call to:', `/admin/resellers/accounts/${resellerToDelete.value.id}`)

    // Fazer chamada real para a API
    const response = await axios.delete(`/admin/resellers/accounts/${resellerToDelete.value.id}`)

    console.log('DELETE RESELLER - Response status:', response.status)
    console.log('DELETE RESELLER - Response:', response.data)

    if (response.data.success) {
      // Recarregar lista de revendedores
      await loadResellers()

      success(`Revendedor ${resellerToDelete.value.usuario} foi excluído com sucesso!`)
      closeDeleteModal()
    } else {
      throw new Error(response.data.message || 'Erro ao excluir revendedor')
    }

  } catch (err: any) {
    console.error('Erro ao excluir revendedor:', err)
    error(err.response?.data?.message || 'Erro ao excluir revendedor.')
  } finally {
    deleting.value = false
  }
}

const toggleStatus = async (resellerId: number) => {
  if (loadingAction.value) return

  loadingAction.value = resellerId

  try {
    const reseller = resellers.value.find(r => r.id === resellerId)
    if (!reseller) {
      error('Revendedor não encontrado.')
      return
    }

    const newStatus = reseller.status === 'active' ? false : true
    const action = newStatus ? 'ativar' : 'desativar'

    console.log(`TOGGLE STATUS - ${action.toUpperCase()} reseller:`, reseller.usuario)
    console.log('TOGGLE STATUS - Making API call to:', `/admin/resellers/accounts/${resellerId}`)
    console.log('TOGGLE STATUS - Sending data:', { is_active: newStatus })

    // Fazer chamada para a API
    const response = await axios.put(`/admin/resellers/accounts/${resellerId}`, {
      is_active: newStatus
    })

    console.log('TOGGLE STATUS - Response status:', response.status)
    console.log('TOGGLE STATUS - Response:', response.data)

    if (response.data.success) {
      // Recarregar lista de revendedores para refletir mudanças
      await loadResellers()
      success(`Revendedor ${reseller.usuario} foi ${action}do com sucesso!`)
    } else {
      throw new Error(response.data.message || `Erro ao ${action} revendedor`)
    }

  } catch (err: any) {
    console.error('Erro ao alterar status do revendedor:', err)
    error(err.response?.data?.message || 'Erro ao alterar status do revendedor.')
  } finally {
    loadingAction.value = null
  }
}

const loadResellers = async () => {
  try {
    const response = await axios.get('/admin/resellers/accounts')

    if (response.data.success) {
      console.log('🎯 FRONTEND: Carregando revendedores, response:', response.data)
      console.log('🎯 FRONTEND: Data type:', typeof response.data.data)
      console.log('🎯 FRONTEND: Data is array:', Array.isArray(response.data.data))

      const accounts = Array.isArray(response.data.data) ? response.data.data : []
      resellers.value = accounts.map((account: any) => ({
        id: account.id,
        usuario: account.username,
        email: account.email,
        plan_id: account.plan_id,
        servidores_count: account.used_hotels || 0,
        used_hotels: account.used_hotels || 0,
        plan_max_hotels: account.plan_max_hotels || 0,
        used_disk_space: account.used_disk_space || 0,
        plan_disk_space: account.plan_disk_space || 0,
        used_memory: account.used_memory || 0,
        plan_ram_memory: account.plan_ram_memory || 0,
        status: account.is_active ? 'active' : 'inativo'
      }))
      console.log('🎯 FRONTEND: Revendedores carregados:', resellers.value.length)
    } else {
      resellers.value = []
    }
  } catch (error) {
    console.error('Erro ao carregar revendedores:', error)
    resellers.value = []
  }
}

// Load available plans
const loadAvailablePlans = async () => {
  try {
    console.log('🎯 FRONTEND: Carregando planos disponíveis')
    const response = await axios.get('/admin/resellers/plans')
    console.log('🎯 FRONTEND: Response da API:', response.data)

    if (response.data.success && response.data.data) {
      console.log('🎯 FRONTEND: Mapeando planos:', response.data.data.length)
      availablePlans.value = response.data.data.map((plan: any) => ({
        id: plan.id,
        name: plan.name,
        disk_space: plan.disk_space,
        ram_memory: plan.ram_memory,
        max_hotels: plan.max_hotels,
        status: plan.is_active ? 'active' : 'inactive'
      }))
      console.log('🎯 FRONTEND: Planos mapeados:', availablePlans.value.length)
    } else {
      console.log('🎯 FRONTEND: API retornou sem dados ou erro')
      availablePlans.value = []
    }
  } catch (err) {
    console.error('Erro ao carregar planos:', err)
    availablePlans.value = []
  }
}

onMounted(() => {
  loadResellers()
  loadAvailablePlans()
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.page-galaxy {
  width: 100%;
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


.filters-card {
  background: rgba(30, 30, 50, 0.5);
}

.filters-container {
  display: grid;
  grid-template-columns: 2fr 1fr auto;
  gap: 16px;
  align-items: end;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.filter-input,
.filter-select {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 10px 14px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
}

.filter-input:focus,
.filter-select:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.filter-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.table-card {
  padding: 0;
  overflow: hidden;
}

.table-responsive {
  overflow-x: auto;
}

.galaxy-table {
  width: 100%;
  border-collapse: collapse;
  color: white;
}

.galaxy-table thead {
  background: rgba(168, 85, 247, 0.2);
}

.galaxy-table thead th {
  padding: 16px;
  text-align: left;
  font-weight: 600;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 2px solid rgba(168, 85, 247, 0.3);
}

.galaxy-table tbody td {
  padding: 16px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.galaxy-table tbody tr:hover {
  background: rgba(168, 85, 247, 0.1);
}

.text-white {
  color: white;
}

.text-center {
  text-align: center;
}

.empty-state {
  padding: 60px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state p {
  margin: 0;
  font-size: 16px;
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

.action-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
}

.btn-warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
}

.btn-warning:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(245, 158, 11, 0.4);
}

.btn-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
}

.btn-success:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(34, 197, 94, 0.4);
}

.btn-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

.btn-danger:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(239, 68, 68, 0.4);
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

.pagination-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  background: rgba(20, 20, 40, 0.5);
  border-top: 1px solid rgba(168, 85, 247, 0.2);
  flex-wrap: wrap;
  gap: 16px;
}

.pagination-info {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-pagination {
  background: rgba(168, 85, 247, 0.2);
  border: 1px solid rgba(168, 85, 247, 0.3);
  color: white;
  padding: 8px 12px;
  min-width: 36px;
}

.btn-pagination:hover:not(:disabled) {
  background: rgba(168, 85, 247, 0.3);
  border-color: rgba(168, 85, 247, 0.5);
}

.btn-pagination:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.pagination-page {
  color: white;
  font-size: 14px;
  font-weight: 600;
  padding: 0 12px;
}

.pagination-size {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.pagination-select {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 6px;
  padding: 6px 10px;
  color: white;
  font-size: 14px;
  cursor: pointer;
}

.pagination-select:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
}

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
}

@media (max-width: 1024px) {
  .filters-container {
    grid-template-columns: 1fr;
  }

  .pagination-container {
    flex-direction: column;
    align-items: stretch;
  }

  .pagination-controls {
    justify-content: center;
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

/* Delete Modal Styles */
.warning-message {
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(220, 38, 38, 0.1) 100%);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 24px;
}

.warning-message .warning-icon {
  font-size: 24px;
  color: #ef4444;
  margin-bottom: 12px;
}

.warning-message h4 {
  color: #ef4444;
  font-size: 18px;
  font-weight: 700;
  margin: 0 0 12px 0;
}

.warning-message p {
  color: white;
  margin: 0 0 16px 0;
  font-size: 14px;
}

.danger-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.danger-list li {
  color: white;
  font-size: 14px;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.hotels-list {
  margin-top: 24px;
}

.hotels-list h5 {
  color: #ef4444;
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 12px 0;
}

.hotels-grid {
  display: grid;
  gap: 8px;
}

.hotel-item {
  background: rgba(20, 20, 40, 0.5);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 8px;
  padding: 12px;
}

.hotel-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.hotel-info i {
  color: #a855f7;
  font-size: 16px;
}

.hotel-info strong {
  color: white;
  font-size: 14px;
  display: block;
}

.hotel-info small {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
}

.hotel-link {
  color: #a855f7;
  text-decoration: none;
  transition: color 0.2s ease;
}

.hotel-link:hover {
  color: #c084fc;
  text-decoration: underline;
}

.confirmation-text {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.confirmation-text p {
  color: white;
  margin: 0 0 12px 0;
  font-size: 14px;
}

.confirmation-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(20, 20, 40, 0.8);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  text-align: center;
  font-weight: 600;
  text-transform: uppercase;
  transition: all 0.2s ease;
}

.confirmation-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.confirmation-input.error {
  border-color: rgba(239, 68, 68, 0.6);
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.15);
}


/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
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
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  overflow: hidden;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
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

/* Custom Select Styles */
.custom-select-wrapper {
  position: relative;
  width: 100%;
}

.custom-select {
  background: linear-gradient(135deg, rgba(20, 20, 40, 0.9) 0%, rgba(30, 30, 60, 0.9) 100%);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 14px 16px;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  backdrop-filter: blur(10px);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 20px;
  overflow: hidden;
}

.custom-select::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(168, 85, 247, 0.1), transparent);
  transition: left 0.5s ease;
}

.custom-select:hover::before {
  left: 100%;
}

.custom-select:hover {
  border-color: rgba(168, 85, 247, 0.5);
  box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.08);
}

.custom-select.open {
  border-color: rgba(168, 85, 247, 0.8);
  box-shadow: 0 0 0 4px rgba(168, 85, 247, 0.15), 0 0 20px rgba(168, 85, 247, 0.1);
}

.custom-select-value {
  flex: 1;
  overflow: hidden;
}

.custom-select-value .placeholder {
  color: rgba(255, 255, 255, 0.5);
  font-style: italic;
}

.custom-select-value .selected-value {
  color: white;
  font-weight: 500;
}

.custom-select-arrow {
  margin-left: 12px;
  transition: transform 0.3s ease;
}

.custom-select-arrow .rotated {
  transform: rotate(180deg);
}

.custom-select-arrow i {
  color: rgba(168, 85, 247, 0.8);
  font-size: 14px;
}

.custom-select-dropdown {
  position: fixed;
  background: linear-gradient(135deg, rgba(20, 20, 40, 0.95) 0%, rgba(30, 30, 60, 0.95) 100%);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(168, 85, 247, 0.1);
  backdrop-filter: blur(20px);
  z-index: 9999;
  max-height: 200px;
  overflow-y: auto;
  animation: dropdownSlideIn 0.3s ease;
  width: var(--dropdown-width);
  left: var(--dropdown-left);
  top: var(--dropdown-top);
}

.custom-select-dropdown::-webkit-scrollbar {
  width: 6px;
}

.custom-select-dropdown::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 3px;
}

.custom-select-dropdown::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 3px;
}

.custom-select-dropdown::-webkit-scrollbar-thumb:hover {
  background: rgba(168, 85, 247, 0.7);
}

.custom-select-option {
  padding: 12px 16px;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  transition: all 0.2s ease;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  font-size: 14px;
}

.custom-select-option:last-child {
  border-bottom: none;
}

.custom-select-option:hover {
  background: rgba(168, 85, 247, 0.15);
  color: white;
}

.custom-select-option.selected {
  background: rgba(168, 85, 247, 0.2);
  color: white;
  border-left: 3px solid rgba(168, 85, 247, 0.8);
  font-weight: 600;
}

@keyframes dropdownSlideIn {
  from {
    opacity: 0;
    transform: translateY(-10px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* Estilos para a coluna de uso */
.usage-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.usage-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.8);
}

.usage-item i {
  width: 12px;
  color: rgba(168, 85, 247, 0.8);
}
</style>
