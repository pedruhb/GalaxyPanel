<template>
  <!-- Dashboard Galáctico -->
  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <div class="flex justify-between items-start">
        <div>
          <h1 class="dashboard-title">
            <i class="fas fa-rocket mr-2"></i>
            Painel de Controle Galáctico
            <i v-if="isLoadingStats" class="fas fa-sync-alt fa-spin ml-2 text-blue-400" title="Atualizando dados..."></i>
          </h1>
          <p class="dashboard-subtitle">Bem-vindo ao centro de comando do GalaxyPanel</p>
        </div>
        <div class="text-right">
          <p class="text-xs text-gray-400">
            <i class="fas fa-clock mr-1"></i>
            Última atualização: {{ formatRelativeTime(lastUpdate) }}
          </p>
        </div>
      </div>
    </div>

    <!-- Row -->
    <div class="dashboard-grid">
      <div class="dashboard-main">
        <!-- Cards Row -->
        <div class="cards-grid">
          <!-- Card Servidores Ativos -->
          <div class="card-col">
            <div class="galaxy-card card-servers">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="metric-header">
                  <div class="metric-icon">
                    <div class="icon-circle icon-servers">
                      <i class="fas fa-server"></i>
                    </div>
                  </div>
                  <div class="metric-info">
                    <h3 class="metric-value">{{ stats.ativos }}</h3>
                    <p class="metric-label">Servidores Ativos</p>
                    <span class="metric-desc">Em operação</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Revendas Ativas -->
          <div class="card-col">
            <div class="galaxy-card card-clients">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="metric-header">
                  <div class="metric-icon">
                    <div class="icon-circle icon-clients">
                      <i class="fas fa-users"></i>
                    </div>
                  </div>
                  <div class="metric-info">
                    <h3 class="metric-value">{{ stats.revendas }}</h3>
                    <p class="metric-label">Revendas Ativas</p>
                    <span class="metric-desc">Sub-revendedores</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Uso de Recursos -->
          <div class="card-col">
            <div class="galaxy-card card-resources">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="resource-header">
                  <div class="metric-icon">
                    <div class="icon-circle icon-resources">
                      <i class="fas fa-tachometer-alt"></i>
                    </div>
                  </div>
                  <div class="resource-title">
                    <h4 class="resource-title-text">Uso de Recursos</h4>
                    <span class="uptime-badge">{{ stats.uptime }}</span>
                  </div>
                </div>

                <div class="resource-metrics">
                  <div class="resource-item" :data-tooltip="'CPU: ' + (stats.cpu_info ? stats.cpu_info.modelo + ' (' + stats.cpu_info.nucleos + ' núcleos @ ' + stats.cpu_info.velocidade + 'GHz)' : 'Informações não disponíveis')">
                    <div class="resource-label">
                      <i class="fas fa-microchip"></i>
                      <span>CPU</span>
                    </div>
                    <div class="resource-value">
                      <span class="value">{{ stats.uso_cpu }}%</span>
                      <div class="resource-bar">
                        <div class="resource-fill cpu-fill" :style="{ width: stats.uso_cpu + '%' }"></div>
                      </div>
                    </div>
                  </div>

                  <div class="resource-item" :data-tooltip="'RAM: ' + (stats.memoria_info ? stats.memoria_info.usada_gb + 'GB de ' + stats.memoria_info.total_gb + 'GB' : 'Informações não disponíveis')">
                    <div class="resource-label">
                      <i class="fas fa-memory"></i>
                      <span>RAM</span>
                    </div>
                    <div class="resource-value">
                      <span class="value">{{ stats.uso_ram }}%</span>
                      <div class="resource-bar">
                        <div class="resource-fill ram-fill" :style="{ width: stats.uso_ram + '%' }"></div>
                      </div>
                    </div>
                  </div>

                  <div class="resource-item" v-if="stats.disco_info" :data-tooltip="'Disco: ' + stats.disco_info.usado_gb + 'GB de ' + stats.disco_info.total_gb + 'GB'">
                    <div class="resource-label">
                      <i class="fas fa-hdd"></i>
                      <span>Disco</span>
                    </div>
                    <div class="resource-value">
                      <span class="value">{{ stats.disco_info.uso_percentual }}%</span>
                      <div class="resource-bar">
                        <div class="resource-fill disk-fill" :style="{ width: stats.disco_info.uso_percentual + '%' }"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Últimos hotéis criados -->
        <div class="table-col">
          <div class="galaxy-card card-table">
            <div class="card-glow"></div>
            <div class="card-body">
              <div class="card-header-galaxy">
                <div class="action-header">
                  <div class="action-icon">
                    <i class="fas fa-hotel"></i>
                  </div>
                  <div class="action-info">
                    <h3 class="action-title">Últimos Hotéis Criados</h3>
                    <p class="action-description">Veja os últimos hotéis criados no sistema</p>
                  </div>
                </div>
              </div>
              <div class="table-wrapper">
                <div class="table-container">
                  <table class="table-galaxy">
                    <thead>
                      <tr>
                        <th>Usuário</th>
                        <th>Hotel</th>
                        <th>URL</th>
                        <th>Email Cliente</th>
                        <th>Criação</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="recentHotels.length === 0">
                        <td colspan="5" class="text-center empty-state">
                          <i class="fas fa-inbox"></i>
                          <p>Nenhum hotel encontrado</p>
                        </td>
                      </tr>
                      <tr v-for="hotel in recentHotels" :key="hotel.id" v-else>
                        <td class="text-white">{{ hotel.usuario }}</td>
                        <td class="text-white">{{ hotel.hotel_nome }}</td>
                        <td class="text-white">{{ hotel.hotel_url }}</td>
                        <td class="text-white">{{ hotel.cliente_email }}</td>
                        <td class="text-white">{{ formatDate(hotel.data_criacao) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Últimos Logs -->
      <div class="logs-col">
        <div class="galaxy-card card-logs">
          <div class="card-glow"></div>
          <div class="card-body">
            <div class="card-header-galaxy">
              <div class="action-header">
                <div class="action-icon">
                  <i class="fas fa-list-alt"></i>
                </div>
                <div class="action-info">
                  <h3 class="action-title">Últimos Logs</h3>
                  <p class="action-description">Últimas interações do painel</p>
                </div>
              </div>
            </div>
            <div class="logs-container">
              <div v-for="log in recentLogs" :key="log.id" class="log-item">
                <div class="log-content">
                  <div class="log-user">
                    <i class="fas fa-user-circle mr-2"></i>
                    {{ log.usuario }}
                  </div>
                  <div class="log-message">{{ truncateText(log.log, 40) }}</div>
                  <div class="log-date">
                    <i class="far fa-clock mr-1"></i>
                    {{ formatDate(log.data) }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import { useTime } from '@/composables/useTime'

const router = useRouter()

const { formatRelativeTime } = useTime()

// Contador de tempo real
let timeUpdateInterval: number | null = null

interface Hotel {
  id: number
  usuario: string
  hotel_nome: string
  hotel_url: string
  cliente_email: string
  data_criacao: number
}

interface Log {
  id: number
  usuario: string
  log: string
  data: number
}

const stats = ref({
  ativos: 0,
  revendas: 0,
  emblemas: 0,
  inativos: 0,
  uso_cpu: 0,
  uso_ram: 0,
  uso_disco: 0,
  uptime: 'N/A',
  cpu_info: null,
  memoria_info: null,
  disco_info: null
})

const recentHotels = ref<Hotel[]>([])
const recentLogs = ref<Log[]>([])

const formatDate = (timestamp: number) => {
  return new Date(timestamp * 1000).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).replace(',', ' às')
}

const truncateText = (text: string, maxLength: number) => {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

const loadStats = async () => {
  try {
    console.log('📊 DASHBOARD: Fazendo request para /admin/stats')
    // Carregar estatísticas principais
    const statsResponse = await axios.get('/admin/stats')
    console.log('📥 DASHBOARD: Resposta recebida:', statsResponse)

    if (statsResponse.data.success) {
      const data = statsResponse.data.data
      console.log('📈 DASHBOARD: Dados recebidos:', data)

      // Atualizar stats de forma reativa
      Object.assign(stats.value, {
        ativos: data.servidores_ativos || 0,
        revendas: data.revendas_ativas || 0,
        emblemas: data.emblemas_hospedados || 0,
        inativos: data.servidores_suspensos || 0,
        uso_cpu: data.uso_cpu || 0,
        uso_ram: data.uso_ram || 0,
        uso_disco: data.disco_info?.uso_percentual || 0,
        uptime: data.uptime || 'N/A',
        cpu_info: data.cpu_info,
        memoria_info: data.memoria_info,
        disco_info: data.disco_info
      })

      console.log('✨ DASHBOARD: Stats atualizados:', stats.value)
    } else {
      console.log('⚠️ DASHBOARD: Resposta sem sucesso, usando fallback')
      // Fallback para dados mock em caso de erro
      Object.assign(stats.value, {
        ativos: 0,
        revendas: 0,
        emblemas: 0,
        inativos: 0,
        uso_cpu: 0,
        uso_ram: 0,
        uso_disco: 0,
        uptime: 'N/A'
      })
    }

    // Carregar hotéis recentes
    try {
      const hotelsResponse = await axios.get('/admin/recent-hotels')
      if (hotelsResponse.data.success) {
        recentHotels.value = hotelsResponse.data.data
      } else {
        recentHotels.value = []
      }
    } catch (hotelsError) {
      console.error('Erro ao carregar hotéis recentes:', hotelsError)
      recentHotels.value = []
    }

    // Carregar logs recentes
    try {
      const logsResponse = await axios.get('/admin/recent-logs')
      if (logsResponse.data.success) {
        recentLogs.value = logsResponse.data.data
      } else {
        recentLogs.value = []
      }
    } catch (logsError) {
      console.error('Erro ao carregar logs recentes:', logsError)
      recentLogs.value = []
    }
  } catch (error: any) {
    console.error('Erro ao carregar estatísticas:', error)
    
    // Verificar se é erro 403 com token inválido ou expirado
    if (error.response?.status === 403) {
      const responseData = error.response?.data
      if (responseData?.success === false && 
          (responseData?.message?.includes('Token inválido') || 
           responseData?.message?.includes('Token expirado') ||
           responseData?.message?.includes('token inválido') ||
           responseData?.message?.includes('token expirado'))) {
        console.log('🔒 DASHBOARD: Token inválido ou expirado, redirecionando para login')
        // Limpar dados de autenticação se existirem
        localStorage.removeItem('admin_token')
        localStorage.removeItem('admin_user')
        // Redirecionar para login
        router.push('/admin/login')
        return
      }
    }
    
    // Fallback para dados mock em caso de erro
    Object.assign(stats.value, {
      ativos: 0,
      revendas: 0,
      emblemas: 0,
      inativos: 0,
      uso_cpu: 0,
      uso_ram: 0,
      uso_disco: 0,
      uptime: 'N/A'
    })

    recentHotels.value = []
    recentLogs.value = []
  }
}

// Estado de carregamento
const isLoadingStats = ref(false)
const lastUpdate = ref(new Date())

// Auto-refresh interval (atualizar a cada 30 segundos)
let refreshInterval: number | null = null

const loadStatsWithLoading = async () => {
  console.log('🔄 DASHBOARD: Iniciando loadStatsWithLoading')
  isLoadingStats.value = true
  try {
    await loadStats()
    lastUpdate.value = new Date()
    console.log('✅ DASHBOARD: loadStatsWithLoading concluído com sucesso')
  } catch (error) {
    console.error('❌ DASHBOARD: Erro em loadStatsWithLoading:', error)
  } finally {
    isLoadingStats.value = false
    console.log('🏁 DASHBOARD: loadStatsWithLoading finalizado')
  }
}

onMounted(() => {
  console.log('🚀 DASHBOARD: Componente montado, iniciando carregamento')
  loadStatsWithLoading()

  // Configurar atualização automática a cada 30 segundos
  refreshInterval = setInterval(() => {
    console.log('⏰ DASHBOARD: Interval de 30s ativado')
    loadStatsWithLoading()
  }, 30000) // 30 segundos

  // Configurar atualização do tempo a cada segundo
  timeUpdateInterval = setInterval(() => {
    // Força re-renderização do tempo relativo
    lastUpdate.value = new Date(lastUpdate.value.getTime())
  }, 1000) // 1 segundo
})

onUnmounted(() => {
  // Limpar os intervals quando o componente for desmontado
  if (refreshInterval) {
    clearInterval(refreshInterval)
    refreshInterval = null
  }
  if (timeUpdateInterval) {
    clearInterval(timeUpdateInterval)
    timeUpdateInterval = null
  }
})
</script>

<style scoped>
/* Dashboard Galáctico - Tema Roxo */
.dashboard-galaxy {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: none;
  overflow-x: visible;
}

/* Grid Layout */
.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr 380px;
  gap: 24px;
  width: 100%;
  align-items: start;
}

.dashboard-main {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0; /* Previne overflow */
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  width: 100%;
}

.card-col {
  width: 100%;
  min-width: 0; /* Previne overflow */
}

.table-col {
  width: 100%;
  min-width: 0; /* Previne overflow */
}

.logs-col {
  width: 100%;
  position: sticky;
  top: 100px; /* Fixa quando scroll */
}

.table-responsive {
  width: 100%;
  overflow-x: auto;
}

/* Responsividade */
@media (max-width: 1400px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
  
  .logs-col {
    position: relative;
    top: 0;
    margin-top: 24px;
  }
}

@media (max-width: 992px) {
  .cards-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .cards-grid {
    grid-template-columns: 1fr;
  }
  
  .dashboard-title {
    font-size: 24px;
  }
  
  .dashboard-subtitle {
    font-size: 14px;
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

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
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

.card-active .card-glow {
  background: radial-gradient(circle, rgba(34, 197, 94, 0.2) 0%, transparent 70%);
}

.card-resellers .card-glow {
  background: radial-gradient(circle, rgba(59, 130, 246, 0.2) 0%, transparent 70%);
}

.card-emblems .card-glow {
  background: radial-gradient(circle, rgba(168, 85, 247, 0.2) 0%, transparent 70%);
}

.card-item {
  position: relative;
  z-index: 1;
}

.card-item-icon {
  margin-bottom: 16px;
}

.icon-wrapper {
  width: 60px;
  height: 60px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: white;
  position: relative;
  overflow: hidden;
}

.icon-wrapper::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0%, transparent 100%);
  border-radius: 16px;
}

.icon-active {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  box-shadow: 0 4px 20px rgba(34, 197, 94, 0.4);
}

.icon-resellers {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  box-shadow: 0 4px 20px rgba(59, 130, 246, 0.4);
}

.icon-emblems {
  background: linear-gradient(135deg, #a855f7 0%, #9333ea 100%);
  box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
}

.icon-wrapper i {
  position: relative;
  z-index: 1;
}

.card-item-title {
  margin-bottom: 12px;
}

.main-content-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.card-item-stat {
  margin-top: 8px;
}

.stat-number {
  color: white;
  font-size: 36px;
  font-weight: 700;
  margin: 0;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5);
}

.stat-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  display: block;
  margin-top: 4px;
}

/* Resource Card */
.resource-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
}

