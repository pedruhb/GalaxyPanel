<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Lista de Bans</h4>
            <div class="card-options">
              <Button
                label="Novo Ban"
                icon="pi pi-ban"
                @click="showCreateDialog = true"
                class="p-button-danger p-mr-2"
              />
              <Button
                label="Limpar Expirados"
                icon="pi pi-refresh"
                @click="cleanExpired"
                :loading="cleaning"
                class="p-button-secondary"
              />
            </div>
          </div>
          <div class="card-body">
            <!-- Filtros -->
            <div class="p-mb-4">
              <div class="p-grid">
                <div class="p-col-12 p-md-4">
                  <div class="p-field">
                    <label for="filterType">Tipo</label>
                    <Dropdown
                      id="filterType"
                      v-model="filters.ban_type"
                      :options="banTypeOptions"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Todos os tipos"
                      @change="loadBans"
                      showClear
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-4">
                  <div class="p-field">
                    <label for="filterActive">Status</label>
                    <Dropdown
                      id="filterActive"
                      v-model="filters.active_only"
                      :options="statusOptions"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Todos os status"
                      @change="loadBans"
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
                      placeholder="Username, IP ou motivo..."
                      @input="debouncedSearch"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DataTable
              :value="bans"
              :loading="loading"
              paginator
              :rows="10"
              :totalRecords="totalBans"
              @page="onPage($event)"
              responsiveLayout="scroll"
              :sortField="sortField"
              :sortOrder="sortOrder"
              @sort="onSort($event)"
            >
              <Column field="username" header="Usuário" sortable>
                <template #body="slotProps">
                  <span class="font-weight-bold">{{ slotProps.data.username }}</span>
                </template>
              </Column>
              <Column field="ban_type" header="Tipo" sortable>
                <template #body="slotProps">
                  <Badge
                    :value="getBanTypeLabel(slotProps.data.ban_type)"
                    :severity="getBanTypeSeverity(slotProps.data.ban_type)"
                  />
                </template>
              </Column>
              <Column header="Identificador">
                <template #body="slotProps">
                  <div>
                    <div v-if="slotProps.data.ip_address">
                      <strong>IP:</strong> {{ slotProps.data.ip_address }}
                    </div>
                    <div v-if="slotProps.data.machine_id">
                      <strong>Máquina:</strong> {{ slotProps.data.machine_id }}
                    </div>
                    <div v-if="slotProps.data.user_id">
                      <strong>ID:</strong> {{ slotProps.data.user_id }}
                    </div>
                  </div>
                </template>
              </Column>
              <Column field="reason" header="Motivo" style="max-width: 200px;">
                <template #body="slotProps">
                  <span v-tooltip="slotProps.data.reason">{{ truncateText(slotProps.data.reason, 50) }}</span>
                </template>
              </Column>
              <Column field="moderator_name" header="Moderador" sortable />
              <Column header="Duração">
                <template #body="slotProps">
                  <span v-if="slotProps.data.duration">
                    {{ formatDuration(slotProps.data.duration) }}
                  </span>
                  <Badge v-else value="Permanente" severity="danger" />
                </template>
              </Column>
              <Column field="expires_at" header="Expira em" sortable>
                <template #body="slotProps">
                  <span v-if="slotProps.data.expires_at">
                    {{ formatDate(slotProps.data.expires_at) }}
                  </span>
                  <Badge v-else value="Nunca" severity="warning" />
                </template>
              </Column>
              <Column header="Status">
                <template #body="slotProps">
                  <Badge
                    :value="slotProps.data.is_active ? 'Ativo' : 'Expirado'"
                    :severity="slotProps.data.is_active ? 'danger' : 'success'"
                  />
                </template>
              </Column>
              <Column field="created_at" header="Criado em" sortable>
                <template #body="slotProps">
                  {{ formatDate(slotProps.data.created_at) }}
                </template>
              </Column>
              <Column header="Ações" style="width: 120px;">
                <template #body="slotProps">
                  <Button
                    v-if="slotProps.data.is_active"
                    icon="pi pi-times"
                    class="p-button-rounded p-button-warning p-mr-2"
                    @click="revokeBan(slotProps.data)"
                    v-tooltip="'Revogar ban'"
                  />
                  <Button
                    icon="pi pi-eye"
                    class="p-button-rounded p-button-info"
                    @click="viewBanDetails(slotProps.data)"
                    v-tooltip="'Ver detalhes'"
                  />
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Criar Ban -->
    <Dialog
      header="Novo Ban"
      v-model:visible="showCreateDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div class="p-fluid">
        <div class="p-field">
          <label for="ban_type">Tipo de Ban</label>
          <Dropdown
            id="ban_type"
            v-model="banForm.ban_type"
            :options="banTypeOptions"
            optionLabel="label"
            optionValue="value"
            :class="{ 'p-invalid': errors.ban_type }"
            required
          />
          <small v-if="errors.ban_type" class="p-error">{{ errors.ban_type[0] }}</small>
        </div>

        <div v-if="banForm.ban_type === 'user'" class="p-field">
          <label for="user_id">ID do Usuário</label>
          <InputNumber
            id="user_id"
            v-model="banForm.user_id"
            placeholder="Digite o ID do usuário"
            :class="{ 'p-invalid': errors.user_id }"
          />
          <small v-if="errors.user_id" class="p-error">{{ errors.user_id[0] }}</small>
        </div>

        <div v-if="banForm.ban_type === 'ip'" class="p-field">
          <label for="ip_address">Endereço IP</label>
          <InputText
            id="ip_address"
            v-model="banForm.ip_address"
            placeholder="192.168.1.1"
            :class="{ 'p-invalid': errors.ip_address }"
          />
          <small v-if="errors.ip_address" class="p-error">{{ errors.ip_address[0] }}</small>
        </div>

        <div v-if="banForm.ban_type === 'machine'" class="p-field">
          <label for="machine_id">ID da Máquina</label>
          <InputText
            id="machine_id"
            v-model="banForm.machine_id"
            placeholder="Machine ID"
            :class="{ 'p-invalid': errors.machine_id }"
          />
          <small v-if="errors.machine_id" class="p-error">{{ errors.machine_id[0] }}</small>
        </div>

        <div class="p-field">
          <label for="reason">Motivo</label>
          <Textarea
            id="reason"
            v-model="banForm.reason"
            rows="3"
            placeholder="Descreva o motivo do ban..."
            :class="{ 'p-invalid': errors.reason }"
            required
          />
          <small v-if="errors.reason" class="p-error">{{ errors.reason[0] }}</small>
        </div>

        <div class="p-field">
          <label for="duration">Duração (minutos)</label>
          <InputNumber
            id="duration"
            v-model="banForm.duration"
            placeholder="Deixe vazio para ban permanente"
            :min="1"
            :max="525600" // 1 ano em minutos
          />
          <small class="p-help">Deixe vazio para ban permanente</small>
        </div>
      </div>

      <template #footer>
        <Button
          label="Cancelar"
          icon="pi pi-times"
          class="p-button-text"
          @click="hideDialog"
        />
        <Button
          label="Aplicar Ban"
          icon="pi pi-ban"
          class="p-button-danger"
          :loading="saving"
          @click="createBan"
        />
      </template>
    </Dialog>

    <!-- Dialog Detalhes do Ban -->
    <Dialog
      header="Detalhes do Ban"
      v-model:visible="showDetailsDialog"
      modal
      :style="{ width: '700px' }"
    >
      <div v-if="selectedBan" class="ban-details">
        <div class="p-grid">
          <div class="p-col-12">
            <h6>Informações do Ban</h6>
            <div class="p-grid">
              <div class="p-col-6">
                <p><strong>Tipo:</strong>
                  <Badge
                    :value="getBanTypeLabel(selectedBan.ban_type)"
                    :severity="getBanTypeSeverity(selectedBan.ban_type)"
                    class="p-ml-2"
                  />
                </p>
                <p><strong>Status:</strong>
                  <Badge
                    :value="selectedBan.is_active ? 'Ativo' : 'Expirado'"
                    :severity="selectedBan.is_active ? 'danger' : 'success'"
                    class="p-ml-2"
                  />
                </p>
                <p><strong>Criado em:</strong> {{ formatDate(selectedBan.created_at) }}</p>
                <p v-if="selectedBan.expires_at"><strong>Expira em:</strong> {{ formatDate(selectedBan.expires_at) }}</p>
                <p v-else><strong>Duração:</strong> Permanente</p>
              </div>
              <div class="p-col-6">
                <p><strong>Moderador:</strong> {{ selectedBan.moderator_name }}</p>
                <p><strong>ID Moderador:</strong> {{ selectedBan.moderator_id }}</p>
                <p v-if="selectedBan.user_id"><strong>ID Usuário:</strong> {{ selectedBan.user_id }}</p>
                <p v-if="selectedBan.ip_address"><strong>IP:</strong> {{ selectedBan.ip_address }}</p>
                <p v-if="selectedBan.machine_id"><strong>Máquina:</strong> {{ selectedBan.machine_id }}</p>
              </div>
            </div>

            <div class="p-mt-3">
              <h6>Motivo</h6>
              <p>{{ selectedBan.reason }}</p>
            </div>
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
import InputNumber from 'primevue/inputnumber'
import Textarea from 'primevue/textarea'
import Dropdown from 'primevue/dropdown'
import Badge from 'primevue/badge'
import Toast from 'primevue/toast'

