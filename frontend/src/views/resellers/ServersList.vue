<template>
  <!-- Galaxy Modal para confirmações -->
  <GalaxyModal
    :is-open="modal.isOpen"
    :title="modal.title"
    :message="modal.message"
    :type="modal.type"
    :show-cancel="modal.showCancel"
    @close="closeConfirmModal"
    @confirm="handleModalConfirm"
    @cancel="closeConfirmModal"
  />

  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-server mr-2"></i>
        Meus Servidores
      </h1>
      <p class="dashboard-subtitle">Gerencie os servidores dos seus clientes</p>
    </div>

    <!-- Card de Servidores -->
    <div class="card-wrapper">
      <div class="galaxy-card">
        <div class="card-glow"></div>
        <div class="card-body">
          <div class="card-header-galaxy">
            <div class="action-header">
              <div class="action-icon">
                <i class="fas fa-server"></i>
              </div>
              <div class="action-info">
                <h3 class="action-title">Servidores Hospedados</h3>
                <p class="action-description">Gerencie os servidores dos seus clientes</p>
              </div>
            </div>
          </div>

          <!-- Filtros -->
          <div class="filters-section">
            <div class="search-input-wrapper">
              <input
                v-model="filters.search"
                type="text"
                class="search-input"
                placeholder="Buscar por cliente, hotel ou URL..."
                @input="applyFilters"
              >
              <i class="fas fa-search search-icon"></i>
            </div>
          </div>

          <!-- Tabela de Servidores -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Hotel</th>
                    <th>URL</th>
                    <th>Status</th>
                    <th>Plano</th>
                    <th>Data Criação</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="filteredServers.length === 0">
                    <td colspan="7" class="text-center empty-state">
                      <i class="fas fa-inbox"></i>
                      <p>{{ servers.length === 0 ? 'Nenhum servidor criado ainda' : 'Nenhum servidor encontrado com os filtros aplicados' }}</p>
                    </td>
                  </tr>
                  <tr v-for="server in filteredServers" :key="server.id" v-else>
                    <td class="text-white">{{ server.cliente }}</td>
                    <td class="text-white">{{ server.hotel_nome }}</td>
                    <td class="text-white">{{ server.hotel_url }}</td>
                    <td>
                      <span :class="getStatusBadgeClass(server.status)">
                        {{ server.status === 'ativo' ? 'Ativo' : 'Suspenso' }}
                      </span>
                    </td>
                    <td class="text-white">{{ server.plano }}</td>
                    <td class="text-white">{{ formatDate(server.data_criacao) }}</td>
                    <td>
                      <div class="action-buttons">
                        <button
                          class="btn btn-sm btn-primary"
                          title="Acessar conta do cliente"
                          @click="accessClientAccount(server)"
                        >
                          <i class="fas fa-sign-in-alt"></i>
                          Acessar
                        </button>
                        <button
                          class="btn btn-sm btn-warning"
                          title="Editar Servidor"
                          @click="editServer(server.id)"
                        >
                          <i class="fas fa-edit"></i>
                          Editar
                        </button>
                        <button
                          @click="confirmDeleteServer(server.id)"
                          class="btn btn-sm btn-danger"
                          title="Excluir Servidor"
                        >
                          <i class="fas fa-trash"></i>
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

const router = useRouter()
const { success, error } = useToast()

// Tipos
interface Server {
  id: number
  cliente: string
  hotel_nome: string
  hotel_url: string
  status: 'ativo' | 'suspenso'
  plano: string
  data_criacao: number
}

// Dados reativos
const servers = ref<Server[]>([])
const filteredServers = ref<Server[]>([])
const filters = ref({
  search: ''
})

const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'confirm' as 'confirm' | 'success' | 'error' | 'warning',
  showCancel: true
})

let serverToDelete = ref<number | null>(null)

// Funções
const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleDateString('pt-BR')
}

const getStatusBadgeClass = (status: string) => {
  return status === 'ativo'
    ? 'badge badge-success'
    : 'badge badge-danger'
}

