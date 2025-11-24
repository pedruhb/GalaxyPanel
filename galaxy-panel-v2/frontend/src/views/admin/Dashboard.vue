<template>
  <!-- Dashboard Galáctico -->
  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-rocket mr-2"></i>
        Painel de Controle Galáctico
      </h1>
      <p class="dashboard-subtitle">Bem-vindo ao centro de comando do GalaxyPanel</p>
    </div>

    <!-- Row -->
    <div class="row row-sm">
      <div class="col-sm-12 col-lg-12 col-xl-8 mt-xl-4">
        <!-- Row -->
        <div class="row row-sm">
          <!-- Card Hotéis Ativos -->
          <div class="col-sm-12 col-md-6 col-lg-6 col-xl-4 mb-4">
            <div class="galaxy-card card-active">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="card-item">
                  <div class="card-item-icon">
                    <div class="icon-wrapper icon-active">
                      <i class="fas fa-users"></i>
                    </div>
                  </div>
                  <div class="card-item-title mb-2">
                    <label class="main-content-label">Hotéis Ativos</label>
                  </div>
                  <div class="card-item-body">
                    <div class="card-item-stat">
                      <h2 class="stat-number">{{ stats.ativos }}</h2>
                      <small class="stat-label">Servidores em operação</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Hotéis Suspensos -->
          <div class="col-sm-12 col-md-6 col-lg-6 col-xl-4 mb-4">
            <div class="galaxy-card card-suspended">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="card-item">
                  <div class="card-item-icon">
                    <div class="icon-wrapper icon-suspended">
                      <i class="fa fa-bed"></i>
                    </div>
                  </div>
                  <div class="card-item-title mb-2">
                    <label class="main-content-label">Hotéis Suspensos</label>
                  </div>
                  <div class="card-item-body">
                    <div class="card-item-stat">
                      <h2 class="stat-number">{{ stats.desativos }}</h2>
                      <small class="stat-label">Servidores inativos</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Emblemas Hospedados -->
          <div class="col-sm-12 col-md-6 col-lg-6 col-xl-4 mb-4">
            <div class="galaxy-card card-emblems">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="card-item">
                  <div class="card-item-icon">
                    <div class="icon-wrapper icon-emblems">
                      <i class="fa fa-smile-o"></i>
                    </div>
                  </div>
                  <div class="card-item-title mb-2">
                    <label class="main-content-label">Emblemas Hospedados</label>
                  </div>
                  <div class="card-item-body">
                    <div class="card-item-stat">
                      <h2 class="stat-number">{{ stats.emblemas }}</h2>
                      <small class="stat-label">Emblemas ativos</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
      </div>

        <!-- Últimos hotéis criados -->
        <div class="col-lg-12 mb-4">
          <div class="galaxy-card card-table">
            <div class="card-glow"></div>
            <div class="card-body">
              <div class="card-header-galaxy">
                <div>
                  <h3 class="card-title-galaxy">
                    <i class="fas fa-hotel mr-2"></i>
                    Últimos Hotéis Criados
                  </h3>
                  <p class="card-subtitle-galaxy">Veja abaixo os últimos hotéis criados no sistema</p>
                </div>
              </div>
              <div class="table-responsive tasks">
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
                    <tr v-for="hotel in recentHotels" :key="hotel.id">
                      <td><span class="table-text">{{ hotel.usuario }}</span></td>
                      <td><span class="table-text">{{ hotel.hotel_nome }}</span></td>
                      <td><span class="table-text-url">{{ hotel.hotel_url }}</span></td>
                      <td><span class="table-text">{{ hotel.cliente_email }}</span></td>
                      <td><span class="table-text-date">{{ formatDate(hotel.data_criacao) }}</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
    </div>

      <!-- Últimos Logs -->
      <div class="col-sm-12 col-lg-12 col-xl-4 mt-xl-4">
        <div class="galaxy-card card-logs">
          <div class="card-glow"></div>
          <div class="card-body">
            <div class="card-header-galaxy">
              <h3 class="card-title-galaxy">
                <i class="fas fa-list-alt mr-2"></i>
                Últimos Log's
              </h3>
              <p class="card-subtitle-galaxy">Últimas interações do Painel</p>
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
import { ref, onMounted } from 'vue'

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
  desativos: 0,
  emblemas: 0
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
    // Simulação de dados - será substituído pela API real
    stats.value = {
      ativos: 15,
      desativos: 3,
      emblemas: 127
    }

    // Dados simulados de hotéis recentes
    recentHotels.value = [
      {
        id: 1,
        usuario: 'admin',
        hotel_nome: 'Galaxy Hotel',
        hotel_url: 'hotel.galaxyservers.com',
        cliente_email: 'cliente@email.com',
        data_criacao: Date.now() / 1000 - 86400
      },
      {
        id: 2,
        usuario: 'revendedor1',
        hotel_nome: 'Star Hotel',
        hotel_url: 'star.galaxyservers.com',
        cliente_email: 'cliente2@email.com',
        data_criacao: Date.now() / 1000 - 172800
      }
    ]

    // Dados simulados de logs recentes
    recentLogs.value = [
      {
        id: 1,
        usuario: 'admin',
        log: 'Criou novo servidor Galaxy Hotel',
        data: Date.now() / 1000 - 3600
      },
      {
        id: 2,
        usuario: 'revendedor1',
        log: 'Atualizou configurações do hotel Star Hotel',
        data: Date.now() / 1000 - 7200
      },
      {
        id: 3,
        usuario: 'admin',
        log: 'Aprovou novo emblema para coleção Premium',
        data: Date.now() / 1000 - 10800
      }
    ]
  } catch (error) {
    console.error('Erro ao carregar estatísticas:', error)
  }
}

onMounted(() => {
  loadStats()
})
</script>

<style scoped>
/* Dashboard Galáctico - Tema Roxo */
.dashboard-galaxy {
  position: relative;
  z-index: 1;
}

.dashboard-header {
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

/* Cards Galácticos */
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

.card-active .card-glow {
  background: radial-gradient(circle, rgba(34, 197, 94, 0.2) 0%, transparent 70%);
}

.card-suspended .card-glow {
  background: radial-gradient(circle, rgba(239, 68, 68, 0.2) 0%, transparent 70%);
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

.icon-suspended {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  box-shadow: 0 4px 20px rgba(239, 68, 68, 0.4);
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
</style>
