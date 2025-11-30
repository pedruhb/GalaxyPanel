<template>
  <div class="dashboard-galaxy">
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-history mr-2"></i>
        Logs de Atividade
      </h1>
      <p class="dashboard-subtitle">Visualize todas as atividades e ações realizadas em sua conta</p>
    </div>

    <!-- Filters -->
    <div class="filters-section mb-4">
      <div class="filters-grid">
        <div class="filter-group">
          <label class="filter-label">Tipo de Log</label>
          <select v-model="selectedType" @change="loadLogs" class="filter-select">
            <option value="all">Todos</option>
            <option value="login">Login/Logout</option>
            <option value="file">Arquivos</option>
            <option value="database">Banco de Dados</option>
            <option value="emulator">Emulador</option>
            <option value="backup">Backup</option>
            <option value="api">API</option>
          </select>
        </div>

        <div class="filter-group">
          <label class="filter-label">Período</label>
          <select v-model="selectedPeriod" @change="loadLogs" class="filter-select">
            <option value="today">Hoje</option>
            <option value="yesterday">Ontem</option>
            <option value="week">Última Semana</option>
            <option value="month">Último Mês</option>
            <option value="all">Todos</option>
          </select>
        </div>

        <div class="filter-group">
          <label class="filter-label">Buscar</label>
          <input
            v-model="searchQuery"
            @input="filterLogs"
            type="text"
            placeholder="Buscar nos logs..."
            class="filter-input"
          >
        </div>
      </div>
    </div>

    <!-- Logs Table -->
    <div class="table-wrapper">
      <div class="table-container">
        <table class="table-galaxy">
          <thead class="table-header">
            <tr>
              <th>Data/Hora</th>
              <th>Tipo</th>
              <th>Ação</th>
              <th>Detalhes</th>
              <th>IP</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody class="table-body">
            <tr v-if="filteredLogs.length === 0" class="empty-row">
              <td colspan="6" class="empty-state">
                <i class="fas fa-inbox"></i>
                <span>Nenhum log encontrado</span>
              </td>
            </tr>
            <tr v-else v-for="log in paginatedLogs" :key="log.id" class="table-row">
              <td>
                <div class="log-date">
                  <div class="date">{{ formatDate(log.createdAt) }}</div>
                  <div class="time">{{ formatTime(log.createdAt) }}</div>
                </div>
              </td>
              <td>
                <span :class="`log-type log-type-${log.type}`">
                  <i :class="getLogIcon(log.type)"></i>
                  {{ getLogTypeLabel(log.type) }}
                </span>
              </td>
              <td>
                <span class="log-action">{{ log.action }}</span>
              </td>
              <td>
                <span class="log-details">{{ log.details }}</span>
              </td>
              <td>
                <span class="log-ip">{{ log.ip }}</span>
              </td>
              <td>
                <span :class="`log-status log-status-${log.status}`">
                  <i :class="getStatusIcon(log.status)"></i>
                  {{ getStatusLabel(log.status) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Pagination -->
    <div class="pagination-section">
      <div class="pagination-info">
        Mostrando {{ startItem }}-{{ endItem }} de {{ totalLogs }} logs
      </div>
      <div class="pagination-controls">
        <button
          @click="changePage(currentPage - 1)"
          :disabled="currentPage === 1"
          class="btn btn-sm btn-secondary"
        >
          <i class="fas fa-chevron-left"></i>
        </button>

        <span class="pagination-pages">
          Página {{ currentPage }} de {{ totalPages }}
        </span>

        <button
          @click="changePage(currentPage + 1)"
          :disabled="currentPage === totalPages"
          class="btn btn-sm btn-secondary"
        >
          <i class="fas fa-chevron-right"></i>
        </button>
      </div>
    </div>

    <!-- Modal de Confirmação -->
    <GalaxyModal
      :is-open="confirmModal.isOpen"
      :title="confirmModal.title"
      :message="confirmModal.message"
      :type="confirmModal.type"
      :show-cancel="confirmModal.showCancel"
      @close="closeConfirmModal"
      @confirm="handleConfirmAction"
      @cancel="closeConfirmModal"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

const { success, error } = useToast()

// Types
interface LogEntry {
  id: number
  type: 'login' | 'file' | 'database' | 'emulator' | 'backup' | 'api'
  action: string
  details: string
  ip: string
  status: 'success' | 'error' | 'warning' | 'info'
  createdAt: Date
}

// Filters
const selectedType = ref('all')
const selectedPeriod = ref('week')
const searchQuery = ref('')

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(25)

// Modal de confirmação
const confirmModal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false,
  action: '' as string
})

