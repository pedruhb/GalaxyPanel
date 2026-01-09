<template>
  <!-- Dashboard Galáctico -->
  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-home mr-2"></i>
        Dashboard
      </h1>
      <p class="dashboard-subtitle">Bem-vindo ao seu centro de controle galáctico</p>
    </div>

    <!-- Dashboard Content -->
    <div class="dashboard-grid">
      <!-- Main Content -->
      <div class="dashboard-main">
        <!-- Cards Row -->
        <div class="cards-grid">
          <!-- Card Pico de Usuários -->
          <div class="card-col">
            <div class="galaxy-card card-users">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="metric-header">
                  <div class="metric-icon">
                    <div class="icon-circle icon-users">
                      <i class="fas fa-users"></i>
                    </div>
                  </div>
                  <div class="metric-info">
                    <h3 class="metric-value">{{ stats.picoUsuarios }}</h3>
                    <p class="metric-label">Pico de Usuários</p>
                    <span class="metric-desc">Máximo simultâneo</span>
                  </div>
                </div>
                <div class="metric-trend positive">
                  <i class="fas fa-arrow-up"></i>
                  <span>+12% vs ontem</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Usuários Online -->
          <div class="card-col">
            <div class="galaxy-card card-online">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="metric-header">
                  <div class="metric-icon">
                    <div class="icon-circle icon-online">
                      <i class="fas fa-circle"></i>
                    </div>
                  </div>
                  <div class="metric-info">
                    <h3 class="metric-value">{{ stats.usuariosOnline }}</h3>
                    <p class="metric-label">Usuários Online</p>
                    <span class="metric-desc">Ativos agora</span>
                  </div>
                </div>
                <div class="metric-trend">
                  <i class="fas fa-clock"></i>
                  <span>Em tempo real</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Eventos Hoje -->
          <div class="card-col">
            <div class="galaxy-card card-events">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="metric-header">
                  <div class="metric-icon">
                    <div class="icon-circle icon-events">
                      <i class="fas fa-calendar-day"></i>
                    </div>
                  </div>
                  <div class="metric-info">
                    <h3 class="metric-value">{{ stats.eventosHoje }}</h3>
                    <p class="metric-label">Eventos Hoje</p>
                    <span class="metric-desc">Realizados hoje</span>
                  </div>
                </div>
                <div class="metric-trend positive">
                  <i class="fas fa-arrow-up"></i>
                  <span>+{{ stats.eventosVariacao }}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Gráfico de Onlines -->
        <div class="chart-col">
          <div class="action-card">
            <div class="action-header">
              <div class="action-icon">
                <i class="fas fa-chart-line"></i>
              </div>
              <div class="action-info">
                <h3 class="action-title">Gráfico de Onlines</h3>
                <p class="action-description">Visualize a evolução de usuários online ao longo do tempo</p>
              </div>
            </div>
            <div class="action-content">
              <div class="chart-container">
                <canvas ref="chartCanvas"></canvas>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="dashboard-sidebar">
        <!-- Card Uso de Recursos -->
        <div class="server-status-card">
          <div class="galaxy-card card-server-status">
            <div class="card-glow"></div>
            <div class="card-body">
              <div class="resource-header">
                <div class="metric-icon">
                  <div class="icon-circle icon-resources">
                    <i class="fas fa-tachometer-alt"></i>
                  </div>
                </div>
                <div class="resource-title">
                  <h4 class="resource-title-text">Status do Servidor</h4>
                </div>
              </div>

              <div class="resource-metrics">
                <div class="resource-item" data-tooltip="Status do emulador do servidor">
                  <div class="resource-label">
                    <i class="fas fa-server"></i>
                    <span>Emulador</span>
                  </div>
                  <div class="emulator-status">
                    <span class="emulator-badge" :class="stats.status">
                      <i :class="stats.status === 'online' ? 'fas fa-play-circle' : 'fas fa-stop-circle'"></i>
                      {{ stats.status === 'online' ? 'Ligado' : 'Desligado' }}
                    </span>
                  </div>
                </div>

                <div class="resource-item" data-tooltip="Clique para acessar seu hotel Habbo">
                  <div class="resource-label">
                    <i class="fas fa-globe"></i>
                    <span>Hotel</span>
                  </div>
                  <div class="hotel-url">
                    <a :href="'https://' + stats.hotelUrl" target="_blank" class="url-link">
                      {{ stats.hotelUrl }}
                    </a>
                  </div>
                </div>

                <div class="resource-item" :data-tooltip="diskTooltip">
                  <div class="resource-label">
                    <i class="fas fa-hdd"></i>
                    <span>Disco</span>
                  </div>
                  <div class="resource-value">
                    <span class="value">{{ stats.spacePercentage }}%</span>
                    <div class="resource-bar">
                      <div class="resource-fill disk-fill" :style="{ width: stats.spacePercentage + '%' }"></div>
                    </div>
                  </div>
                </div>

                <div class="resource-item" :data-tooltip="bandwidthTooltip">
                  <div class="resource-label">
                    <i class="fas fa-wifi"></i>
                    <span>Bandwidth</span>
                  </div>
                  <div class="resource-value">
                    <span class="value">{{ stats.bandwidthPercentage }}%</span>
                    <div class="resource-bar">
                      <div class="resource-fill bandwidth-fill" :style="{ width: stats.bandwidthPercentage + '%' }"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Card Mensagens -->
        <div class="messages-card">
          <div class="action-card">
            <div class="action-header">
              <div class="action-icon">
                <i class="fas fa-comments"></i>
              </div>
              <div class="action-info">
                <h3 class="action-title">Mensagens</h3>
                <p class="action-description">Avisos do administrador</p>
              </div>
            </div>
            <div class="action-content">
              <div class="messages-container">
                <div v-if="mensagens.length === 0" class="empty-messages">
                  <i class="fas fa-inbox"></i>
                  <p>Nenhuma mensagem disponível</p>
                </div>
                <div v-for="msg in mensagens" :key="msg.id" class="message-item">
                  <div class="message-header">
                    <div class="message-author">
                      <i class="fas fa-user-shield"></i>
                      <span>{{ msg.autor }}</span>
                    </div>
                    <span class="message-date">{{ formatDate(msg.data) }}</span>
                  </div>
                  <div class="message-content">
                    {{ msg.mensagem }}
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
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { Chart, registerables } from 'chart.js'
import { useToast } from '@/composables/useToast'
import axios from 'axios'

