<template>
  <div class="dashboard-galaxy">
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-comments mr-2"></i>
        Logs de Conversas
      </h1>
      <p class="dashboard-subtitle">Visualize os logs de conversas dos quartos do hotel</p>
    </div>

    <!-- Card de Logs -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-comments"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Conversas em Quartos</h3>
            <p class="action-description">Visualize os logs de conversas dos quartos do hotel</p>
          </div>
        </div>
        <div class="action-content">

        <!-- Filtros -->
          <div class="filters-section">
            <div class="search-input-wrapper">
              <input
                v-model="searchQuery"
                type="text"
                class="search-input"
                placeholder="Buscar por usuário, quarto ou mensagem..."
                @input="filterLogs"
              >
              <i class="fas fa-search search-icon"></i>
            </div>
          </div>

          <!-- Tabela de Logs -->
          <div class="table-wrapper">
            <div class="table-container" ref="tableContainer" @scroll="handleScroll">
              <table class="table-galaxy">
                <thead class="table-header-sticky">
                  <tr>
                    <th>Usuário</th>
                    <th>Quarto</th>
                    <th>Mensagem</th>
                    <th>Data</th>
                  </tr>
                </thead>
              <tbody>
                <tr v-if="displayedLogs.length === 0 && !isLoading" class="empty-row">
                  <td colspan="4" class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>{{ searchQuery ? 'Nenhum log encontrado' : 'Nenhum log disponível' }}</p>
                  </td>
                </tr>
                <tr v-for="log in displayedLogs" :key="log.id" class="log-row">
                  <td>
                    <span class="log-user">
                      <i class="fas fa-user"></i>
                      {{ log.username }}
                    </span>
                  </td>
                  <td>
                    <span class="log-room">
                      <a :href="getRoomUrl(log.room_id)" target="_blank" class="room-link">
                        <i class="fas fa-door-open"></i>
                        {{ log.room_name }}
                      </a>
                    </span>
                  </td>
                  <td class="log-message">{{ log.message }}</td>
                  <td>
                    <span class="log-date">
                      <i class="fas fa-clock"></i>
                      {{ formatDate(log.timestamp) }}
                    </span>
                  </td>
                </tr>
                <tr v-if="isLoading" class="loading-row">
                  <td colspan="4" class="loading-state" style="text-align: center;">
                    <div style="display: inline-flex; align-items: center; justify-content: center; gap: 12px;">
                      <i class="fas fa-spinner fa-spin"></i>
                      <span>Carregando mais logs...</span>
                    </div>
                  </td>
                </tr>
                <tr v-if="hasMore && !isLoading && displayedLogs.length > 0" class="load-more-row">
                  <td colspan="4" class="load-more-state">
                    <p>Role para baixo para carregar mais</p>
                  </td>
                </tr>
              </tbody>
              </table>
            </div>
            <!-- Contador de Total -->
            <div class="table-footer">
              <div class="total-counter">
                <i class="fas fa-list"></i>
                <span>{{ displayedLogs.length }} de {{ totalRecords }} {{ totalRecords === 1 ? 'registro' : 'registros' }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, onUnmounted } from 'vue'

interface ChatLog {
  id: number
  username: string
  room_id: number
  room_name: string
  message: string
  timestamp: number
}

const displayedLogs = ref<ChatLog[]>([])
const allLogs = ref<ChatLog[]>([])
const searchQuery = ref('')
const isLoading = ref(false)
const hasMore = ref(true)
const currentOffset = ref(0)
const itemsPerPage = 100
const totalRecords = ref(0)
const tableContainer = ref<HTMLDivElement | null>(null)
let loadTimeout: NodeJS.Timeout | null = null

const filteredLogs = computed(() => {
  if (!searchQuery.value.trim()) {
    return allLogs.value
  }
  
  const query = searchQuery.value.toLowerCase().trim()
  return allLogs.value.filter(log =>
    log.username.toLowerCase().includes(query) ||
    log.room_name.toLowerCase().includes(query) ||
    log.message.toLowerCase().includes(query)
  )
})

const loadLogs = async (offset = 0, append = false) => {
  if (isLoading.value) return

  isLoading.value = true

  try {
    // Simulação - será substituído pela API real
    const response = await axios.get('/user-api/logs/chat', {
      params: {
        page: currentPage.value,
        limit: itemsPerPage.value
      }
    })

    if (response.data.success) {
      logs.value = response.data.data.logs || []
    } else {
      // Fallback para dados mock
      logs.value = []
    }

    const newLogs: ChatLog[] = Array.from({ length: itemsPerPage }, (_, i) => ({
      id: offset + i + 1,
      username: `Usuario${offset + i + 1}`,
      room_id: Math.floor(Math.random() * 100) + 1,
      room_name: `Quarto ${Math.floor(Math.random() * 100) + 1}`,
      message: `Mensagem de exemplo ${offset + i + 1}`,
      timestamp: Date.now() - ((offset + i) * 60000) // Timestamps decrescentes
    }))

    if (append) {
      allLogs.value.push(...newLogs)
    } else {
      allLogs.value = newLogs
      displayedLogs.value = []
      // Definir total de registros (simulado - na API real viria da resposta)
      totalRecords.value = 1000
    }

    // Atualizar logs exibidos baseado no filtro
    updateDisplayedLogs()

    // Simular se há mais dados (na API real, isso viria da resposta)
    hasMore.value = newLogs.length === itemsPerPage
    currentOffset.value = offset + newLogs.length
  } catch (error) {
    console.error('Erro ao carregar logs:', error)
    hasMore.value = false
  } finally {
    isLoading.value = false
  }
}

const updateDisplayedLogs = () => {
  displayedLogs.value = filteredLogs.value
}