const applyFilters = () => {
  const searchTerm = filters.value.search.toLowerCase()
  filteredServers.value = servers.value.filter(server =>
    server.cliente.toLowerCase().includes(searchTerm) ||
    server.hotel_nome.toLowerCase().includes(searchTerm) ||
    server.hotel_url.toLowerCase().includes(searchTerm)
  )
}

const accessClientAccount = async (server: any) => {
  try {
    // Simular login na conta do cliente
    // Aqui seria feita uma chamada para a API para obter token de acesso
    success(`Acessando conta do cliente: ${server.cliente_nome}`)

    // Simular delay de processamento
    await new Promise(resolve => setTimeout(resolve, 1500))

    // Redirecionar para o dashboard do cliente
    router.push('/dashboard')

  } catch (error) {
    error('Erro ao acessar conta do cliente')
  }
}

const editServer = (serverId: number) => {
  router.push(`/resellers/servers/${serverId}/edit`)
}

const confirmDeleteServer = (serverId: number) => {
  const server = servers.value.find(s => s.id === serverId)
  if (server) {
    serverToDelete.value = serverId
    modal.value = {
      isOpen: true,
      title: 'Confirmar Exclusão',
      message: `Tem certeza que deseja excluir o servidor "${server.hotel_nome}"? Esta ação não pode ser desfeita.`,
      type: 'confirm',
      showCancel: true
    }
  }
}

const closeConfirmModal = () => {
  modal.value.isOpen = false
  serverToDelete.value = null
}

const handleModalConfirm = async () => {
  if (serverToDelete.value) {
    try {
      // Simulação da exclusão
      await new Promise(resolve => setTimeout(resolve, 1000))
      servers.value = servers.value.filter(s => s.id !== serverToDelete.value)
      filteredServers.value = filteredServers.value.filter(s => s.id !== serverToDelete.value)

      success('Servidor excluído com sucesso!')
      closeConfirmModal()
    } catch (err) {
      error('Erro ao excluir servidor')
    }
  }
}

// Dados simulados
const loadServers = async () => {
  try {
    const params = new URLSearchParams({
      page: '1',
      limit: '50',
      sort_by: 'created_at',
      sort_order: 'desc'
    })

    const response = await axios.get(`/servers?${params.toString()}`)

    if (response.data.success) {
      servers.value = response.data.data.servers
        .filter((server: any) => server.reseller_id === currentUser?.resellerId)
        .map((server: any) => ({
          id: server.id,
          cliente: server.client_email,
          hotel_nome: server.hotel_name,
          hotel_url: server.hotel_url,
          status: server.status === 'active' ? 'ativo' : 'suspenso',
          plano: server.plan?.name || 'N/A',
          data_criacao: new Date(server.created_at).getTime()
        }))
    } else {
      // Fallback para dados mock em caso de erro
      servers.value = []
    }
  } catch (error) {
    console.error('Erro ao carregar servidores:', error)
    // Fallback para dados mock em caso de erro
    servers.value = []
  }
}

onMounted(async () => {
  await loadServers()
})
    {
      id: 3,
      cliente: 'Pedro Oliveira',
      hotel_nome: 'Star Hotel',
      hotel_url: 'star-hotel.com',
      status: 'suspenso',
      plano: 'Premium',
      data_criacao: Date.now() - 259200000
    },
    {
      id: 4,
      cliente: 'Ana Costa',
      hotel_nome: 'Luxury Palace',
      hotel_url: 'luxury-palace.com',
      status: 'ativo',
      plano: 'Enterprise',
      data_criacao: Date.now() - 345600000
    }
  ]

  filteredServers.value = [...servers.value]
})
</script>

<style scoped>
/* Badges */
.badge {
  display: inline-block;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
}

.badge-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
}

.badge-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

/* Ações */
.action-buttons {
  display: flex;
  gap: 8px;
}

/* Dashboard Header */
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

/* Responsividade */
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

@media (max-width: 768px) {
  .action-buttons {
    flex-direction: column;
    gap: 4px;
  }

  .btn {
    width: 100%;
    justify-content: center;
  }
}
</style>