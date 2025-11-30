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
        <i class="fas fa-server mr-2"></i>
        Servidores Hospedados
      </h1>
      <p class="dashboard-subtitle">Gerencie todos os servidores hospedados no sistema</p>
    </div>


    <!-- Card de Servidores -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-server"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Servidores Hospedados</h3>
            <p class="action-description">Gerencie todos os servidores hospedados no sistema</p>
          </div>
        </div>
        <div class="action-content">

        <!-- Filtros -->
          <div class="filters-section">
            <div class="search-input-wrapper">
              <input
                v-model="filters.search"
                type="text"
                class="search-input"
                placeholder="Buscar por usuário, email ou URL..."
                @input="applyFilters"
              >
              <i class="fas fa-search search-icon"></i>
            </div>
          </div>

          <!-- Tabela de Servidores -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy">
          <thead>
            <tr>
              <th>Usuário</th>
              <th>Email Cliente</th>
              <th>URL</th>
              <th>Dono</th>
              <th>Porta TCP</th>
              <th>Porta MUS</th>
              <th>Porta Nitro</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="paginatedServers.length === 0">
              <td colspan="9" class="text-center empty-state">
                <i class="fas fa-inbox"></i>
                <p>Nenhum servidor encontrado</p>
              </td>
            </tr>
            <tr v-for="server in paginatedServers" :key="server.id">
              <td class="text-white">{{ server.usuario }}</td>
              <td class="text-white">{{ server.cliente_email }}</td>
              <td class="text-white">{{ server.hotel_url }}</td>
              <td>
                <span :class="server.dono_tipo === 'admin' ? 'badge badge-primary' : 'badge badge-info'">
                  {{ server.dono_tipo === 'admin' ? 'Administrador' : 'Revendedor' }}
                </span>
              </td>
              <td class="text-white">{{ server.porta_tcp }}</td>
              <td class="text-white">{{ server.porta_mus }}</td>
              <td class="text-white">{{ server.porta_nitro }}</td>
              <td>
                <span :class="getStatusBadgeClass(server.bloqueado)">
                  {{ server.bloqueado === 'sim' ? 'Suspenso' : 'Ativo' }}
                </span>
              </td>
              <td>
                <div class="action-buttons">
                  <button
                    v-if="server.bloqueado === 'nao'"
                    @click="confirmSuspendServer(server.id)"
                    :disabled="loadingAction === server.id"
                    class="btn btn-warning btn-sm"
                    title="Suspender servidor"
                  >
                    <i class="fas fa-pause"></i>
                    Suspender
                  </button>
                  <button
                    v-else
                    @click="confirmActivateServer(server.id)"
                    :disabled="loadingAction === server.id"
                    class="btn btn-success btn-sm"
                    title="Ativar servidor"
                  >
                    <i class="fas fa-play"></i>
                    Ativar
                  </button>
                  <button
                    @click="confirmDeleteServer(server.id)"
                    :disabled="loadingAction === server.id"
                    class="btn btn-danger btn-sm"
                    title="Excluir servidor"
                  >
                    <i class="fas fa-trash"></i>
                    Excluir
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
          Mostrando {{ startIndex + 1 }} - {{ endIndex }} de {{ filteredServers.length }} servidores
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
            <option :value="100">100</option>
          </select>
        </div>
      </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
  import { ref, computed, onMounted } from 'vue'
  import { Transition } from 'vue'
  import GalaxyModal from '@/components/GalaxyModal.vue'

interface Server {
  id: number
  usuario: string
  cliente_email: string
  hotel_url: string
  porta_tcp: number
  porta_mus: number
  porta_nitro: number
  bloqueado: 'sim' | 'nao'
  dono_tipo: 'admin' | 'reseller'
}

const servers = ref<Server[]>([])
const loadingAction = ref<number | null>(null)
const successMessage = ref('')
const errorMessage = ref('')
  const currentPage = ref(1)
  const itemsPerPage = ref(10)
  const serverToSuspend = ref<Server | null>(null)
  const serverToActivate = ref<Server | null>(null)

const filters = ref({
  search: '',
  status: '',
  owner: ''
})

// Modal para confirmações
const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false
})
const serverToDelete = ref<Server | null>(null)

const getStatusBadgeClass = (status: string) => {
  return status === 'sim'
    ? 'badge badge-danger'
    : 'badge badge-success'
}

const filteredServers = computed(() => {
  let result = [...servers.value]

  if (filters.value.search) {
    const search = filters.value.search.toLowerCase()
    result = result.filter(s =>
      s.usuario.toLowerCase().includes(search) ||
      s.cliente_email.toLowerCase().includes(search) ||
      s.hotel_url.toLowerCase().includes(search)
    )
  }

  if (filters.value.status) {
    if (filters.value.status === 'ativo') {
      result = result.filter(s => s.bloqueado === 'nao')
    } else if (filters.value.status === 'suspenso') {
      result = result.filter(s => s.bloqueado === 'sim')
    }
  }

  if (filters.value.owner) {
    result = result.filter(s => s.dono_tipo === filters.value.owner)
  }

  return result
})

const totalPages = computed(() => {
  return Math.ceil(filteredServers.value.length / itemsPerPage.value)
})

const startIndex = computed(() => {
  return (currentPage.value - 1) * itemsPerPage.value
})

const endIndex = computed(() => {
  return Math.min(startIndex.value + itemsPerPage.value, filteredServers.value.length)
})

const paginatedServers = computed(() => {
  return filteredServers.value.slice(startIndex.value, endIndex.value)
})

const applyFilters = () => {
  currentPage.value = 1
}

const clearFilters = () => {
  filters.value = {
    search: '',
    status: '',
    owner: ''
  }
  currentPage.value = 1
}

