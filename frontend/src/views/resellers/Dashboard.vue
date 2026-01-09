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

          <!-- Card Uso do Plano -->
          <div class="card-col">
            <div class="galaxy-card card-usage">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="metric-header">
                  <div class="metric-icon">
                    <div class="icon-circle icon-usage">
                      <i class="fas fa-chart-line"></i>
                    </div>
                  </div>
                  <div class="metric-info">
                    <h3 class="metric-value">{{ Math.round((stats.ativos / stats.plano.limite_servidores) * 100) }}%</h3>
                    <p class="metric-label">Uso do Plano</p>
                    <span class="metric-desc">{{ stats.ativos }}/{{ stats.plano.limite_servidores }} servidores</span>
                  </div>
                </div>
                <div class="usage-bar">
                  <div class="usage-fill" :style="{ width: Math.min((stats.ativos / stats.plano.limite_servidores) * 100, 100) + '%' }"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Card Seu Plano -->
          <div class="card-col">
            <div class="galaxy-card card-plan">
              <div class="card-glow"></div>
              <div class="card-body">
                <div class="plan-content">
                  <div class="plan-title-section">
                  <div class="plan-icon">
                    <div class="plan-icon-circle">
                      <i class="fas fa-gem"></i>
                    </div>
                  </div>
                    <div class="plan-title-info">
                      <h4 class="plan-name">{{ truncateText(stats.plano.nome, 15) }}</h4>
                      <span class="plan-badge">Plano Atual</span>
                    </div>
                  </div>
                  <div class="plan-features">
                    <div class="feature-item">
                      <i class="fas fa-server"></i>
                      <span>{{ stats.plano.limite_servidores }} servidores</span>
                    </div>
                    <div class="feature-item">
                      <i class="fas fa-dollar-sign"></i>
                      <span>{{ stats.plano.preco }}/mês</span>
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
      <div class="messages-card">
        <div class="galaxy-card card-messages">
          <div class="card-glow"></div>
          <div class="card-body">
            <div class="card-header-galaxy">
              <div class="action-header">
                <div class="action-icon">
                  <i class="fas fa-comments"></i>
                </div>
                <div class="action-info">
                  <h3 class="action-title">Mensagens</h3>
                  <p class="action-description">Avisos do administrador</p>
                </div>
              </div>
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
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'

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

interface Message {
  id: number
  autor: string
  mensagem: string
  data: number
}

const stats = ref({
  ativos: 0,
  revendas: 0,
  emblemas: 0,
  plano: {
    nome: 'Carregando...',
    limite_servidores: 0,
    preco: 'R$ 0,00'
  }
})

const recentHotels = ref<Hotel[]>([])
const mensagens = ref<Message[]>([])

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
    const response = await axios.get('/resellers/dashboard')

    if (response.data.success) {
      const data = response.data.data

      stats.value = {
        ativos: data.limits?.used_hotels || 0,
        revendas: 0, // TODO: implementar estatísticas de sub-revendedores
        emblemas: 0, // TODO: implementar estatísticas de emblemas
        plano: {
          nome: data.account?.plan?.name || 'Plano Básico',
          limite_servidores: data.account?.plan?.max_hotels || 10,
          preco: `R$ ${data.account?.plan?.price || '0,00'}`
        }
      }
    } else {
      // Fallback para dados mock em caso de erro
      stats.value = {
        ativos: 15,
        revendas: 8,
        emblemas: 127,
        plano: {
          nome: 'Premium Plus',
          limite_servidores: 50,
          preco: 'R$ 299,90'
        }
      }
    }

    // TODO: Implementar endpoints para hotéis recentes e mensagens
    // Dados simulados temporários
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
    console.error('Erro ao carregar estatísticas:', error)
    // Fallback para dados mock em caso de erro
    stats.value = {
      ativos: 15,
      revendas: 8,
      emblemas: 127,
      plano: {
        nome: 'Premium Plus',
        limite_servidores: 50,
        preco: 'R$ 299,90'
      }
    }

    recentHotels.value = []
    mensagens.value = []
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
  /* Previne overflow */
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
  /* Previne overflow */
}

.table-col {
  width: 100%;
  min-width: 0;
  /* Previne overflow */
}

.logs-col {
  width: 100%;
  position: sticky;
  top: 100px;
  /* Fixa quando scroll */
}

.table-responsive {
  width: 100%;
  overflow-x: auto;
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

.icon-usage {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  color: white;
}

.icon-plan {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  font-size: 18px;
}

.plan-icon-circle {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: white;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);
}

.plan-icon-circle::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  padding: 2px;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.6), rgba(217, 119, 6, 0.6));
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

/* Usage Bar */
.usage-bar {
  margin-top: 16px;
  width: 100%;
  height: 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}

.usage-fill {
  height: 100%;
  background: linear-gradient(90deg, #22c55e 0%, #16a34a 100%);
  border-radius: 4px;
  transition: width 0.5s ease;
  box-shadow: 0 0 10px rgba(34, 197, 94, 0.5);
}

/* Plan Card */
.plan-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.plan-title-section {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.plan-title-info {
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

  0%,
  100% {
    opacity: 0.3;
    transform: scale(1);
  }

  50% {
    opacity: 0.6;
    transform: scale(1.1);
  }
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

.message-item {
  padding: 16px;
  margin-bottom: 12px;
  background: rgba(168, 85, 247, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.1);
  border-radius: 12px;
  transition: all 0.3s ease;
}

.message-item:hover {
  background: rgba(168, 85, 247, 0.15);
  border-color: rgba(168, 85, 247, 0.3);
  transform: translateX(5px);
}

.message-item:last-child {
  margin-bottom: 0;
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
  color: #a855f7;
  font-weight: 600;
  font-size: 14px;
}

.message-author i {
  color: #a855f7;
}

.message-date {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
}

.message-content {
  position: relative;
  color: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  margin-bottom: 8px;
  line-height: 1.5;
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