.resource-title {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.resource-title-text {
  font-size: 16px;
  font-weight: 700;
  color: white;
  margin: 0;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5);
}

.uptime-badge {
  display: inline-block;
  padding: 2px 8px;
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
  border-radius: 10px;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  width: fit-content;
  white-space: nowrap;
}

.resource-metrics {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.resource-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.resource-item:last-child {
  border-bottom: none;
}

.resource-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
}

.resource-label i {
  width: 14px;
  text-align: center;
  color: rgba(168, 85, 247, 0.8);
}

.resource-value {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  min-width: 80px;
}

.resource-value .value {
  font-size: 14px;
  font-weight: 700;
  color: white;
}

.resource-bar {
  width: 60px;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
}

.resource-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.5s ease;
}

.cpu-fill {
  background: linear-gradient(90deg, #3b82f6 0%, #1d4ed8 100%);
  box-shadow: 0 0 6px rgba(59, 130, 246, 0.5);
}

.ram-fill {
  background: linear-gradient(90deg, #f59e0b 0%, #d97706 100%);
  box-shadow: 0 0 6px rgba(245, 158, 11, 0.5);
}

.disk-fill {
  background: linear-gradient(90deg, #10b981 0%, #059669 100%);
  box-shadow: 0 0 6px rgba(16, 185, 129, 0.5);
}

/* Card de Tabela */
.card-table {
  min-height: auto;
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
}

.card-subtitle-galaxy {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  margin: 0;
}

.table-galaxy {
  width: 100%;
  border-collapse: collapse;
  color: white;
}

.table-galaxy thead {
  background: rgba(168, 85, 247, 0.1);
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

.table-galaxy tbody tr {
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  transition: all 0.2s ease;
}

.table-galaxy tbody tr:hover {
  background: rgba(168, 85, 247, 0.1);
}

.table-galaxy td {
  padding: 16px;
}

.table-text {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
}

.table-text-url {
  color: #a855f7;
  font-size: 14px;
  font-weight: 500;
}

.table-text-date {
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
}

/* Card de Logs */
.card-logs {
  min-height: 500px;
}

.logs-container {
  max-height: 450px;
  overflow-y: auto;
  padding-right: 8px;
}

.logs-container::-webkit-scrollbar {
  width: 6px;
}

.logs-container::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 10px;
}

.logs-container::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 10px;
}

.log-item {
  padding: 16px;
  margin-bottom: 12px;
  background: rgba(168, 85, 247, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.1);
  border-radius: 12px;
  transition: all 0.2s ease;
}

.log-item:hover {
  background: rgba(168, 85, 247, 0.15);
  border-color: rgba(168, 85, 247, 0.3);
  transform: translateX(5px);
}

.log-content {
  position: relative;
}

.log-user {
  color: #a855f7;
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 6px;
  display: flex;
  align-items: center;
}

.log-message {
  color: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  margin-bottom: 8px;
  line-height: 1.5;
}

.log-date {
  color: rgba(255, 255, 255, 0.5);
  font-size: 11px;
  display: flex;
  align-items: center;
}

.mr-1 {
  margin-right: 4px;
}

/* Cards Modernos */
.galaxy-card {
  position: relative;
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.8) 0%, rgba(49, 46, 129, 0.8) 100%);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  transition: all 0.3s ease;
  overflow: hidden;
  min-height: 180px;
}

