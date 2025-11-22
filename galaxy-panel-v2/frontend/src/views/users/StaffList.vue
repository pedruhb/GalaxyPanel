<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Lista de Staff</h4>
            <div class="card-options">
              <Button
                label="Atualizar Lista"
                icon="pi pi-refresh"
                @click="loadStaff"
                :loading="loading"
                class="p-button-secondary"
              />
            </div>
          </div>
          <div class="card-body">
            <!-- Estatísticas -->
            <div class="p-mb-4">
              <div class="p-grid">
                <div class="p-col-12 p-md-3">
                  <div class="stats-card">
                    <div class="stats-number">{{ stats.total_staff }}</div>
                    <div class="stats-label">Total de Staff</div>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="stats-card">
                    <div class="stats-number">{{ stats.online_staff }}</div>
                    <div class="stats-label">Staff Online</div>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="stats-card">
                    <div class="stats-number">{{ stats.moderators }}</div>
                    <div class="stats-label">Moderadores</div>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="stats-card">
                    <div class="stats-number">{{ stats.admins }}</div>
                    <div class="stats-label">Administradores</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Filtros -->
            <div class="p-mb-4">
              <div class="p-grid">
                <div class="p-col-12 p-md-4">
                  <div class="p-field">
                    <label for="filterOnline">Status</label>
                    <Dropdown
                      id="filterOnline"
                      v-model="filters.online_only"
                      :options="onlineOptions"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Todos"
                      @change="loadStaff"
                      showClear
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-4">
                  <div class="p-field">
                    <label for="filterRank">Rank Mínimo</label>
                    <Dropdown
                      id="filterRank"
                      v-model="filters.min_rank"
                      :options="rankFilterOptions"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Todos os ranks"
                      @change="loadStaff"
                      showClear
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-4">
                  <div class="p-field">
                    <label for="search">Buscar</label>
                    <InputText
                      id="search"
                      v-model="filters.search"
                      placeholder="Username..."
                      @input="debouncedSearch"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DataTable
              :value="staff"
              :loading="loading"
              paginator
              :rows="10"
              :totalRecords="totalStaff"
              @page="onPage($event)"
              responsiveLayout="scroll"
              :sortField="sortField"
              :sortOrder="sortOrder"
              @sort="onSort($event)"
            >
              <Column field="username" header="Username" sortable>
                <template #body="slotProps">
                  <div class="staff-info">
                    <strong>{{ slotProps.data.username }}</strong>
                    <Badge
                      :value="slotProps.data.online ? 'Online' : 'Offline'"
                      :severity="slotProps.data.online ? 'success' : 'secondary'"
                      class="p-ml-2"
                    />
                  </div>
                </template>
              </Column>
              <Column field="rank_name" header="Cargo" sortable>
                <template #body="slotProps">
                  <Badge
                    :value="slotProps.data.rank_name"
                    :severity="getRankBadgeColor(slotProps.data.rank)"
                  />
                </template>
              </Column>
              <Column field="rank" header="Rank ID" sortable style="width: 100px;">
                <template #body="slotProps">
                  {{ slotProps.data.rank }}
                </template>
              </Column>
              <Column header="Permissões" style="max-width: 200px;">
                <template #body="slotProps">
                  <div class="permissions-list">
                    <Badge
                      v-for="permission in slotProps.data.permissions.slice(0, 3)"
                      :key="permission"
                      :value="getPermissionLabel(permission)"
                      severity="info"
                      class="p-mr-1 p-mb-1"
                    />
                    <Badge
                      v-if="slotProps.data.permissions.length > 3"
                      :value="+${slotProps.data.permissions.length - 3} mais"
                      severity="secondary"
                      class="p-mr-1 p-mb-1"
                    />
                  </div>
                </template>
              </Column>
              <Column field="motto" header="Motto" style="max-width: 150px;">
                <template #body="slotProps">
                  <span v-tooltip="slotProps.data.motto">
                    {{ truncateText(slotProps.data.motto || 'Sem motto', 20) }}
                  </span>
                </template>
              </Column>
              <Column field="last_login" header="Último Login" sortable>
                <template #body="slotProps">
                  <span v-if="slotProps.data.last_login">
                    {{ formatDate(slotProps.data.last_login) }}
                  </span>
                  <Badge v-else value="Nunca" severity="warning" />
                </template>
              </Column>
              <Column header="Ações" style="width: 140px;">
                <template #body="slotProps">
                  <Button
                    icon="pi pi-eye"
                    class="p-button-rounded p-button-info p-mr-2"
                    @click="viewStaffDetails(slotProps.data)"
                    v-tooltip="'Ver detalhes'"
                  />
                  <Button
                    v-if="slotProps.data.online"
                    icon="pi pi-sign-out"
                    class="p-button-rounded p-button-danger"
                    @click="kickStaff(slotProps.data)"
                    v-tooltip="'Kick do hotel'"
                  />
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Detalhes do Staff -->
    <Dialog
      header="Detalhes do Staff"
      v-model:visible="showDetailsDialog"
      modal
      :style="{ width: '700px' }"
    >
      <div v-if="selectedStaff" class="staff-details">
        <div class="p-grid">
          <div class="p-col-12 p-md-6">
            <h6>Informações Básicas</h6>
            <p><strong>Username:</strong> {{ selectedStaff.username }}</p>
            <p><strong>ID Usuário:</strong> {{ selectedStaff.user_id }}</p>
            <p><strong>Cargo:</strong>
              <Badge
                :value="selectedStaff.rank_name"
                :severity="getRankBadgeColor(selectedStaff.rank)"
                class="p-ml-2"
              />
            </p>
            <p><strong>Rank ID:</strong> {{ selectedStaff.rank }}</p>
            <p><strong>Online:</strong>
              <Badge
                :value="selectedStaff.online ? 'Sim' : 'Não'"
                :severity="selectedStaff.online ? 'success' : 'danger'"
                class="p-ml-2"
              />
            </p>
          </div>
          <div class="p-col-12 p-md-6">
            <h6>Atividade</h6>
            <p><strong>Último Login:</strong>
              <span v-if="selectedStaff.last_login">
                {{ formatDateTime(selectedStaff.last_login) }}
              </span>
              <Badge v-else value="Nunca logou" severity="warning" />
            </p>
            <p><strong>Motto:</strong> {{ selectedStaff.motto || 'Sem motto' }}</p>
          </div>
        </div>

        <div class="p-mt-3">
          <h6>Permissões ({{ selectedStaff.permissions.length }})</h6>
          <div class="permissions-grid">
            <Badge
              v-for="permission in selectedStaff.permissions"
              :key="permission"
              :value="getPermissionLabel(permission)"
              severity="info"
              class="permission-badge"
            />
          </div>
        </div>
      </div>
    </Dialog>

    <!-- Toast para mensagens -->
    <Toast />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, computed } from 'vue'