Chart.register(...registerables)

const { error: showErrorToast } = useToast()

interface Mensagem {
  id: number
  autor: string
  mensagem: string
  data: number
}

const chartCanvas = ref<HTMLCanvasElement | null>(null)
let chartInstance: Chart | null = null

const stats = ref({
  picoUsuarios: 0,
  picoUsuariosOntem: 0,
  picoUsuariosVariacao: 0,
  usuariosOnline: 0,
  quartosAtivos: 0,
  eventosHoje: 0,
  eventosOntem: 0,
  eventosVariacao: 0,
  usedSpace: 2.1 * 1024 * 1024 * 1024, // Valor inicial
  totalSpace: 10 * 1024 * 1024 * 1024,  // Valor inicial
  spacePercentage: 0,
  bandwidthUsed: 0,
  bandwidthTotal: 0,
  bandwidthPercentage: 0,
  hotelUrl: 'galaxy-hotel.com',
  status: 'online',
  uptime: '5d 12h 30m'
})

const mensagens = ref<Mensagem[]>([])
let onlineInterval: number | null = null

const formatBytes = (bytes: number) => {
  if (!bytes || bytes === 0) return '0 MB'
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024 / 1024 * 100) / 100 + ' MB'
  if (bytes < 1024 * 1024 * 1024) return Math.round(bytes / 1024 / 1024 / 1024 * 100) / 100 + ' GB'
  return Math.round(bytes / 1024 / 1024 / 1024 / 1024 * 100) / 100 + ' TB'
}