import { moderationService } from '@/services/moderationService'
import type { Ban } from '@/types'

const toast = useToast()

// Estado
const loading = ref(false)
const saving = ref(false)
const cleaning = ref(false)
const showCreateDialog = ref(false)
const showDetailsDialog = ref(false)
const selectedBan = ref<Ban | null>(null)

// Dados
const bans = ref<Ban[]>([])
const totalBans = ref(0)
const sortField = ref('created_at')
const sortOrder = ref(-1)

// Filtros
const filters = reactive({
  ban_type: null as string | null,
  active_only: null as boolean | null,
  search: ''
})

// Formulário
const banForm = reactive({
  ban_type: 'user' as 'user' | 'ip' | 'machine',
  user_id: null as number | null,
  username: '',
  ip_address: '',
  machine_id: '',
  reason: '',
  duration: null as number | null
})

const errors = reactive<Record<string, string[]>>({})

// Opções
const banTypeOptions = [
  { label: 'Usuário', value: 'user' },
  { label: 'IP', value: 'ip' },
  { label: 'Máquina', value: 'machine' }
]

const statusOptions = [
  { label: 'Ativos', value: true },
  { label: 'Expirados', value: false }
]

// Computed
const debouncedSearch = computed(() => {
  let timeout: NodeJS.Timeout
  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      loadBans()
    }, 500)
  }
})

