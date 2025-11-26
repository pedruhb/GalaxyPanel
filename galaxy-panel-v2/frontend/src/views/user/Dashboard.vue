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
        <div class="cards-row">
          <!-- Card Pico de Usuários -->
          <div class="card-col">
            <div class="galaxy-card card-stats">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="card-item">
                  <div class="card-item-icon">
                    <div class="icon-wrapper icon-users">
                      <i class="fas fa-users"></i>
                    </div>
                  </div>
                  <div class="card-item-title mb-2">
                    <label class="main-content-label">Pico de Usuários</label>
                  </div>
                  <div class="card-item-body">
                    <div class="card-item-stat">
                      <h2 class="stat-number">{{ stats.picoUsuarios }}</h2>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Usuários Online -->
          <div class="card-col">
            <div class="galaxy-card card-stats">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="card-item">
                  <div class="card-item-icon">
                    <div class="icon-wrapper icon-online">
                      <i class="fas fa-bed"></i>
                    </div>
                  </div>
                  <div class="card-item-title mb-2">
                    <label class="main-content-label">Usuários Online</label>
                  </div>
                  <div class="card-item-body">
                    <div class="card-item-stat">
                      <h2 class="stat-number">{{ stats.usuariosOnline }}</h2>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Eventos Realizados -->
          <div class="card-col">
            <div class="galaxy-card card-stats">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="card-item">
                  <div class="card-item-icon">
                    <div class="icon-wrapper icon-events">
                      <i class="fas fa-smile"></i>
                    </div>
                  </div>
                  <div class="card-item-title mb-2">
                    <label class="main-content-label">Eventos Realizados</label>
                  </div>
                  <div class="card-item-body">
                    <div class="card-item-stat">
                      <h2 class="stat-number">{{ stats.eventosHoje }}</h2>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Gráfico de Onlines -->
        <div class="chart-col">
          <div class="galaxy-card card-chart">
            <div class="card-glow"></div>
            <div class="card-body">
              <div class="card-header-galaxy">
                <div>
                  <h3 class="card-title-galaxy">
                    <i class="fas fa-chart-line"></i>
                    Gráfico de Onlines
                  </h3>
                  <p class="card-subtitle-galaxy">Visualize a evolução de usuários online ao longo do tempo</p>
                </div>
              </div>
              <div class="chart-container">
                <canvas ref="chartCanvas"></canvas>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="dashboard-sidebar">
        <!-- Card Uso de Espaço -->
        <div class="space-card">
          <div class="galaxy-card card-space">
            <div class="card-glow"></div>
            <div class="card-body">
              <div class="card-header-galaxy">
                <h3 class="card-title-galaxy">
                  <i class="fas fa-hdd"></i>
                  Uso de Espaço
                </h3>
              </div>
              <div class="space-content">
                <div class="space-stat">
                  <h2 class="space-used">{{ formatBytes(stats.espacoUsado) }}</h2>
                  <p class="space-total">de {{ formatBytes(stats.espacoTotal) }}</p>
                </div>
                <div class="progress-container">
                  <div class="progress-bar-wrapper">
                    <div 
                      class="progress-bar" 
                      :style="{ width: stats.espacoPercentual + '%' }"
                      :class="getProgressClass(stats.espacoPercentual)"
                    >
                      <span class="progress-text">{{ stats.espacoPercentual }}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Card Mensagens -->
        <div class="messages-card">
          <div class="galaxy-card card-messages">
            <div class="card-glow"></div>
            <div class="card-body">
              <div class="card-header-galaxy">
                <h3 class="card-title-galaxy">
                  <i class="fas fa-comments"></i>
                  Mensagens
                </h3>
                <p class="card-subtitle-galaxy">Avisos do administrador</p>
              </div>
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
import { ref, onMounted, onUnmounted } from 'vue'
import { Chart, registerables } from 'chart.js'

Chart.register(...registerables)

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
  espacoUsado: 0,
  espacoTotal: 0,
  espacoPercentual: 0
})

const mensagens = ref<Mensagem[]>([])
let onlineInterval: NodeJS.Timeout | null = null

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 MB'
  const k = 1024
  const sizes = ['MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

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
    // Simulação de dados - será substituído pela API real
    const picoHoje = 1250
    const picoOntem = 1180
    const eventosHoje = 45
    const eventosOntem = 38

    stats.value = {
      picoUsuarios: picoHoje,
      picoUsuariosOntem: picoOntem,
      picoUsuariosVariacao: Math.round(((picoHoje - picoOntem) / picoOntem) * 100),
      usuariosOnline: 850,
      quartosAtivos: 320,
      eventosHoje: eventosHoje,
      eventosOntem: eventosOntem,
      eventosVariacao: Math.round(((eventosHoje - eventosOntem) / eventosOntem) * 100),
      espacoUsado: 2048 * 1024 * 1024, // 2GB em bytes
      espacoTotal: 10 * 1024 * 1024 * 1024, // 10GB em bytes
      espacoPercentual: 20
    }

    // Calcular percentual de espaço
    stats.value.espacoPercentual = Math.round((stats.value.espacoUsado / stats.value.espacoTotal) * 100)
  } catch (error) {
    console.error('Erro ao carregar estatísticas:', error)
  }
}

const loadMensagens = async () => {
  try {
    // Simulação de dados - será substituído pela API real
    mensagens.value = [
      {
        id: 1,
        autor: 'Administrador',
        mensagem: 'Bem-vindo ao novo painel! Estamos sempre trabalhando para melhorar sua experiência.',
        data: Date.now() / 1000 - 3600
      },
      {
        id: 2,
        autor: 'Revenda',
        mensagem: 'Novos recursos disponíveis! Confira as atualizações em nosso sistema.',
        data: Date.now() / 1000 - 7200
      },
      {
        id: 3,
        autor: 'Administrador',
        mensagem: 'Manutenção programada para o próximo domingo às 02:00. O serviço ficará indisponível por aproximadamente 1 hora.',
        data: Date.now() / 1000 - 86400
      }
    ]
  } catch (error) {
    console.error('Erro ao carregar mensagens:', error)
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
              weight: '600'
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

.stat-comparison {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  margin-top: 4px;
}

.stat-comparison.stat-up {
  color: #22c55e;
}

.stat-comparison.stat-down {
  color: #ef4444;
}

.stat-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  margin-left: 4px;
}

/* Chart Card */
.card-chart {
  min-height: 400px;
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

/* Messages Card */
.card-messages {
  min-height: 500px;
  max-height: 600px;
  display: flex;
  flex-direction: column;
}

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
}
</style>