// Computed properties for tooltips
const diskTooltip = computed(() => {
  const usedBytes = stats.value.usedSpace
  const totalBytes = stats.value.totalSpace

  // Se os dados ainda não foram carregados
  if (!usedBytes || !totalBytes) {
    return 'Disco: Carregando dados... (SSD NVMe)'
  }

  const usado = formatBytes(usedBytes)
  const total = formatBytes(totalBytes)
  return `Disco: ${usado} usado de ${total} (SSD NVMe)`
})

const bandwidthTooltip = computed(() => {
  const used = stats.value.bandwidthUsed
  const total = stats.value.bandwidthTotal

  if (!total) {
    return 'Bandwidth: Dados não disponíveis'
  }

  const usado = formatBytes(used * 1024 * 1024 * 1024) // GB para bytes
  const limite = formatBytes(total * 1024 * 1024 * 1024) // GB para bytes
  return `Bandwidth: ${usado} usado de ${limite} mensal`
})
  const total = formatBytes(totalBytes)

  return `Disco: ${usado} usado de ${total} (SSD NVMe)`
})
const uptimeTooltip = computed(() => 'Servidor online há 5 dias, 12 horas e 30 minutos')

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp * 1000)
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getProgressClass = (percent: number) => {
  if (percent >= 90) return 'progress-danger'
  if (percent >= 70) return 'progress-warning'
  return 'progress-success'
}

const loadStats = async () => {
  try {
    const response = await axios.get('/user-api/dashboard')

    if (response.data.success) {
      const data = response.data.data

      stats.value = {
        picoUsuarios: data.pico_usuarios || 0,
        picoUsuariosOntem: data.pico_usuarios_ontem || 0,
        picoUsuariosVariacao: data.pico_usuarios_variacao || 0,
        usuariosOnline: data.usuarios_online || 0,
        quartosAtivos: data.quartos_ativos || 0,
        eventosHoje: data.eventos_hoje || 0,
        eventosOntem: data.eventos_ontem || 0,
        eventosVariacao: data.eventos_variacao || 0,
        usedSpace: data.server_stats?.disk_usage?.used || 0,
        totalSpace: data.server_stats?.disk_usage?.total || 0,
        spacePercentage: data.server_stats?.disk_usage?.percentage || 0,
        bandwidthUsed: data.server_stats?.bandwidth?.used || 0,
        bandwidthTotal: data.server_stats?.bandwidth?.total || 0,
        bandwidthPercentage: data.server_stats?.bandwidth?.percentage || 0,
        hotelUrl: data.server?.hotel_url || 'hotel-exemplo.com',
        status: data.status || 'offline',
        uptime: data.uptime || '0d 0h 0m'
      }
    }
  } catch (error: any) {
    console.error('Erro ao carregar estatísticas:', error)
    // Manter valores padrão em caso de erro
    error.value = error.response?.data?.message || 'Erro ao carregar dados do dashboard'
    showErrorToast('Erro ao carregar estatísticas do dashboard')
  }
}

const loadMensagens = async () => {
  try {
    const response = await axios.get('/user-api/dashboard/messages')

    if (response.data.success) {
      mensagens.value = response.data.data.messages.map((msg: any) => ({
        id: msg.id,
        autor: msg.autor || 'Sistema',
        mensagem: msg.mensagem,
        data: msg.data || msg.created_at || Date.now() / 1000
      }))
    }
  } catch (error: any) {
    console.error('Erro ao carregar mensagens:', error)
    mensagens.value = []
    showErrorToast('Erro ao carregar mensagens do dashboard')
  }
}

const updateOnlineUsers = async () => {
  try {
    // Simulação de atualização em tempo real
    const baseOnline = 850
    const variation = Math.floor(Math.random() * 50) - 25
    stats.value.usuariosOnline = Math.max(0, baseOnline + variation)
    stats.value.quartosAtivos = Math.floor(stats.value.usuariosOnline / 2.5)
  } catch (error) {
    console.error('Erro ao atualizar usuários online:', error)
  }
}