.galaxy-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 40px rgba(168, 85, 247, 0.4);
}

.card-glow {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #a855f7, #667eea, #764ba2);
  border-radius: 20px 20px 0 0;
}

.card-body {
  position: relative;
  z-index: 1;
  height: 100%;
}

/* Metric Cards */
.metric-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.metric-icon .icon-circle {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  position: relative;
  overflow: hidden;
}

.icon-circle::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  padding: 2px;
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.4), rgba(102, 126, 234, 0.4));
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: xor;
}

.icon-servers {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
}

.icon-clients {
  background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
  color: white;
}

.icon-plan {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
}

.icon-admin {
  background: linear-gradient(135deg, #7c3aed 0%, #581c87 100%);
  color: white;
}

.icon-users {
  background: linear-gradient(135deg, #ec4899 0%, #be185d 100%);
  color: white;
}

.icon-resources {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
}

.metric-info {
  flex: 1;
}

.metric-value {
  font-size: 32px;
  font-weight: 700;
  color: white;
  margin: 0 0 4px 0;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5);
}

.metric-label {
  font-size: 14px;
  font-weight: 600;
  color: white;
  margin: 0 0 2px 0;
}

.metric-desc {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
}

.metric-trend {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 8px;
}

.metric-trend i {
  color: #22c55e;
}

.metric-trend.positive i {
  color: #22c55e;
}

.metric-trend.warning i {
  color: #f59e0b;
}

.metric-trend.normal i {
  color: #22c55e;
}

/* Plan Card */
.plan-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.plan-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.plan-name {
  font-size: 18px;
  font-weight: 700;
  color: white;
  margin: 0 0 4px 0;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5);
}