// Métodos
const loadBans = async (page = 0) => {
  loading.value = true
  try {
    const activeOnly = filters.active_only === null ? undefined : filters.active_only
    const result = await moderationService.getBans(activeOnly, page + 1, 10)
    bans.value = result.bans
    totalBans.value = result.total
  } catch (error) {
    console.error('Erro ao carregar bans:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar lista de bans',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const onPage = (event: any) => {
  loadBans(event.page)
}

const onSort = (event: any) => {
  sortField.value = event.sortField
  sortOrder.value = event.sortOrder
  loadBans()
}

const createBan = async () => {
  saving.value = true
  errors.value = {}

  try {
    await moderationService.createBan(banForm)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Ban aplicado com sucesso',
      life: 3000
    })

    hideDialog()
    await loadBans()
  } catch (error: any) {
    console.error('Erro ao criar ban:', error)

    if (error.response?.data?.errors) {
      errors.value = error.response.data.errors
    } else {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: error.response?.data?.message || 'Erro ao aplicar ban',
        life: 3000
      })
    }
  } finally {
    saving.value = false
  }
}

const revokeBan = async (ban: Ban) => {
  try {
    await moderationService.revokeBan(ban.id)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Ban revogado com sucesso',
      life: 3000
    })

    await loadBans()
  } catch (error: any) {
    console.error('Erro ao revogar ban:', error)

    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: error.response?.data?.message || 'Erro ao revogar ban',
      life: 3000
    })
  }
}

const viewBanDetails = (ban: Ban) => {
  selectedBan.value = ban
  showDetailsDialog.value = true
}

const cleanExpired = async () => {
  cleaning.value = true
  try {
    const result = await moderationService.cleanExpired()

    toast.add({
      severity: 'success',
      summary: 'Limpeza concluída',
      detail: `${result.expired_bans} bans expirados removidos`,
      life: 3000
    })

    await loadBans()
  } catch (error: any) {
    console.error('Erro ao limpar bans expirados:', error)

    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao limpar bans expirados',
      life: 3000
    })
  } finally {
    cleaning.value = false
  }
}

const hideDialog = () => {
  showCreateDialog.value = false
  showDetailsDialog.value = false
  resetForm()
}

const resetForm = () => {
  banForm.ban_type = 'user'
  banForm.user_id = null
  banForm.username = ''
  banForm.ip_address = ''
  banForm.machine_id = ''
  banForm.reason = ''
  banForm.duration = null
  errors.value = {}
  selectedBan.value = null
}

const getBanTypeLabel = (type: string) => {
  const labels: Record<string, string> = {
    'user': 'Usuário',
    'ip': 'IP',
    'machine': 'Máquina'
  }
  return labels[type] || type
}

const getBanTypeSeverity = (type: string) => {
  const severities: Record<string, string> = {
    'user': 'danger',
    'ip': 'warning',
    'machine': 'info'
  }
  return severities[type] || 'secondary'
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) {
    return `${days} dia${days > 1 ? 's' : ''}`
  } else if (hours > 0) {
    return `${hours} hora${hours > 1 ? 's' : ''}`
  } else {
    return `${minutes} minuto${minutes > 1 ? 's' : ''}`
  }
}

const truncateText = (text: string, maxLength: number) => {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

// Inicialização
onMounted(() => {
  loadBans()
})
</script>

<style scoped>
.p-field {
  margin-bottom: 1.5rem;
}

.ban-details h6 {
  margin-bottom: 1rem;
  color: #495057;
}

.ban-details p {
  margin-bottom: 0.5rem;
}

.confirmation-content {
  display: flex;
  align-items: center;
  padding: 1rem;
}

.p-error {
  color: #dc3545;
  font-size: 0.875rem;
}

.p-help {
  color: #6c757d;
  font-size: 0.875rem;
}
</style>
