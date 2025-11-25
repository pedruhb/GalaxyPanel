<template>
  <!-- Meus Servidores - Cliente -->
  <div class="page-galaxy">
    <div class="page-header mb-4">
      <h1 class="page-title">
        <i class="fas fa-server mr-2"></i>
        Meus Servidores
      </h1>
      <p class="page-subtitle">Gerencie todos os seus servidores em um só lugar</p>
    </div>

    <!-- Filtros e Ações -->
    <div class="galaxy-card mb-4">
      <div class="card-glow"></div>
      <div class="card-body">
        <div class="filters-row">
          <div class="search-box">
            <i class="fas fa-search search-icon"></i>
            <input
              v-model="searchTerm"
              type="text"
              class="search-input"
              placeholder="Buscar servidores..."
            >
          </div>
          <div class="filter-status">
            <select v-model="statusFilter" class="status-select">
              <option value="">Todos os status</option>
              <option value="ativo">Ativos</option>
              <option value="inativo">Inativos</option>
              <option value="suspenso">Suspensos</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- Lista de Servidores -->
    <div class="servers-grid">
      <div
        v-for="server in filteredServers"
        :key="server.id"
        class="galaxy-card server-card"
        :class="{ 'server-inactive': server.status !== 'ativo' }"
      >
        <div class="card-glow"></div>
        <div class="card-body">
          <div class="server-header">
            <div class="server-info">
              <h3 class="server-name">{{ server.hotel_nome }}</h3>
              <p class="server-url">{{ server.hotel_url }}</p>
            </div>
            <div class="server-status">
              <span class="status-badge" :class="getStatusClass(server.status)">
                {{ getStatusText(server.status) }}
              </span>
            </div>
          </div>

          <div class="server-details">
            <div class="detail-item">
              <i class="fas fa-calendar-alt detail-icon"></i>
              <span>Criado em {{ formatDate(server.data_criacao) }}</span>
            </div>
            <div class="detail-item">
              <i class="fas fa-user detail-icon"></i>
              <span>Revendedor: {{ server.revendedor }}</span>
            </div>
          </div>

          <div class="server-actions">
            <button
              class="btn-action btn-primary"
              @click="viewServer(server)"
              :disabled="server.status !== 'ativo'"
            >
              <i class="fas fa-eye"></i>
              Visualizar
            </button>
            <button
              class="btn-action btn-secondary"
              @click="manageServer(server)"
              :disabled="server.status !== 'ativo'"
            >
              <i class="fas fa-cog"></i>
              Gerenciar
            </button>
          </div>
        </div>
      </div>

      <!-- Estado vazio -->
      <div v-if="filteredServers.length === 0" class="empty-state">
        <div class="galaxy-card">
          <div class="card-glow"></div>
          <div class="card-body text-center">
            <i class="fas fa-server empty-icon"></i>
            <h3>Nenhum servidor encontrado</h3>
            <p>Você ainda não possui servidores ou nenhum corresponde aos filtros aplicados.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

interface Server {
  id: number
  hotel_nome: string
  hotel_url: string
  status: 'ativo' | 'inativo' | 'suspenso'
  data_criacao: number
  revendedor: string
}

const searchTerm = ref('')
const statusFilter = ref('')
const servers = ref<Server[]>([])

const filteredServers = computed(() => {
  return servers.value.filter(server => {
    const matchesSearch = server.hotel_nome.toLowerCase().includes(searchTerm.value.toLowerCase()) ||
                         server.hotel_url.toLowerCase().includes(searchTerm.value.toLowerCase())
    const matchesStatus = !statusFilter.value || server.status === statusFilter.value
    return matchesSearch && matchesStatus
  })
})