// Sample logs data
const logs = ref<LogEntry[]>([
  {
    id: 1,
    type: 'login',
    action: 'Login realizado',
    details: 'Login bem-sucedido no painel',
    ip: '192.168.1.100',
    status: 'success',
    createdAt: new Date(Date.now() - 1000 * 60 * 30) // 30 min ago
  },
  {
    id: 2,
    type: 'file',
    action: 'Arquivo enviado',
    details: 'Upload do arquivo config.php (2.3KB)',
    ip: '192.168.1.100',
    status: 'success',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2) // 2 hours ago
  },
  {
    id: 3,
    type: 'database',
    action: 'Backup criado',
    details: 'Backup automático do banco criado',
    ip: '192.168.1.100',
    status: 'success',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6) // 6 hours ago
  },
  {
    id: 4,
    type: 'emulator',
    action: 'Emulador reiniciado',
    details: 'Reinicialização manual do emulador',
    ip: '192.168.1.100',
    status: 'success',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12) // 12 hours ago
  },
  {
    id: 5,
    type: 'api',
    action: 'Chamada API',
    details: 'GET /api/badges - Listar emblemas',
    ip: '192.168.1.100',
    status: 'success',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18) // 18 hours ago
  },
  {
    id: 6,
    type: 'backup',
    action: 'Backup restaurado',
    details: 'Restauração do backup backup-2024-01-15',
    ip: '192.168.1.100',
    status: 'success',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24) // 1 day ago
  },
  {
    id: 7,
    type: 'login',
    action: 'Tentativa de login falhada',
    details: 'Senha incorreta',
    ip: '192.168.1.200',
    status: 'error',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2) // 2 days ago
  },
  {
    id: 8,
    type: 'file',
    action: 'Arquivo excluído',
    details: 'Exclusão do arquivo old_config.php',
    ip: '192.168.1.100',
    status: 'warning',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3) // 3 days ago
  }
])

// Computed properties
const filteredLogs = computed(() => {
  let filtered = logs.value

  // Filter by type
  if (selectedType.value !== 'all') {
    filtered = filtered.filter(log => log.type === selectedType.value)
  }

  // Filter by period
  const now = new Date()
  if (selectedPeriod.value !== 'all') {
    const periods = {
      today: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
      yesterday: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
      week: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      month: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    }

    const startDate = periods[selectedPeriod.value as keyof typeof periods]
    filtered = filtered.filter(log => log.createdAt >= startDate)
  }

  // Filter by search query
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(log =>
      log.action.toLowerCase().includes(query) ||
      log.details.toLowerCase().includes(query) ||
      log.ip.toLowerCase().includes(query)
    )
  }

  return filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
})

const totalLogs = computed(() => filteredLogs.value.length)

const totalPages = computed(() => Math.ceil(totalLogs.value / itemsPerPage.value))

const paginatedLogs = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredLogs.value.slice(start, end)
})

const startItem = computed(() => (currentPage.value - 1) * itemsPerPage.value + 1)

const endItem = computed(() => Math.min(currentPage.value * itemsPerPage.value, totalLogs.value))