import { useToast } from 'primevue/usetoast'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import Badge from 'primevue/badge'
import Toast from 'primevue/toast'

import { userManagementService } from '@/services/userManagementService'
import type { StaffMember } from '@/types'

const toast = useToast()

// Estado
const loading = ref(false)
const showDetailsDialog = ref(false)
const selectedStaff = ref<StaffMember | null>(null)

// Dados
const staff = ref<StaffMember[]>([])
const totalStaff = ref(0)
const sortField = ref('rank')
const sortOrder = ref(-1)
const stats = ref({
  total_staff: 0,
  online_staff: 0,
  moderators: 0,
  admins: 0
})

// Filtros
const filters = reactive({
  online_only: null as boolean | null,
  min_rank: null as number | null,
  search: ''
})

// Opções
const onlineOptions = [
  { label: 'Online', value: true },
  { label: 'Offline', value: false }
]

const rankFilterOptions = [
  { label: 'Staff (4+)', value: 4 },
  { label: 'Moderador (5+)', value: 5 },
  { label: 'Administrador (6+)', value: 6 },
  { label: 'Proprietário (7)', value: 7 }
]

// Computed
const debouncedSearch = computed(() => {
  let timeout: NodeJS.Timeout
  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      loadStaff()
    }, 500)
  }
})

// Métodos
const loadStaff = async (page = 0) => {
  loading.value = true
  try {
    const result = await userManagementService.getStaff(filters.online_only === null ? undefined : filters.online_only)
    staff.value = result

    // Calcular estatísticas
    stats.value.total_staff = result.length
    stats.value.online_staff = result.filter(s => s.online).length
    stats.value.moderators = result.filter(s => s.rank >= 5).length
    stats.value.admins = result.filter(s => s.rank >= 6).length

    totalStaff.value = result.length
  } catch (error) {
    console.error('Erro ao carregar staff:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar lista de staff',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const onPage = (event: any) => {
  loadStaff(event.page)
}

const onSort = (event: any) => {
  sortField.value = event.sortField
  sortOrder.value = event.sortOrder
  loadStaff()
}

const viewStaffDetails = (staffMember: StaffMember) => {
  selectedStaff.value = staffMember
  showDetailsDialog.value = true
}

const kickStaff = async (staffMember: StaffMember) => {
  // Implementar kick do staff do hotel
  toast.add({
    severity: 'info',
    summary: 'Funcionalidade',
    detail: 'Kick de staff será implementado em breve',
    life: 3000
  })
}

const getRankBadgeColor = (rank: number) => {
  if (rank >= 7) return 'dark'
  if (rank >= 6) return 'danger'
  if (rank >= 5) return 'warning'
  if (rank >= 4) return 'primary'
  return 'secondary'
}

const getPermissionLabel = (permission: string) => {
  const labels: Record<string, string> = {
    'user_management': 'Gerenciar Usuários',
    'room_management': 'Gerenciar Quartos',
    'moderation': 'Moderação',
    'ban_users': 'Banir Usuários',
    'kick_users': 'Kick Usuários',
    'mute_users': 'Mutar Usuários',
    'give_items': 'Dar Itens',
    'edit_furniture': 'Editar Móveis',
    'hotel_alert': 'Alert Hotel',
    'hotel_kickall': 'Kick All',
    'see_whispers': 'Ver Sussurros',
    'ignore_bans': 'Ignorar Bans',
    'room_enter_locked': 'Entrar Quartos Travados',
    'room_enter_full': 'Entrar Quartos Cheios',
    'mod_tools': 'Ferramentas Mod',
    'receive_calls_for_help': 'Receber Chamados'
  }
  return labels[permission] || permission.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const formatDateTime = (date: string) => {
  return new Date(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const truncateText = (text: string, maxLength: number) => {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

// Inicialização
onMounted(() => {
  loadStaff()
})
</script>

<style scoped>
.staff-info {
  display: flex;
  align-items: center;
}

.stats-card {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 1rem;
  text-align: center;
  border: 1px solid #e9ecef;
}

.stats-number {
  font-size: 2rem;
  font-weight: bold;
  color: #495057;
}

.stats-label {
  color: #6c757d;
  font-size: 0.875rem;
  margin-top: 0.5rem;
}

.permissions-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.permissions-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.permission-badge {
  font-size: 0.75rem;
}

.staff-details h6 {
  margin-bottom: 1rem;
  color: #495057;
}

.staff-details p {
  margin-bottom: 0.5rem;
}
</style>