const filterLogs = () => {
  updateDisplayedLogs()
  // Se houver busca, resetar offset para recarregar do início
  if (searchQuery.value.trim()) {
    currentOffset.value = 0
    hasMore.value = true
  }
}

const handleScroll = () => {
  if (!tableContainer.value || isLoading.value || !hasMore.value) return
  
  const container = tableContainer.value
  const scrollTop = container.scrollTop
  const scrollHeight = container.scrollHeight
  const clientHeight = container.clientHeight
  
  // Carregar mais quando estiver a 200px do final
  if (scrollHeight - scrollTop - clientHeight < 200) {
    if (loadTimeout) {
      clearTimeout(loadTimeout)
    }
    
    loadTimeout = setTimeout(() => {
      if (!searchQuery.value.trim()) {
        loadLogs(currentOffset.value, true)
      }
    }, 100)
  }
}

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp)
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = String(date.getFullYear()).slice(-2)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day}/${month}/${year} ${hours}:${minutes}`
}

const getRoomUrl = (roomId: number) => {
  // Simulação - será substituído pela URL real do hotel
  return `https://hotel.example.com/room/${roomId}`
}

onMounted(() => {
  loadLogs(0, false)
})

onUnmounted(() => {
  if (loadTimeout) {
    clearTimeout(loadTimeout)
  }
})
</script>

<style scoped>
/* Page Galaxy */
.page-galaxy {
  width: 100%;
  padding: 20px;
  box-sizing: border-box;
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

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
}

/* Card Wrapper */
.card-wrapper {
  padding: 20px;
  margin: 0 -20px;
  box-sizing: border-box;
}

/* Galaxy Card */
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
  box-sizing: border-box;
  width: 100%;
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
  border-radius: 20px;
  overflow: hidden;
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
}

.card-title-galaxy {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-subtitle-galaxy {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  margin: 0;
}

/* Filters */
.filters-section {
  margin-bottom: 24px;
}

.search-input-wrapper {
  position: relative;
  width: 100%;
}

.search-input {
  width: 100%;
  padding: 14px 16px 14px 45px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: #ffffff;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
  box-sizing: border-box;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.search-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.search-icon {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  pointer-events: none;
}

/* Table Wrapper */
.table-wrapper {
  position: relative;
  border-radius: 12px;
  border: 1px solid rgba(168, 85, 247, 0.2);
  background: rgba(168, 85, 247, 0.05);
  overflow: hidden;
}

/* Table Container */
.table-container {
  overflow-x: auto;
  overflow-y: auto;
  max-height: 600px;
}

.table-container::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.table-container::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 10px;
}

.table-container::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 10px;
}

.table-container::-webkit-scrollbar-thumb:hover {
  background: rgba(168, 85, 247, 0.7);
}

.table-galaxy {
  width: 100%;
  border-collapse: collapse;
}

.table-galaxy thead {
  background: rgba(168, 85, 247, 0.1);
}

.table-header-sticky {
  position: sticky;
  top: 0;
  z-index: 10;
  background: rgba(168, 85, 247, 0.15);
  backdrop-filter: blur(10px);
}

.table-galaxy th {
  padding: 16px;
  text-align: left;
  color: white;
  font-weight: 600;
  font-size: 14px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.table-galaxy tbody tr {
  transition: all 0.2s ease;
}

.table-galaxy td {
  padding: 16px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  vertical-align: middle;
}

.table-galaxy tbody tr:hover {
  background: rgba(168, 85, 247, 0.15);
}

.table-galaxy tbody tr:last-child td {
  border-bottom: none;
}

.log-row {
  background: transparent;
}

.log-user,
.log-room,
.log-date {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  width: 100%;
}

.log-user i,
.log-room i,
.log-date i {
  color: rgba(168, 85, 247, 0.7);
  font-size: 12px;
  flex-shrink: 0;
}

.room-link {
  color: #a855f7;
  text-decoration: none;
  transition: all 0.3s ease;
}

.room-link:hover {
  color: #c084fc;
  text-decoration: underline;
}

.log-message {
  max-width: 400px;
  word-wrap: break-word;
  word-break: break-word;
  line-height: 1.5;
  white-space: normal;
}

.empty-row {
  background: transparent !important;
}

.empty-state {
  text-align: center;
  padding: 60px 20px !important;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  display: block;
  color: rgba(168, 85, 247, 0.5);
}

.empty-state p {
  margin: 0;
  font-size: 14px;
}

/* Loading States */
.loading-row,
.load-more-row {
  background: transparent !important;
}

.loading-state,
.load-more-state {
  text-align: center;
  padding: 20px !important;
  color: rgba(255, 255, 255, 0.6);
}

.loading-state {
  text-align: center;
  padding: 20px !important;
  color: rgba(255, 255, 255, 0.6);
}

.loading-state i {
  font-size: 18px;
  color: rgba(168, 85, 247, 0.7);
}

.load-more-state p {
  margin: 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

/* Table Footer */
.table-footer {
  position: absolute;
  bottom: 0;
  right: 0;
  padding: 12px 16px;
  background: rgba(168, 85, 247, 0.2);
  backdrop-filter: blur(10px);
  border-top: 1px solid rgba(168, 85, 247, 0.3);
  border-left: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px 0 0 0;
}

.total-counter {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
}

.total-counter i {
  color: rgba(168, 85, 247, 0.8);
  font-size: 14px;
}

/* Responsividade */
@media (max-width: 768px) {
  .table-container {
    font-size: 12px;
  }
  
  .table-galaxy th,
  .table-galaxy td {
    padding: 12px 8px;
  }
  
  .log-message {
    max-width: 200px;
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