const formatDate = (timestamp: number) => {
  return new Date(timestamp * 1000).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

const getStatusClass = (status: string) => {
  switch (status) {
    case 'ativo': return 'status-active'
    case 'inativo': return 'status-inactive'
    case 'suspenso': return 'status-suspended'
    default: return 'status-inactive'
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'ativo': return 'Ativo'
    case 'inativo': return 'Inativo'
    case 'suspenso': return 'Suspenso'
    default: return status
  }
}

const viewServer = (server: Server) => {
  // TODO: Implementar visualização do servidor
  console.log('Visualizar servidor:', server)
}

const manageServer = (server: Server) => {
  // TODO: Implementar gerenciamento do servidor
  console.log('Gerenciar servidor:', server)
}

const loadServers = async () => {
  try {
    // Simulação de dados - será substituído pela API real
    servers.value = [
      {
        id: 1,
        hotel_nome: 'Meu Hotel Fantástico',
        hotel_url: 'fantastico.galaxyservers.com',
        status: 'ativo',
        data_criacao: Date.now() / 1000 - 86400 * 30,
        revendedor: 'GalaxyReseller'
      },
      {
        id: 2,
        hotel_nome: 'Hotel dos Sonhos',
        hotel_url: 'sonhos.galaxyservers.com',
        status: 'ativo',
        data_criacao: Date.now() / 1000 - 86400 * 15,
        revendedor: 'GalaxyReseller'
      },
      {
        id: 3,
        hotel_nome: 'Hotel Antigo',
        hotel_url: 'antigo.galaxyservers.com',
        status: 'inativo',
        data_criacao: Date.now() / 1000 - 86400 * 60,
        revendedor: 'GalaxyReseller'
      }
    ]
  } catch (error) {
    console.error('Erro ao carregar servidores:', error)
  }
}

onMounted(() => {
  loadServers()
})
</script>

<style scoped>
.page-galaxy {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.page-header {
  text-align: left;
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
  font-size: 16px;
  margin: 0;
}

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
}

/* Cards */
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

.server-inactive {
  opacity: 0.7;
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

/* Filtros */
.filters-row {
  display: flex;
  gap: 20px;
  align-items: center;
}

.search-box {
  position: relative;
  flex: 1;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.5);
}

.search-input {
  width: 100%;
  padding: 12px 12px 12px 40px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.5);
  border-radius: 12px;
  color: white;
  font-size: 16px;
  transition: all 0.3s ease;
}

.search-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.8);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.5);
}

.status-select {
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.5);
  border-radius: 12px;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.status-select:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.8);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.status-select option {
  background: #1e1e2f;
  color: white;
}

/* Grid de Servidores */
.servers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 24px;
}

.server-card {
  height: fit-content;
}

.server-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.server-info {
  flex: 1;
}

.server-name {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 4px 0;
}

.server-url {
  color: #a855f7;
  font-size: 14px;
  margin: 0;
  font-weight: 500;
}

.server-status {
  flex-shrink: 0;
}

.status-badge {
  padding: 6px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
}

.status-active {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
  border: 1px solid rgba(34, 197, 94, 0.3);
}

.status-inactive {
  background: rgba(156, 163, 175, 0.2);
  color: #9ca3af;
  border: 1px solid rgba(156, 163, 175, 0.3);
}

.status-suspended {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.server-details {
  margin-bottom: 20px;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  margin-bottom: 8px;
}

.detail-icon {
  color: #a855f7;
  width: 16px;
  text-align: center;
}

.server-actions {
  display: flex;
  gap: 12px;
}

.btn-action {
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  justify-content: center;
}

.btn-action:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(45deg, #667eea, #764ba2);
  color: white;
  box-shadow: 0 4px 15px rgba(168, 85, 247, 0.4);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(168, 85, 247, 0.6);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: 1px solid rgba(168, 85, 247, 0.5);
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(168, 85, 247, 0.8);
}

/* Estado vazio */
.empty-state {
  grid-column: 1 / -1;
}

.empty-icon {
  font-size: 64px;
  color: rgba(168, 85, 247, 0.5);
  margin-bottom: 20px;
  display: block;
}

.empty-state h3 {
  color: white;
  font-size: 24px;
  margin: 0 0 10px 0;
}

.empty-state p {
  color: rgba(255, 255, 255, 0.7);
  font-size: 16px;
  margin: 0;
}

.text-center {
  text-align: center;
}

/* Responsividade */
@media (max-width: 1024px) {
  .servers-grid {
    grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  }
}

@media (max-width: 768px) {
  .page-galaxy {
    padding: 15px;
  }

  .page-title {
    font-size: 28px;
  }

  .filters-row {
    flex-direction: column;
    gap: 16px;
  }

  .servers-grid {
    grid-template-columns: 1fr;
  }

  .server-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .server-actions {
    flex-direction: column;
  }

  .btn-action {
    width: 100%;
  }
}
</style>