const initChart = () => {
  if (!chartCanvas.value) return

  const ctx = chartCanvas.value.getContext('2d')
  if (!ctx) return

  // Gerar dados simulados para as últimas 24 horas
  const labels: string[] = []
  const data: number[] = []
  const now = new Date()

  for (let i = 23; i >= 0; i--) {
    const date = new Date(now)
    date.setHours(date.getHours() - i)
    labels.push(date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))
    // Simular dados de onlines com variação
    const base = 800
    const variation = Math.floor(Math.random() * 200) - 100
    data.push(Math.max(0, base + variation))
  }

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Usuários Online',
        data,
        borderColor: '#a855f7',
        backgroundColor: 'rgba(168, 85, 247, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: '#a855f7',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          labels: {
            color: 'rgba(255, 255, 255, 0.9)',
            font: {
              size: 12,
              weight: 600
            }
          }
        },
        tooltip: {
          backgroundColor: 'rgba(15, 15, 35, 0.95)',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: 'rgba(168, 85, 247, 0.5)',
          borderWidth: 1,
          padding: 12,
          displayColors: false
        }
      },
      scales: {
        x: {
          ticks: {
            color: 'rgba(255, 255, 255, 0.7)',
            font: {
              size: 11
            }
          },
          grid: {
            color: 'rgba(168, 85, 247, 0.1)'
          }
        },
        y: {
          ticks: {
            color: 'rgba(255, 255, 255, 0.7)',
            font: {
              size: 11
            }
          },
          grid: {
            color: 'rgba(168, 85, 247, 0.1)'
          },
          beginAtZero: true
        }
      }
    }
  })
}

onMounted(async () => {
  await loadStats()
  await loadMensagens()
  updateOnlineUsers()
  initChart()

  // Atualizar usuários online a cada 30 segundos
  onlineInterval = setInterval(updateOnlineUsers, 30000)
})

onUnmounted(() => {
  if (chartInstance) {
    chartInstance.destroy()
  }
  if (onlineInterval) {
    clearInterval(onlineInterval)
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

/* Dashboard Grid */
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
  min-width: 0;
}

.dashboard-sidebar {
  display: flex;
  flex-direction: column;
  gap: 24px;
  position: sticky;
  top: 100px;
  width: 100%;
}

/* Cards Row */
.cards-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  width: 100%;
}

.card-col {
  width: 100%;
  min-width: 0;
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

.icon-users {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
}

.icon-online {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  box-shadow: 0 4px 20px rgba(34, 197, 94, 0.4);
}

.icon-events {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  box-shadow: 0 4px 20px rgba(245, 158, 11, 0.4);
}

.card-item-title {
  margin-bottom: 12px;
}

/* Estilos antigos mantidos para compatibilidade */

.card-item-stat {
  margin-top: 8px;
}

/* Estilos antigos removidos para evitar conflitos com cards modernos */

.stat-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  margin-left: 4px;
}



.chart-container {
  position: relative;
  height: 300px;
  width: 100%;
}

/* Space Card */
.card-space {
  min-height: auto;
}

.space-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.space-stat {
  text-align: center;
}

.space-used {
  color: white;
  font-size: 32px;
  font-weight: 700;
  margin: 0;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5);
}

.space-total {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  margin: 4px 0 0 0;
}

.progress-container {
  width: 100%;
}

.progress-bar-wrapper {
  width: 100%;
  height: 32px;
  background: rgba(168, 85, 247, 0.1);
  border-radius: 16px;
  overflow: hidden;
  position: relative;
  border: 1px solid rgba(168, 85, 247, 0.2);
}

.progress-bar {
  height: 100%;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: width 0.5s ease;
  position: relative;
  overflow: hidden;
}

.progress-bar::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  animation: shine 2s infinite;
}

@keyframes shine {
  0% { left: -100%; }
  100% { left: 100%; }
}

.progress-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  box-shadow: 0 0 20px rgba(34, 197, 94, 0.4);
}

.progress-warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  box-shadow: 0 0 20px rgba(245, 158, 11, 0.4);
}

.progress-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  box-shadow: 0 0 20px rgba(239, 68, 68, 0.4);
}

.progress-text {
  color: white;
  font-size: 12px;
  font-weight: 600;
  position: relative;
  z-index: 1;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
}

/* Cards Grid */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  width: 100%;
  margin-bottom: 24px;
}

.card-col {
  width: 100%;
  min-width: 0;
}

