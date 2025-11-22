<template>
  <div class="row row-sm">
    <!-- Statistics Cards -->
    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12">
      <div class="card custom-card overflow-hidden">
        <div class="card-body">
          <div class="card-item">
            <div class="card-item-icon card-icon">
              <i class="mdi mdi-newspaper text-primary"></i>
            </div>
            <div class="card-item-title mb-2">
              <label class="main-content-label tx-13 font-weight-bold mb-1">Total de Hotéis</label>
              <span class="d-block tx-12 mb-0 text-muted">{{ stats.totalHotels }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12">
      <div class="card custom-card overflow-hidden">
        <div class="card-body">
          <div class="card-item">
            <div class="card-item-icon card-icon">
              <i class="mdi mdi-account-check text-success"></i>
            </div>
            <div class="card-item-title mb-2">
              <label class="main-content-label tx-13 font-weight-bold mb-1">Hotéis Ativos</label>
              <span class="d-block tx-12 mb-0 text-muted">{{ stats.activeHotels }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12">
      <div class="card custom-card overflow-hidden">
        <div class="card-body">
          <div class="card-item">
            <div class="card-item-icon card-icon">
              <i class="mdi mdi-account-off text-warning"></i>
            </div>
            <div class="card-item-title mb-2">
              <label class="main-content-label tx-13 font-weight-bold mb-1">Hotéis Suspensos</label>
              <span class="d-block tx-12 mb-0 text-muted">{{ stats.suspendedHotels }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="col-xl-3 col-lg-6 col-md-6 col-sm-12">
      <div class="card custom-card overflow-hidden">
        <div class="card-body">
          <div class="card-item">
            <div class="card-item-icon card-icon">
              <i class="mdi mdi-server text-info"></i>
            </div>
            <div class="card-item-title mb-2">
              <label class="main-content-label tx-13 font-weight-bold mb-1">Servidores</label>
              <span class="d-block tx-12 mb-0 text-muted">{{ stats.totalServers }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent Activity -->
    <div class="col-lg-12 mt-xl-4">
      <div class="card custom-card overflow-hidden">
        <div class="card-header">
          <h6 class="main-content-label mb-1">Atividades Recentes</h6>
          <p class="text-muted card-sub-title">Veja as últimas ações realizadas no painel.</p>
        </div>
        <div class="card-body">
          <div v-if="recentActivities.length === 0" class="text-center text-muted">
            Nenhuma atividade recente encontrada.
          </div>
          <div v-else class="activity-timeline">
            <div
              v-for="activity in recentActivities"
              :key="activity.id"
              class="activity-item"
            >
              <div class="activity-icon">
                <i :class="activity.icon" :style="{ color: activity.color }"></i>
              </div>
              <div class="activity-content">
                <div class="activity-title">{{ activity.title }}</div>
                <div class="activity-description">{{ activity.description }}</div>
                <div class="activity-time">{{ formatTime(activity.timestamp) }}</div>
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

// Types
interface Stats {
  totalHotels: number
  activeHotels: number
  suspendedHotels: number
  totalServers: number
}

interface Activity {
  id: number
  title: string
  description: string
  icon: string
  color: string
  timestamp: number
}

// Reactive data
const stats = ref<Stats>({
  totalHotels: 0,
  activeHotels: 0,
  suspendedHotels: 0,
  totalServers: 0
})

const recentActivities = ref<Activity[]>([
  {
    id: 1,
    title: 'Hotel Criado',
    description: 'Novo hotel "TesteHotel" foi criado com sucesso',
    icon: 'mdi mdi-plus-circle',
    color: '#28a745',
    timestamp: Date.now() - 3600000 // 1 hour ago
  },
  {
    id: 2,
    title: 'Servidor Suspenso',
    description: 'Hotel ID #5 foi suspenso por inatividade',
    icon: 'mdi mdi-account-off',
    color: '#ffc107',
    timestamp: Date.now() - 7200000 // 2 hours ago
  },
  {
    id: 3,
    title: 'CMS Instalada',
    description: 'CMS Cosmic foi instalada no hotel "DemoHotel"',
    icon: 'mdi mdi-package-variant',
    color: '#007bff',
    timestamp: Date.now() - 10800000 // 3 hours ago
  }
])

// Methods
const loadStats = async () => {
  try {
    // TODO: Load stats from API
    stats.value = {
      totalHotels: 5,
      activeHotels: 4,
      suspendedHotels: 1,
      totalServers: 3
    }
  } catch (error) {
    console.error('Erro ao carregar estatísticas:', error)
  }
}

const formatTime = (timestamp: number) => {
  const now = Date.now()
  const diff = now - timestamp
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (days > 0) return `${days} dia${days > 1 ? 's' : ''} atrás`
  if (hours > 0) return `${hours} hora${hours > 1 ? 's' : ''} atrás`
  if (minutes > 0) return `${minutes} minuto${minutes > 1 ? 's' : ''} atrás`
  return 'Agora mesmo'
}

onMounted(() => {
  loadStats()
})
</script>

<style scoped>
.card {
  border: 1px solid #dee2e6;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.card-header {
  background: #f8f9fa;
  border-bottom: 1px solid #dee2e6;
  padding: 15px 20px;
}

.card-body {
  padding: 20px;
}

.card-item {
  display: flex;
  align-items: center;
}

.card-item-icon {
  margin-right: 15px;
}

.card-icon {
  width: 50px;
  height: 50px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.card-item-title {
  flex: 1;
}

.main-content-label {
  font-size: 14px;
  color: #495057;
}

.activity-timeline {
  max-height: 400px;
  overflow-y: auto;
}

.activity-item {
  display: flex;
  align-items: flex-start;
  padding: 15px 0;
  border-bottom: 1px solid #f1f3f4;
}

.activity-item:last-child {
  border-bottom: none;
}

.activity-icon {
  margin-right: 15px;
  margin-top: 2px;
}

.activity-icon i {
  font-size: 18px;
}

.activity-content {
  flex: 1;
}

.activity-title {
  font-weight: 600;
  color: #495057;
  margin-bottom: 2px;
}

.activity-description {
  color: #6c757d;
  font-size: 14px;
  margin-bottom: 4px;
}

.activity-time {
  color: #adb5bd;
  font-size: 12px;
}

@media (max-width: 768px) {
  .card-item {
    flex-direction: column;
    text-align: center;
  }

  .card-item-icon {
    margin-right: 0;
    margin-bottom: 10px;
  }
}
</style>