.plan-badge {
  display: inline-block;
  padding: 4px 8px;
  background: rgba(245, 158, 11, 0.2);
  color: #fcd34d;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  width: fit-content;
  white-space: nowrap;
}

.plan-features {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

.feature-item i {
  color: rgba(168, 85, 247, 0.8);
  width: 16px;
  text-align: center;
}

/* Cards Antigos - Manter compatibilidade */
.icon-wrapper {
  width: 60px;
  height: 60px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: white;
  position: relative;
  overflow: hidden;
}

.icon-wrapper::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0%, transparent 100%);
  border-radius: 16px;
}

.icon-active {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  box-shadow: 0 4px 20px rgba(34, 197, 94, 0.4);
}

.icon-resellers {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  box-shadow: 0 4px 20px rgba(59, 130, 246, 0.4);
}

.icon-emblems {
  background: linear-gradient(135deg, #a855f7 0%, #9333ea 100%);
  box-shadow: 0 4px 12px rgba(168, 85, 247, 0.4);
}

.icon-wrapper i {
  position: relative;
  z-index: 1;
}

.card-item-title {
  margin-bottom: 12px;
}

.main-content-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.card-item-stat {
  margin-top: 8px;
}

.stat-number {
  color: white;
  font-size: 36px;
  font-weight: 700;
  margin: 0;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5);
}

.stat-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  display: block;
  margin-top: 4px;
}

/* Responsividade */
@media (max-width: 768px) {
  .dashboard-title {
    font-size: 24px;
  }

  .stat-number {
    font-size: 28px;
  }

  .table-galaxy {
    font-size: 12px;
  }

  .table-galaxy th,
  .table-galaxy td {
    padding: 12px 8px;
  }
}

/* Tooltips */
.resource-item {
  position: relative;
  cursor: help;
}

.resource-item:hover::after {
  content: attr(data-tooltip);
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.9);
  color: white;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  white-space: nowrap;
  z-index: 1000;
  opacity: 1;
  pointer-events: none;
  border: 1px solid rgba(168, 85, 247, 0.3);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(10px);
}

.resource-item:hover::before {
  content: '';
  position: absolute;
  bottom: calc(100% - 5px);
  left: 50%;
  transform: translateX(-50%);
  border: 5px solid transparent;
  border-top-color: rgba(0, 0, 0, 0.9);
  z-index: 1000;
  pointer-events: none;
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
</style>