/* Galaxy Card Moderno */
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
  display: flex;
  flex-direction: column;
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

/* Server Status Card */
.server-status-card {
  margin-bottom: 24px;
}

.card-server-status {
  min-height: auto;
}

/* Resource Card */
.resource-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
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

.icon-resources {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
}

.icon-users {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  color: white;
}

.icon-online {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
}

.icon-events {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
}

.resource-title {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.resource-title-text {
  font-size: 16px !important;
  font-weight: 700 !important;
  color: white !important;
  margin: 0 !important;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5) !important;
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
  position: relative;
  cursor: help;
}

.resource-item:last-child {
  border-bottom: none;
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

.resource-label {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  color: rgba(255, 255, 255, 0.8) !important;
  min-width: 80px !important;
}

.resource-label i {
  width: 14px !important;
  text-align: center !important;
  color: rgba(168, 85, 247, 0.8) !important;
}

.resource-value {
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-end !important;
  gap: 4px !important;
  min-width: 100px !important;
}

.resource-value .value {
  font-size: 14px !important;
  font-weight: 700 !important;
  color: white !important;
}

.resource-bar {
  width: 80px;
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

.bandwidth-fill {
  background: linear-gradient(90deg, #8b5cf6 0%, #7c3aed 100%);
  box-shadow: 0 0 6px rgba(139, 92, 246, 0.5);
}

.hotel-url {
  display: flex;
  align-items: center;
}

.url-link {
  color: #60a5fa !important;
  text-decoration: none !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  transition: color 0.3s ease !important;
}

.url-link:hover {
  color: #3b82f6 !important;
  text-decoration: underline !important;
}

.emulator-status {
  display: flex;
  align-items: center;
}

.emulator-badge {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  padding: 4px 8px !important;
  border-radius: 12px !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.5px !important;
}

.emulator-badge.online {
  background: rgba(34, 197, 94, 0.2) !important;
  color: #22c55e !important;
}

.emulator-badge.online i {
  color: #22c55e !important;
  font-size: 10px !important;
}

.emulator-badge.offline {
  background: rgba(239, 68, 68, 0.2) !important;
  color: #ef4444 !important;
}

.emulator-badge.offline i {
  color: #ef4444 !important;
  font-size: 10px !important;
}

/* Tooltips */
.metric-row {
  position: relative;
  cursor: help;
}

.metric-row:hover::after {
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

.metric-row:hover::before {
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

/* Messages Card */

.messages-container {
  flex: 1;
  overflow-y: auto;
  padding-right: 8px;
  max-height: 450px;
}

.messages-container::-webkit-scrollbar {
  width: 6px;
}

.messages-container::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 10px;
}

.messages-container::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 10px;
}

.empty-messages {
  text-align: center;
  padding: 40px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-messages i {
  font-size: 48px;
  margin-bottom: 16px;
  display: block;
  color: rgba(168, 85, 247, 0.5);
}

.empty-messages p {
  margin: 0;
  font-size: 14px;
}

.message-item {
  padding: 16px;
  margin-bottom: 12px;
  background: rgba(168, 85, 247, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.1);
  border-radius: 12px;
  transition: all 0.2s ease;
}

.message-item:hover {
  background: rgba(168, 85, 247, 0.15);
  border-color: rgba(168, 85, 247, 0.3);
  transform: translateX(5px);
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.message-author {
  display: flex;
  align-items: center;
  gap: 8px;
  color: white;
  font-weight: 600;
  font-size: 14px;
}

.message-author i {
  color: #a855f7;
  font-size: 14px;
}

.message-date {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
}

.message-content {
  color: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  line-height: 1.6;
}

/* Responsividade */
@media (max-width: 1400px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }

  .dashboard-sidebar {
    position: relative;
    top: 0;
    margin-top: 24px;
  }
}

@media (max-width: 992px) {
  .cards-row {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .cards-row {
    grid-template-columns: 1fr;
  }

  .chart-container {
    height: 250px;
  }

  .action-card {
    padding: 20px;
  }

  .action-header {
    flex-direction: column;
    text-align: center;
    gap: 12px;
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

