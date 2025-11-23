<template>
  <!-- Row -->
  <div class="row row-sm">
    <div class="col-lg-12 mt-xl-4">
      <div class="custom-card overflow-hidden">
        <div class="p-6">
          <div class="mb-4">
            <h6 class="main-content-label mb-1">Servidores hospedados</h6>
            <p class="text-muted card-sub-title">Veja abaixo os servidores hospedados no sistema.</p>
          </div>

          <!-- Alertas de sucesso/erro -->
          <div v-if="successMessage" class="alert alert-solid-success mg-b-0" role="alert">
            <button aria-label="Close" class="close" data-dismiss="alert" type="button" @click="successMessage = ''">
              <span aria-hidden="true">&times;</span>
            </button>
            <strong>Sucesso!</strong> {{ successMessage }}
          </div>

          <div v-if="errorMessage" class="alert alert-solid-danger mg-b-0" role="alert">
            <button aria-label="Close" class="close" data-dismiss="alert" type="button" @click="errorMessage = ''">
              <span aria-hidden="true">&times;</span>
            </button>
            <strong>Erro!</strong> {{ errorMessage }}
          </div>

          <div class="table-responsive">
            <table class="table" id="example1">
              <thead>
                <tr>
                  <th>Usuário</th>
                  <th>Email cliente</th>
                  <th>URL</th>
                  <th>Porta TCP</th>
                  <th>Porta MUS</th>
                  <th>Porta Nitro</th>
                  <th>Bloqueado</th>
                  <th>Dono</th>
                  <th>Suspender</th>
                  <th>Apagar</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="server in servers" :key="server.id">
                  <td class="text-primary">{{ server.usuario }}</td>
                  <td class="text-primary">{{ server.cliente_email }}</td>
                  <td class="text-primary">{{ server.hotel_url }}</td>
                  <td class="text-primary">{{ server.porta_tcp }}</td>
                  <td class="text-primary">{{ server.porta_mus }}</td>
                  <td class="text-primary">{{ server.porta_nitro }}</td>
                  <td class="text-primary">{{ server.bloqueado }}</td>
                  <td class="text-primary">
                    <span :class="getOwnerBadgeClass(server.dono_tipo)">
                      {{ getOwnerText(server.dono_tipo) }}
                    </span>
                  </td>
                  <td class="text-primary">
                    <button
                      v-if="server.bloqueado === 'nao'"
                      @click="suspendServer(server.id)"
                      :disabled="loadingAction === server.id"
                      class="btn-action"
                    >
                      {{ loadingAction === server.id ? '...' : 'Suspender' }}
                    </button>
                    <button
                      v-else-if="server.bloqueado === 'sim'"
                      @click="activateServer(server.id)"
                      :disabled="loadingAction === server.id"
                      class="btn-action"
                    >
                      {{ loadingAction === server.id ? '...' : 'Ativar' }}
                    </button>
                  </td>
                  <td class="text-primary">
                    <button
                      @click="deleteServer(server.id)"
                      :disabled="loadingAction === server.id"
                      class="btn-action btn-danger"
                    >
                      {{ loadingAction === server.id ? '...' : 'Apagar' }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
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
  cliente_email: string
  hotel_url: string
  porta_tcp: number
  porta_mus: number
  porta_nitro: number
  bloqueado: 'sim' | 'nao'
  dono_tipo: 'admin' | 'reseller'
}

const servers = ref<Server[]>([])
const loadingAction = ref<number | null>(null)
const successMessage = ref('')
const errorMessage = ref('')

const getOwnerText = (tipo: string) => {
  return tipo === 'admin' ? 'Admin' : 'Revendedor'
}

const getOwnerBadgeClass = (tipo: string) => {
  return tipo === 'admin'
    ? 'badge badge-primary'
    : 'badge badge-info'
}

const suspendServer = async (serverId: number) => {
  if (loadingAction.value) return

  loadingAction.value = serverId
  successMessage.value = ''
  errorMessage.value = ''

  try {
    // Simulação da API - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Atualizar status local
    const server = servers.value.find(s => s.id === serverId)
    if (server) {
      server.bloqueado = 'sim'
    }

    successMessage.value = 'Servidor suspenso com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao suspender servidor.'
  } finally {
    loadingAction.value = null
  }
}

