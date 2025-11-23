<template>
  <!-- Row -->
  <div class="row row-sm">
    <div class="col-sm-12 col-lg-12 col-xl-8 mt-xl-4">
      <!-- Row -->
      <div class="row row-sm">
        <!-- Card Hotéis Ativos -->
        <div class="col-sm-12 col-md-6 col-lg-6 col-xl-4">
          <div class="card custom-card">
            <div class="card-body">
              <div class="card-item">
                <div class="card-item-icon card-icon">
                  <i class="fas fa-users" style="color: #9b92ff;"></i>
                </div>
                <div class="card-item-title mb-2">
                  <label class="main-content-label tx-13 font-weight-bold mb-1">Hotéis Ativos</label>
                </div>
                <div class="card-item-body">
                  <div class="card-item-stat">
                    <h4 class="font-weight-bold">{{ stats.ativos }}</h4>
                    <small></small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Card Hotéis Suspensos -->
        <div class="col-sm-12 col-md-6 col-lg-6 col-xl-4">
          <div class="card custom-card">
            <div class="card-body">
              <div class="card-item">
                <div class="card-item-icon card-icon">
                  <i class="fa fa-bed" style="color: #9b92ff;"></i>
                </div>
                <div class="card-item-title mb-2">
                  <label class="main-content-label tx-13 font-weight-bold mb-1">Hotéis suspensos</label>
                </div>
                <div class="card-item-body">
                  <div class="card-item-stat">
                    <h4 class="font-weight-bold">{{ stats.desativos }}</h4>
                    <small></small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Card Emblemas Hospedados -->
        <div class="col-sm-12 col-md-12 col-lg-12 col-xl-4">
          <div class="card custom-card">
            <div class="card-body">
              <div class="card-item">
                <div class="card-item-icon card-icon">
                  <i class="fa fa-smile-o" style="color: #9b92ff;"></i>
                </div>
                <div class="card-item-title mb-2">
                  <label class="main-content-label tx-13 font-weight-bold mb-1">Emblemas Hospedados</label>
                </div>
                <div class="card-item-body">
                  <div class="card-item-stat">
                    <h4 class="font-weight-bold">{{ stats.emblemas }}</h4>
                    <small></small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Últimos hotéis criados -->
      <div class="col-lg-12">
        <div class="card custom-card mg-b-20">
          <div class="card-body">
            <div class="card-header border-bottom-0 pt-0 pl-0 d-flex">
              <div>
                <label class="main-content-label mb-2 pt-1">Últimos hotéis criados</label>
                <span class="d-block tx-12 mb-3 text-muted">Veja abaixo os últimos hotéis criados.</span>
              </div>
            </div>
            <div class="table-responsive tasks">
              <table class="table card-table table-vcenter text-nowrap mb-0 border">
                <thead>
                  <tr>
                    <th class="wd-lg-10p">Usuário</th>
                    <th class="wd-lg-20p">Hotel</th>
                    <th class="wd-lg-20p">URL</th>
                    <th class="wd-lg-20p">Email cliente</th>
                    <th class="wd-lg-20p">Criação</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="hotel in recentHotels" :key="hotel.id">
                    <td class="text-primary">{{ hotel.usuario }}</td>
                    <td class="text-primary">{{ hotel.hotel_nome }}</td>
                    <td class="text-primary">{{ hotel.hotel_url }}</td>
                    <td class="text-primary">{{ hotel.cliente_email }}</td>
                    <td class="text-primary">{{ formatDate(hotel.data_criacao) }}</td>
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
      <div class="card custom-card card-dashboard-calendar pb-0">
        <label class="main-content-label mb-2 pt-1">Últimos Log's</label>
        <span class="d-block tx-12 mb-2 text-muted">Últimas interações do Painel</span>
        <table class="table table-hover m-b-0 transcations mt-2">
          <tbody>
            <tr v-for="log in recentLogs" :key="log.id">
              <td>
                <div class="d-flex align-middle ml-3">
                  <div class="d-inline-block">
                    <h6 class="mb-1">{{ log.usuario }}</h6>
                    <p class="mb-0 tx-13 text-muted">{{ truncateText(log.log, 40) }}</p>
                  </div>
                </div>
              </td>
              <td class="text-right">
                <div class="d-inline-block">
                  <p class="mb-0 tx-11 text-muted">{{ formatDate(log.data) }}</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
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
/* Estilos específicos do dashboard */
.wd-lg-10p { width: 10%; }
.wd-lg-20p { width: 20%; }

.tx-12 { font-size: 12px; }
.tx-13 { font-size: 13px; }
.tx-11 { font-size: 11px; }

.font-weight-bold { font-weight: bold; }

.text-primary { color: #6259ca !important; }

.text-muted { color: #6c757d; }

.border-bottom-0 { border-bottom: none !important; }

.pt-0 { padding-top: 0 !important; }
.pl-0 { padding-left: 0 !important; }
.pb-0 { padding-bottom: 0 !important; }

.pt-1 { padding-top: 0.25rem; }
.mb-2 { margin-bottom: 0.5rem; }
.mb-3 { margin-bottom: 0.75rem; }

.d-block { display: block; }
.d-flex { display: flex; }
.d-inline-block { display: inline-block; }

.align-middle { vertical-align: middle; }

.text-right { text-align: right; }

.ml-3 { margin-left: 0.75rem; }

.m-b-0 { margin-bottom: 0 !important; }
.mg-b-20 { margin-bottom: 20px; }

.mb-0 { margin-bottom: 0; }
.mb-1 { margin-bottom: 0.25rem; }

.mt-2 { margin-top: 0.5rem; }

.table-hover tbody tr:hover {
  background-color: rgba(98, 89, 202, 0.02);
}

.card-dashboard-calendar {
  min-height: 400px;
}

.transcations {
  border: none;
}

.transcations tr {
  border-bottom: 1px solid #f1f1f1;
}

.transcations tr:last-child {
  border-bottom: none;
}
</style>
