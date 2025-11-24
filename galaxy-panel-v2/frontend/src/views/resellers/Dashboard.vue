<template>
  <!-- Dashboard Galáctico Revendedor -->
  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-store mr-2"></i>
        Painel de Controle Revendedor
      </h1>
      <p class="dashboard-subtitle">Bem-vindo ao centro de comando do GalaxyPanel</p>
    </div>

    <!-- Row -->
    <div class="dashboard-grid">
      <div class="dashboard-main">
        <!-- Cards Row -->
        <div class="cards-grid">
          <!-- Card Servidores Ativos -->
          <div class="card-col">
            <div class="galaxy-card card-active">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="card-item">
                  <div class="card-item-icon">
                    <div class="icon-wrapper icon-active">
                      <i class="fas fa-server"></i>
                    </div>
                  </div>
                  <div class="card-item-title mb-2">
                    <label class="main-content-label">Servidores Ativos</label>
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

          <!-- Card Servidores Suspensos -->
          <div class="card-col">
            <div class="galaxy-card card-suspended">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="card-item">
                  <div class="card-item-icon">
                    <div class="icon-wrapper icon-suspended">
                      <i class="fas fa-pause-circle"></i>
                    </div>
                  </div>
                  <div class="card-item-title mb-2">
                    <label class="main-content-label">Servidores Suspensos</label>
                  </div>
                  <div class="card-item-body">
                    <div class="card-item-stat">
                      <h2 class="stat-number">{{ stats.suspensos }}</h2>
                      <small class="stat-label">Servidores suspensos</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Total de Servidores -->
          <div class="card-col">
            <div class="galaxy-card card-total">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="card-item">
                  <div class="card-item-icon">
                    <div class="icon-wrapper icon-total">
                      <i class="fas fa-list"></i>
                    </div>
                  </div>
                  <div class="card-item-title mb-2">
                    <label class="main-content-label">Total de Servidores</label>
                  </div>
                  <div class="card-item-body">
                    <div class="card-item-stat">
                      <h2 class="stat-number">{{ stats.total }}</h2>
                      <small class="stat-label">Todos os servidores</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Últimos servidores criados -->
        <div class="table-col">
          <div class="galaxy-card card-table">
            <div class="card-glow"></div>
            <div class="card-body">
              <div class="card-header-galaxy">
                <div>
                  <h3 class="card-title-galaxy">
                    <i class="fas fa-server mr-2"></i>
                    Últimos Servidores Criados
                  </h3>
                  <p class="card-subtitle-galaxy">Veja abaixo os últimos servidores criados por você</p>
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
                    <tr v-for="server in recentServers" :key="server.id">
                      <td><span class="table-text">{{ server.usuario }}</span></td>
                      <td><span class="table-text">{{ server.hotel_nome }}</span></td>
                      <td><span class="table-text-url">{{ server.hotel_url }}</span></td>
                      <td><span class="table-text">{{ server.cliente_email }}</span></td>
                      <td><span class="table-text-date">{{ formatDate(server.data_criacao) }}</span></td>
                    </tr>
                    <tr v-if="recentServers.length === 0">
                      <td colspan="5" class="text-center empty-state">
                        <i class="fas fa-inbox"></i>
                        <p>Nenhum servidor criado ainda</p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Mensagens da Administração -->
      <div class="messages-col">
        <div class="galaxy-card card-messages">
          <div class="card-glow"></div>
          <div class="card-body">
            <div class="card-header-galaxy">
              <h3 class="card-title-galaxy">
                <i class="fas fa-bullhorn mr-2"></i>
                Mensagens da Administração
              </h3>
              <p class="card-subtitle-galaxy">Avisos e notificações importantes</p>
            </div>
            <div class="messages-container">
              <div v-for="message in adminMessages" :key="message.id" :class="['message-item', `message-${message.type}`]">
                <div class="message-content">
                  <div class="message-header">
                    <i :class="getMessageIcon(message.type)" class="message-icon"></i>
                    <span class="message-title">{{ message.title }}</span>
                  </div>
                  <div class="message-text">{{ message.content }}</div>
                  <div class="message-date">
                    <i class="far fa-clock mr-1"></i>
                    {{ formatDate(message.data) }}
                  </div>
                </div>
              </div>
              <div v-if="adminMessages.length === 0" class="empty-messages">
                <i class="fas fa-inbox"></i>
                <p>Nenhuma mensagem da administração</p>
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