const activateServer = async (serverId: number) => {
  if (loadingAction.value) return

  loadingAction.value = serverId
  successMessage.value = ''
  errorMessage.value = ''

  try {
    // Simulação da API - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Atualizar status local
    const server = servers.value.find(s => s.id === serverId)
    if (server) {
      server.bloqueado = 'nao'
    }

    successMessage.value = 'Servidor ativado com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao ativar servidor.'
  } finally {
    loadingAction.value = null
  }
}

const deleteServer = async (serverId: number) => {
  if (!confirm('Tem certeza que deseja apagar este servidor? Esta ação não pode ser desfeita.')) {
    return
  }

  loadingAction.value = serverId
  successMessage.value = ''
  errorMessage.value = ''

  try {
    // Simulação da API - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1500))

    // Remover da lista local
    servers.value = servers.value.filter(s => s.id !== serverId)

    successMessage.value = 'Servidor apagado com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao apagar servidor.'
  } finally {
    loadingAction.value = null
  }
}

const loadServers = async () => {
  try {
    // Dados simulados - será substituído pela API real
    servers.value = [
      {
        id: 1,
        usuario: 'galaxy_admin',
        cliente_email: 'cliente1@galaxyservers.com',
        hotel_url: 'hotel1.galaxyservers.com',
        porta_tcp: 30001,
        porta_mus: 30002,
        porta_nitro: 30003,
        bloqueado: 'nao',
        dono_tipo: 'admin'
      },
      {
        id: 2,
        usuario: 'star_hotel',
        cliente_email: 'cliente2@galaxyservers.com',
        hotel_url: 'star.galaxyservers.com',
        porta_tcp: 30004,
        porta_mus: 30005,
        porta_nitro: 30006,
        bloqueado: 'sim',
        dono_tipo: 'reseller'
      },
      {
        id: 3,
        usuario: 'cosmic_retro',
        cliente_email: 'cliente3@galaxyservers.com',
        hotel_url: 'cosmic.galaxyservers.com',
        porta_tcp: 30007,
        porta_mus: 30008,
        porta_nitro: 30009,
        bloqueado: 'nao',
        dono_tipo: 'reseller'
      }
    ]
  } catch (error) {
    errorMessage.value = 'Erro ao carregar lista de servidores.'
  }
}

onMounted(() => {
  loadServers()
})
</script>
</script>

<style scoped>
.custom-card {
  @apply bg-white border-0 rounded-lg shadow-custom;
}

.overflow-hidden {
  overflow: hidden;
}

.text-primary {
  @apply text-primary-500;
}

.text-gray-600 {
  @apply text-gray-600;
}

.text-gray-700 {
  @apply text-gray-700;
}

.font-medium {
  @apply font-medium;
}

.bg-gray-100 {
  @apply bg-gray-100;
}

.px-2 {
  @apply px-2;
}

.py-1 {
  @apply py-1;
}

.rounded {
  @apply rounded;
}

.text-sm {
  @apply text-sm;
}

.text-lg {
  @apply text-lg;
}

.font-semibold {
  @apply font-semibold;
}

.text-gray-900 {
  @apply text-gray-900;
}

.mb-1 {
  @apply mb-1;
}

.mb-4 {
  @apply mb-4;
}

.p-6 {
  @apply p-6;
}

.flex {
  @apply flex;
}

.justify-between {
  @apply justify-between;
}

.items-center {
  @apply items-center;
}

.gap-2 {
  @apply gap-2;
}

.m-0 {
  @apply m-0;
}
</style>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

interface Server {
  id: number
  usuario: string
  cliente_email: string
  hotel_url: string
  porta_tcp: number
  porta_mus: number
  porta_nitro: number
  bloqueado: 'sim' | 'nao'
  dono_tipo: 'admin' | 'reseller'
}

const servers = ref<Server[]>([])
const loadingAction = ref<number | null>(null)
const successMessage = ref('')
const errorMessage = ref('')

const getOwnerText = (tipo: string) => {
  return tipo === 'admin' ? 'Admin' : 'Revendedor'
}

const getOwnerBadgeClass = (tipo: string) => {
  return tipo === 'admin'
    ? 'badge badge-primary'
    : 'badge badge-info'
}