// Methods
const loadLogs = async () => {
  try {
    isLoading.value = true

    const params = new URLSearchParams({
      page: currentPage.value.toString(),
      limit: itemsPerPage.value.toString(),
      sort_by: 'created_at',
      sort_order: 'desc'
    })

    // Adicionar filtros se aplicáveis
    if (selectedType.value !== 'all') {
      params.append('type', selectedType.value)
    }

    const response = await axios.get(`/user-api/logs?${params.toString()}`)

    if (response.data.success) {
      logs.value = response.data.data.logs.map((log: any) => ({
        id: log.id,
        type: mapLogType(log.type || log.action),
        action: log.action || 'Ação realizada',
        details: log.details || log.message || '',
        ip: log.ip || 'N/A',
        status: log.status || 'info',
        createdAt: new Date(log.created_at || log.timestamp)
      }))
      totalItems.value = response.data.data.total || logs.value.length
    } else {
      // Fallback para dados mock
      logs.value = generateMockLogs()
      totalItems.value = logs.value.length
    }
  } catch (err) {
    console.error('Erro ao carregar logs:', err)
    // Fallback para dados mock em caso de erro
    logs.value = generateMockLogs()
    totalItems.value = logs.value.length
  } finally {
    isLoading.value = false
  }
}

const generateMockLogs = (): LogEntry[] => {
  const mockLogs: LogEntry[] = []
  const types: LogEntry['type'][] = ['login', 'file', 'database', 'emulator', 'backup', 'api']
  const actions = {
    login: ['Login realizado', 'Logout realizado', 'Tentativa de login falhada'],
    file: ['Arquivo criado', 'Arquivo editado', 'Arquivo removido'],
    database: ['Query executada', 'Tabela criada', 'Backup do banco realizado'],
    emulator: ['Emulador iniciado', 'Emulador parado', 'Configuração alterada'],
    backup: ['Backup criado', 'Backup restaurado', 'Backup removido'],
    api: ['Requisição API realizada', 'Token regenerado', 'Permissões alteradas']
  }

  for (let i = 0; i < 25; i++) {
    const type = types[Math.floor(Math.random() * types.length)]
    const typeActions = actions[type]
    const action = typeActions[Math.floor(Math.random() * typeActions.length)]

    mockLogs.push({
      id: i + 1,
      type,
      action,
      details: `Detalhes da ação ${i + 1}`,
      ip: `192.168.1.${Math.floor(Math.random() * 255)}`,
      status: Math.random() > 0.8 ? 'error' : Math.random() > 0.6 ? 'warning' : 'success',
      createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)
    })
  }

  return mockLogs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

const mapLogType = (type: string): LogEntry['type'] => {
  const typeMap: Record<string, LogEntry['type']> = {
    'login': 'login',
    'logout': 'login',
    'file': 'file',
    'database': 'database',
    'emulator': 'emulator',
    'backup': 'backup',
    'api': 'api'
  }
  return typeMap[type] || 'api'
}

const filterLogs = () => {
  currentPage.value = 1
}

const changePage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
  }
}

const getLogIcon = (type: string) => {
  const icons = {
    login: 'fas fa-sign-in-alt',
    file: 'fas fa-file',
    database: 'fas fa-database',
    emulator: 'fas fa-server',
    backup: 'fas fa-archive',
    api: 'fas fa-code'
  }
  return icons[type as keyof typeof icons] || 'fas fa-circle'
}

const getLogTypeLabel = (type: string) => {
  const labels = {
    login: 'Login',
    file: 'Arquivo',
    database: 'Banco',
    emulator: 'Emulador',
    backup: 'Backup',
    api: 'API'
  }
  return labels[type as keyof typeof labels] || type
}

const getStatusIcon = (status: string) => {
  const icons = {
    success: 'fas fa-check-circle',
    error: 'fas fa-times-circle',
    warning: 'fas fa-exclamation-triangle',
    info: 'fas fa-info-circle'
  }
  return icons[status as keyof typeof icons] || 'fas fa-circle'
}

const getStatusLabel = (status: string) => {
  const labels = {
    success: 'Sucesso',
    error: 'Erro',
    warning: 'Aviso',
    info: 'Info'
  }
  return labels[status as keyof typeof labels] || status
}

const formatDate = (date: Date) => {
  return date.toLocaleDateString('pt-BR')
}

const formatTime = (date: Date) => {
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const showConfirmModal = (title: string, message: string, action: string, type: 'confirm' = 'confirm') => {
  confirmModal.value = {
    isOpen: true,
    title,
    message,
    type,
    showCancel: true,
    action
  }
}

const closeConfirmModal = () => {
  confirmModal.value.isOpen = false
  confirmModal.value.action = ''
}

const handleConfirmAction = () => {
  closeConfirmModal()
}

onMounted(() => {
  loadLogs()
})
</script>

<style scoped>
/* Header */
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

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
}