interface Server {
  id: number
  usuario: string
  hotel_nome: string
  hotel_url: string
  cliente_email: string
  data_criacao: number
}

interface AdminMessage {
  id: number
  title: string
  content: string
  type: 'info' | 'warning' | 'success' | 'danger'
  data: number
}

const stats = ref({
  ativos: 0,
  suspensos: 0,
  total: 0
})

const recentServers = ref<Server[]>([])
const adminMessages = ref<AdminMessage[]>([])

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

const getMessageIcon = (type: string) => {
  const icons: Record<string, string> = {
    info: 'fas fa-info-circle',
    warning: 'fas fa-exclamation-triangle',
    success: 'fas fa-check-circle',
    danger: 'fas fa-exclamation-circle'
  }
  return icons[type] || 'fas fa-info-circle'
}

const loadStats = async () => {
  try {
    // Simulação de dados - será substituído pela API real
    stats.value = {
      ativos: 8,
      suspensos: 2,
      total: 10
    }

    // Dados simulados de servidores recentes
    recentServers.value = [
      {
        id: 1,
        usuario: 'revendedor1',
        hotel_nome: 'Star Hotel',
        hotel_url: 'star.galaxyservers.com',
        cliente_email: 'cliente@email.com',
        data_criacao: Date.now() / 1000 - 86400
      },
      {
        id: 2,
        usuario: 'revendedor1',
        hotel_nome: 'Galaxy Hotel',
        hotel_url: 'galaxy.galaxyservers.com',
        cliente_email: 'cliente2@email.com',
        data_criacao: Date.now() / 1000 - 172800
      }
    ]

    // Dados simulados de mensagens da administração
    adminMessages.value = [
      {
        id: 1,
        title: 'Atualização do Sistema',
        content: 'Uma nova atualização do sistema está disponível. Recomendamos atualizar seus servidores.',
        type: 'info',
        data: Date.now() / 1000 - 3600
      },
      {
        id: 2,
        title: 'Manutenção Programada',
        content: 'Haverá uma manutenção programada no próximo domingo das 2h às 4h.',
        type: 'warning',
        data: Date.now() / 1000 - 7200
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
  min-width: 0;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  width: 100%;
}

.card-col {
  width: 100%;
  min-width: 0;
}

.table-col {
  width: 100%;
  min-width: 0;
}

.messages-col {
  width: 100%;
  position: sticky;
  top: 100px;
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
  
  .messages-col {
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

.card-total .card-glow {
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

.icon-total {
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

.text-center {
  text-align: center;
}

.empty-state {
  padding: 40px 20px;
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

/* Card de Mensagens */
.card-messages {
  min-height: 500px;
}

.messages-container {
  max-height: 450px;
  overflow-y: auto;
  padding-right: 8px;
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

.message-info {
  border-left: 4px solid #3b82f6;
}

.message-warning {
  border-left: 4px solid #f59e0b;
}

.message-success {
  border-left: 4px solid #22c55e;
}

.message-danger {
  border-left: 4px solid #ef4444;
}

.message-content {
  position: relative;
}

.message-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.message-icon {
  font-size: 18px;
}

.message-info .message-icon {
  color: #3b82f6;
}

.message-warning .message-icon {
  color: #f59e0b;
}

.message-success .message-icon {
  color: #22c55e;
}

.message-danger .message-icon {
  color: #ef4444;
}

.message-title {
  color: white;
  font-weight: 600;
  font-size: 14px;
}

.message-text {
  color: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  margin-bottom: 8px;
  line-height: 1.5;
}

.message-date {
  color: rgba(255, 255, 255, 0.5);
  font-size: 11px;
  display: flex;
  align-items: center;
}

.mr-1 {
  margin-right: 4px;
}

.empty-messages {
  padding: 40px 20px;
  text-align: center;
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
</style>