const suspendServer = async (serverId: number) => {
  if (loadingAction.value) return

  loadingAction.value = serverId
  successMessage.value = ''
  errorMessage.value = ''

  try {
    // Simulação da API - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Atualizar status local
    const server = servers.value.find(s => s.id === serverId)
    if (server) {
      server.bloqueado = 'sim'
    }

    successMessage.value = 'Servidor suspenso com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao suspender servidor.'
  } finally {
    loadingAction.value = null
  }
}

const activateServer = async (serverId: number) => {
  if (loadingAction.value) return

  loadingAction.value = serverId
  successMessage.value = ''
  errorMessage.value = ''

  try {
    // Simulação da API - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Atualizar status local
    const server = servers.value.find(s => s.id === serverId)
    if (server) {
      server.bloqueado = 'nao'
    }

    successMessage.value = 'Servidor ativado com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao ativar servidor.'
  } finally {
    loadingAction.value = null
  }
}

const deleteServer = async (serverId: number) => {
  if (loadingAction.value) return

  if (!confirm('Tem certeza que deseja apagar este servidor? Esta ação não pode ser desfeita.')) {
    return
  }

  loadingAction.value = serverId
  successMessage.value = ''
  errorMessage.value = ''

  try {
    // Simulação da API - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1500))

    // Remover da lista local
    servers.value = servers.value.filter(s => s.id !== serverId)

    successMessage.value = 'Servidor apagado com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao apagar servidor.'
  } finally {
    loadingAction.value = null
  }
}

const loadServers = async () => {
  try {
    // Dados simulados - será substituído pela API real
    servers.value = [
      {
        id: 1,
        usuario: 'galaxy_admin',
        cliente_email: 'cliente1@galaxyservers.com',
        hotel_url: 'hotel1.galaxyservers.com',
        porta_tcp: 30001,
        porta_mus: 30002,
        porta_nitro: 30003,
        bloqueado: 'nao',
        dono_tipo: 'admin'
      },
      {
        id: 2,
        usuario: 'star_hotel',
        cliente_email: 'cliente2@galaxyservers.com',
        hotel_url: 'star.galaxyservers.com',
        porta_tcp: 30004,
        porta_mus: 30005,
        porta_nitro: 30006,
        bloqueado: 'sim',
        dono_tipo: 'reseller'
      },
      {
        id: 3,
        usuario: 'cosmic_retro',
        cliente_email: 'cliente3@galaxyservers.com',
        hotel_url: 'cosmic.galaxyservers.com',
        porta_tcp: 30007,
        porta_mus: 30008,
        porta_nitro: 30009,
        bloqueado: 'nao',
        dono_tipo: 'reseller'
      }
    ]
  } catch (error) {
    errorMessage.value = 'Erro ao carregar lista de servidores.'
  }
}

onMounted(() => {
  loadServers()
})
</script>

<style scoped>
.main-content-label {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 0.25rem;
}

.card-sub-title {
  font-size: 13px;
  color: #64748b;
  margin-bottom: 1rem;
}

.text-primary {
  color: #6259ca !important;
}

.text-muted {
  color: #6c757d;
}

.overflow-hidden {
  overflow: hidden;
}

.btn-action {
  background-color: transparent !important;
  border: none;
  padding: 0 !important;
  color: #9b92ff;
  cursor: pointer;
  box-sizing: border-box;
  font-size: 14px;
  text-decoration: underline;
}

.btn-action:hover {
  color: #6259ca;
}

.btn-action:disabled {
  color: #64748b;
  cursor: not-allowed;
  text-decoration: none;
}

.btn-danger {
  color: #dc2626 !important;
}

.btn-danger:hover {
  color: #b91c1c !important;
}

.badge {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1;
  text-align: center;
  white-space: nowrap;
  vertical-align: baseline;
  border-radius: 0.25rem;
}

.badge-primary {
  background-color: #6259ca;
  color: white;
}

.badge-info {
  background-color: #06b6d4;
  color: white;
}

.alert-solid-success {
  background: #d1fae5;
  color: #065f46;
  border: none;
}

.alert-solid-danger {
  background: #fee2e2;
  color: #dc2626;
  border: none;
}

.close {
  background: none;
  border: none;
  font-size: 1.25rem;
  line-height: 1;
  color: inherit;
  opacity: 0.8;
  cursor: pointer;
}

.close:hover {
  opacity: 1;
}
</style>