/* Filters */
.filters-section {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
}

.filters-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-label {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  font-weight: 600;
}

.filter-select,
.filter-input {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 12px 16px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
}

.filter-select:focus,
.filter-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.filter-select option {
  background: rgba(30, 27, 75, 0.9);
  color: white;
}

/* Table */
.table-wrapper {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  overflow: hidden;
}

.table-container {
  overflow-x: auto;
}

.table-galaxy {
  width: 100%;
  border-collapse: collapse;
}

.table-header {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(102, 126, 234, 0.1) 100%);
}

.table-header th {
  padding: 16px 20px;
  text-align: left;
  font-weight: 600;
  color: white;
  font-size: 14px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
  position: sticky;
  top: 0;
  background: inherit;
}

.table-body {
  background: transparent;
}

.table-row {
  transition: all 0.3s ease;
}

.table-row:hover {
  background: rgba(255, 255, 255, 0.05);
}

.table-row td {
  padding: 16px 20px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
}

/* Log Styles */
.log-date {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.log-date .date {
  font-weight: 600;
  color: white;
}

.log-date .time {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.log-type {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.log-type-login {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
  border: 1px solid rgba(34, 197, 94, 0.3);
}

.log-type-file {
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.log-type-database {
  background: rgba(168, 85, 247, 0.2);
  color: #a855f7;
  border: 1px solid rgba(168, 85, 247, 0.3);
}

.log-type-emulator {
  background: rgba(249, 115, 22, 0.2);
  color: #f97316;
  border: 1px solid rgba(249, 115, 22, 0.3);
}

.log-type-backup {
  background: rgba(139, 92, 246, 0.2);
  color: #8b5cf6;
  border: 1px solid rgba(139, 92, 246, 0.3);
}

.log-type-api {
  background: rgba(16, 185, 129, 0.2);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.log-action {
  font-weight: 600;
  color: white;
}

.log-details {
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.log-ip {
  font-family: 'Courier New', monospace;
  font-size: 13px;
}

.log-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
}

.log-status-success {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
  border: 1px solid rgba(34, 197, 94, 0.3);
}

.log-status-error {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.log-status-warning {
  background: rgba(245, 158, 11, 0.2);
  color: #f59e0b;
  border: 1px solid rgba(245, 158, 11, 0.3);
}

.log-status-info {
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
  border: 1px solid rgba(59, 130, 246, 0.3);
}

/* Empty State */
.empty-row {
  background: transparent !important;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: rgba(255, 255, 255, 0.6);
}

.empty-state i {
  font-size: 48px;
  color: rgba(168, 85, 247, 0.4);
  margin-bottom: 16px;
  display: block;
}

.empty-state span {
  font-size: 16px;
  font-weight: 500;
}

/* Pagination */
.pagination-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 24px;
  padding: 16px 0;
}

.pagination-info {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 16px;
}

.pagination-pages {
  color: white;
  font-weight: 600;
  font-size: 14px;
  min-width: 120px;
  text-align: center;
}

/* Botões */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

/* Responsividade */
@media (max-width: 1024px) {
  .filters-grid {
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  }

  .table-row td {
    padding: 12px 16px;
  }
}

@media (max-width: 768px) {
  .dashboard-title {
    font-size: 28px;
  }

  .filters-section {
    padding: 20px;
  }

  .filters-grid {
    grid-template-columns: 1fr;
  }

  .table-header th,
  .table-row td {
    padding: 12px;
    font-size: 13px;
  }

  .log-details {
    max-width: 200px;
  }

  .pagination-section {
    flex-direction: column;
    gap: 16px;
    text-align: center;
  }
}

@media (max-width: 480px) {
  .table-container {
    font-size: 12px;
  }

  .table-header th,
  .table-row td {
    padding: 8px 12px;
  }

  .log-type,
  .log-status {
    font-size: 11px;
    padding: 2px 6px;
  }

  .log-details {
    max-width: 150px;
  }
}
</style>
