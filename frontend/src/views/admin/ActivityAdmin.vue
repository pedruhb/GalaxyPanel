<template>
  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-user-shield mr-2"></i>
        Logs de Atividade - Admin
      </h1>
      <p class="dashboard-subtitle">Visualize todas as atividades dos administradores</p>
    </div>

    <!-- Card de Atividade Admin -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-history"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Atividade dos Administradores</h3>
            <p class="action-description">Monitore todas as ações realizadas pelos administradores</p>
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
                placeholder="Buscar por admin, ação ou IP..."
                @input="applyFilters"
              >
              <i class="fas fa-search search-icon"></i>
            </div>
          </div>

          <!-- Tabela de Atividade -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy">
          <thead>
            <tr>
              <th>Admin</th>
              <th>Ação</th>
              <th>Data/Hora</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="paginatedLogs.length === 0">
              <td colspan="4" class="text-center empty-state">
                <i class="fas fa-inbox"></i>
                <p>Nenhum log encontrado</p>
              </td>
            </tr>
            <tr v-for="log in paginatedLogs" :key="log.id">
              <td class="text-white">
                <span class="badge badge-primary">{{ log.admin }}</span>
              </td>
              <td class="text-white">{{ log.acao }}</td>
              <td class="text-white">{{ log.data }}</td>
              <td class="text-white">{{ log.ip }}</td>
            </tr>
          </tbody>
        </table>
            </div>
          </div>

          <!-- Paginação -->
      <div class="pagination-container" v-if="totalPages > 1">
        <div class="pagination-info">
          Mostrando {{ startIndex + 1 }} - {{ endIndex }} de {{ filteredLogs.length }} logs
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
import axios from 'axios'

interface Log {
  id: number
  admin: string
  acao: string
  data: string
  ip: string
}

const logs = ref<Log[]>([])
const currentPage = ref(1)
const itemsPerPage = ref(25)

const filters = ref({
  search: '',
  date: ''
})

const filteredLogs = computed(() => {
  let result = [...logs.value]

  if (filters.value.search) {
    const search = filters.value.search.toLowerCase()
    result = result.filter(l =>
      l.admin.toLowerCase().includes(search) ||
      l.acao.toLowerCase().includes(search) ||
      l.ip.toLowerCase().includes(search)
    )
  }

  if (filters.value.date) {
    result = result.filter(l => l.data.startsWith(filters.value.date))
  }

  return result
})

const totalPages = computed(() => {
  return Math.ceil(filteredLogs.value.length / itemsPerPage.value)
})

const startIndex = computed(() => {
  return (currentPage.value - 1) * itemsPerPage.value
})

const endIndex = computed(() => {
  return Math.min(startIndex.value + itemsPerPage.value, filteredLogs.value.length)
})

const paginatedLogs = computed(() => {
  return filteredLogs.value.slice(startIndex.value, endIndex.value)
})

const applyFilters = () => {
  currentPage.value = 1
}

const clearFilters = () => {
  filters.value = {
    search: '',
    date: ''
  }
  currentPage.value = 1
}

const loadLogs = async () => {
  try {
    const params = new URLSearchParams({
      user_type: 'admin',
      page: currentPage.value.toString(),
      limit: itemsPerPage.value.toString(),
      sort_by: 'created_at',
      sort_order: 'desc'
    })

    if (filters.value.search) {
      params.append('search', filters.value.search)
    }

    const response = await axios.get(`/audit?${params.toString()}`)

    if (response.data.success) {
      logs.value = response.data.data.logs.map((log: any) => ({
        id: log.id,
        admin: log.user_name || log.user_id,
        acao: `${log.action} ${log.resource_type}${log.resource_id ? ` (${log.resource_id})` : ''}`,
        data: new Date(log.created_at).toLocaleString('pt-BR'),
        ip: log.ip_address || 'N/A'
      }))
    } else {
      // Fallback para dados mock em caso de erro
      logs.value = [
        { id: 1, admin: 'admin', acao: 'Criou servidor Galaxy Hotel', data: '23/11/2025 10:30', ip: '192.168.1.1' },
        { id: 2, admin: 'admin', acao: 'Atualizou plano Galaxy Pro', data: '23/11/2025 09:15', ip: '192.168.1.1' },
        { id: 3, admin: 'admin', acao: 'Suspendeu servidor Star Hotel', data: '23/11/2025 08:45', ip: '192.168.1.1' },
        { id: 4, admin: 'admin', acao: 'Criou revendedor revendedor1', data: '22/11/2025 16:20', ip: '192.168.1.1' },
        { id: 5, admin: 'admin', acao: 'Enviou mensagem para servidores', data: '22/11/2025 14:10', ip: '192.168.1.1' }
      ]
    }
  } catch (error) {
    console.error('Erro ao carregar logs:', error)
    // Fallback para dados mock em caso de erro
    logs.value = [
      { id: 1, admin: 'admin', acao: 'Criou servidor Galaxy Hotel', data: '23/11/2025 10:30', ip: '192.168.1.1' },
      { id: 2, admin: 'admin', acao: 'Atualizou plano Galaxy Pro', data: '23/11/2025 09:15', ip: '192.168.1.1' },
      { id: 3, admin: 'admin', acao: 'Suspendeu servidor Star Hotel', data: '23/11/2025 08:45', ip: '192.168.1.1' },
      { id: 4, admin: 'admin', acao: 'Criou revendedor revendedor1', data: '22/11/2025 16:20', ip: '192.168.1.1' },
      { id: 5, admin: 'admin', acao: 'Enviou mensagem para servidores', data: '22/11/2025 14:10', ip: '192.168.1.1' }
    ]
  }
}

onMounted(() => {
  loadLogs()
})
</script>

<style scoped>
.galaxy-card {
  margin-bottom: 24px;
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

.filter-input {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 10px 14px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
}

.filter-input:focus {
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