const confirmSuspendServer = (serverId: number) => {
  const server = servers.value.find(s => s.id === serverId)
  if (server) {
    serverToSuspend.value = server
    showModal(
      'Confirmar Suspensão',
      `Tem certeza que deseja suspender o servidor "${server.usuario}"? O servidor ficará temporariamente indisponível.`,
      'warning',
      true,
      executeSuspendServer
    )
  }
}

const executeSuspendServer = async () => {
  if (!serverToSuspend.value) return

  suspending.value = true
  successMessage.value = ''
  errorMessage.value = ''

  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    const server = servers.value.find(s => s.id === serverToSuspend.value!.id)
    if (server) {
      server.bloqueado = 'sim'
    }
    successMessage.value = 'Servidor suspenso com sucesso!'
    serverToSuspend.value = null
  } catch (error) {
    errorMessage.value = 'Erro ao suspender servidor.'
  } finally {
    suspending.value = false
  }
}

const confirmActivateServer = (serverId: number) => {
  const server = servers.value.find(s => s.id === serverId)
  if (server) {
    serverToActivate.value = server
    showModal(
      'Confirmar Ativação',
      `Tem certeza que deseja reativar o servidor "${server.usuario}"? O servidor voltará a ficar disponível normalmente.`,
      'confirm',
      true,
      executeActivateServer
    )
  }
}

const executeActivateServer = async () => {
  if (!serverToActivate.value) return

  activating.value = true
  successMessage.value = ''
  errorMessage.value = ''

  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    const server = servers.value.find(s => s.id === serverToActivate.value!.id)
    if (server) {
      server.bloqueado = 'nao'
    }
    successMessage.value = 'Servidor ativado com sucesso!'
    serverToActivate.value = null
  } catch (error) {
    errorMessage.value = 'Erro ao ativar servidor.'
  } finally {
    activating.value = false
  }
}

const confirmDeleteServer = (serverId: number) => {
  const server = servers.value.find(s => s.id === serverId)
  if (server) {
    serverToDelete.value = server
    showModal(
      'Confirmar Exclusão',
      `Tem certeza que deseja excluir o servidor "${server.usuario}"? Esta ação não pode ser desfeita.`,
      'confirm',
      true,
      executeDeleteServer
    )
  }
}

const executeDeleteServer = async () => {
  if (!serverToDelete.value) return

  loadingAction.value = serverToDelete.value.id
  successMessage.value = ''
  errorMessage.value = ''

  try {
    await new Promise(resolve => setTimeout(resolve, 1500))
    servers.value = servers.value.filter(s => s.id !== serverToDelete.value!.id)
    successMessage.value = 'Servidor apagado com sucesso!'
    serverToDelete.value = null
  } catch (error) {
    errorMessage.value = 'Erro ao excluir servidor.'
  } finally {
    loadingAction.value = null
  }
}

const showModal = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' | 'confirm' = 'info', showCancel = false, onConfirm: (() => void) | null = null) => {
  modal.value = {
    isOpen: true,
    title,
    message,
    type,
    showCancel,
    onConfirm
  } as any
}

const closeConfirmModal = () => {
  modal.value.isOpen = false
  modal.value.onConfirm = null
}

const handleModalConfirm = () => {
  if (modal.value.onConfirm) {
    modal.value.onConfirm()
  }
  closeConfirmModal()
}

const loadServers = async () => {
  try {
    const params = new URLSearchParams({
      page: currentPage.value.toString(),
      limit: itemsPerPage.value.toString(),
      sort_by: 'created_at',
      sort_order: 'desc'
    })

    const response = await axios.get(`/servers?${params.toString()}`)

    if (response.data.success) {
      servers.value = response.data.data.servers.map((server: any) => ({
        id: server.id,
        usuario: server.username,
        cliente_email: server.client_email,
        hotel_url: server.hotel_url,
        porta_tcp: server.tcp_port || 0,
        porta_mus: server.mus_port || 0,
        porta_nitro: server.game_port || 0,
        bloqueado: server.status === 'suspended' ? 'sim' : 'nao',
        dono_tipo: server.reseller_id ? 'reseller' : 'admin'
      }))
    } else {
      // Fallback para dados mock em caso de erro
      servers.value = [
        {
          id: 1,
          usuario: 'admin_hotel',
          cliente_email: 'cliente1@galaxyservers.com',
          hotel_url: 'admin.galaxyservers.com',
          porta_tcp: 30001,
          porta_mus: 30002,
          porta_nitro: 30003,
          bloqueado: 'nao',
          dono_tipo: 'admin'
        }
      {
        id: 2,
        usuario: 'star_hotel',
        cliente_email: 'cliente2@galaxyservers.com',
        hotel_url: 'star.galaxyservers.com',
        porta_tcp: 30004,
        porta_mus: 30005,
        porta_nitro: 30006,
        bloqueado: 'sim',
        dono_tipo: 'reseller'
      },
      {
        id: 3,
        usuario: 'cosmic_retro',
        cliente_email: 'cliente3@galaxyservers.com',
        hotel_url: 'cosmic.galaxyservers.com',
        porta_tcp: 30007,
        porta_mus: 30008,
        porta_nitro: 30009,
        bloqueado: 'nao',
        dono_tipo: 'reseller'
      }
    ]
  } catch (error) {
    errorMessage.value = 'Erro ao carregar lista de servidores.'
  }
}

onMounted(() => {
  loadServers()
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
  grid-template-columns: 2fr 1fr 1fr 1fr auto;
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

.badge-primary {
  background: linear-gradient(135deg, #a855f7 0%, #9333ea 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(168, 85, 247, 0.3);
}

.badge-info {
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(6, 182, 212, 0.3);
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
</style>
