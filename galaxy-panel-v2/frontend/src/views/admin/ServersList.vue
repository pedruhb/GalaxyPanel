<template>
  <div class="page-galaxy">
    <div class="page-header mb-4">
      <h1 class="page-title">
        <i class="fas fa-server mr-2"></i>
        Servidores Hospedados
      </h1>
      <p class="page-subtitle">Gerencie todos os servidores hospedados no sistema</p>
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

    <!-- Filtros e Busca -->
    <div class="galaxy-card filters-card mb-4">
      <div class="filters-container">
        <div class="filter-group">
          <label class="filter-label">
            <i class="fas fa-search"></i> Buscar
          </label>
          <input
            type="text"
            v-model="filters.search"
            @input="applyFilters"
            class="filter-input"
            placeholder="Buscar por usuário, email ou URL..."
          >
        </div>
        <div class="filter-group">
          <label class="filter-label">
            <i class="fas fa-filter"></i> Status
          </label>
          <select v-model="filters.status" @change="applyFilters" class="filter-select">
            <option value="">Todos</option>
            <option value="ativo">Ativos</option>
            <option value="suspenso">Suspensos</option>
          </select>
        </div>
        <div class="filter-group">
          <label class="filter-label">
            <i class="fas fa-user-tag"></i> Dono
          </label>
          <select v-model="filters.owner" @change="applyFilters" class="filter-select">
            <option value="">Todos</option>
            <option value="admin">Admin</option>
            <option value="reseller">Revendedor</option>
          </select>
        </div>
        <div class="filter-group">
          <button @click="clearFilters" class="btn btn-secondary">
            <i class="fas fa-times"></i> Limpar
          </button>
        </div>
      </div>
    </div>

    <!-- Tabela -->
    <div class="galaxy-card table-card">
      <div class="table-responsive">
        <table class="galaxy-table">
          <thead>
            <tr>
              <th>Usuário</th>
              <th>Email Cliente</th>
              <th>URL</th>
              <th>Porta TCP</th>
              <th>Porta MUS</th>
              <th>Porta Nitro</th>
              <th>Status</th>
              <th>Dono</th>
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
              <td class="text-white">{{ server.porta_tcp }}</td>
              <td class="text-white">{{ server.porta_mus }}</td>
              <td class="text-white">{{ server.porta_nitro }}</td>
              <td>
                <span :class="getStatusBadgeClass(server.bloqueado)">
                  {{ server.bloqueado === 'sim' ? 'Suspenso' : 'Ativo' }}
                </span>
              </td>
              <td>
                <span :class="getOwnerBadgeClass(server.dono_tipo)">
                  {{ getOwnerText(server.dono_tipo) }}
                </span>
              </td>
              <td>
                <div class="action-buttons">
                  <button
                    v-if="server.bloqueado === 'nao'"
                    @click="suspendServer(server.id)"
                    :disabled="loadingAction === server.id"
                    class="btn btn-warning btn-sm"
                    title="Suspender servidor"
                  >
                    <i class="fas fa-pause"></i>
                    Suspender
                  </button>
                  <button
                    v-else
                    @click="activateServer(server.id)"
                    :disabled="loadingAction === server.id"
                    class="btn btn-success btn-sm"
                    title="Ativar servidor"
                  >
                    <i class="fas fa-play"></i>
                    Ativar
                  </button>
                  <button
                    @click="deleteServer(server.id)"
                    :disabled="loadingAction === server.id"
                    class="btn btn-danger btn-sm"
                    title="Apagar servidor"
                  >
                    <i class="fas fa-trash"></i>
                    Apagar
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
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
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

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

const filters = ref({
  search: '',
  status: '',
  owner: ''
})

const getOwnerText = (tipo: string) => {
  return tipo === 'admin' ? 'Admin' : 'Revendedor'
}

const getOwnerBadgeClass = (tipo: string) => {
  return tipo === 'admin'
    ? 'badge badge-primary'
    : 'badge badge-info'
}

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

const suspendServer = async (serverId: number) => {
  if (loadingAction.value) return

  loadingAction.value = serverId
  successMessage.value = ''
  errorMessage.value = ''

  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    const server = servers.value.find(s => s.id === serverId)
    if (server) {
      server.bloqueado = 'sim'
    }
    successMessage.value = 'Servidor suspenso com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao suspender servidor.'
  } finally {
    loadingAction.value = null
  }
}

const activateServer = async (serverId: number) => {
  if (loadingAction.value) return

  loadingAction.value = serverId
  successMessage.value = ''
  errorMessage.value = ''

  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    const server = servers.value.find(s => s.id === serverId)
    if (server) {
      server.bloqueado = 'nao'
    }
    successMessage.value = 'Servidor ativado com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao ativar servidor.'
  } finally {
    loadingAction.value = null
  }
}

const deleteServer = async (serverId: number) => {
  if (!confirm('Tem certeza que deseja apagar este servidor? Esta ação não pode ser desfeita.')) {
    return
  }

  loadingAction.value = serverId
  successMessage.value = ''
  errorMessage.value = ''

  try {
    await new Promise(resolve => setTimeout(resolve, 1500))
    servers.value = servers.value.filter(s => s.id !== serverId)
    successMessage.value = 'Servidor apagado com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao apagar servidor.'
  } finally {
    loadingAction.value = null
  }
}

const loadServers = async () => {
  try {
    // Dados simulados - será substituído pela API real
    servers.value = [
      {
        id: 1,
        usuario: 'galaxy_admin',
        cliente_email: 'cliente1@galaxyservers.com',
        hotel_url: 'hotel1.galaxyservers.com',
        porta_tcp: 30001,
        porta_mus: 30002,
        porta_nitro: 30003,
        bloqueado: 'nao',
        dono_tipo: 'admin'
      },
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
  margin-bottom: 24px;
}

.filters-card {
  background: rgba(30, 30, 50, 0.5);
}

.filters-container {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr auto;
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
</style>
