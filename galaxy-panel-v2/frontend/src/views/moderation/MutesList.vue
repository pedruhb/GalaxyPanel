<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Lista de Mutes</h4>
            <div class="card-options">
              <Button
                label="Novo Mute"
                icon="pi pi-volume-off"
                @click="showCreateDialog = true"
                class="p-button-warning p-mr-2"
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
                    <label for="filterActive">Status</label>
                    <Dropdown
                      id="filterActive"
                      v-model="filters.active_only"
                      :options="statusOptions"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Todos os status"
                      @change="loadMutes"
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
                      placeholder="Username ou motivo..."
                      @input="debouncedSearch"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DataTable
              :value="mutes"
              :loading="loading"
              paginator
              :rows="10"
              :totalRecords="totalMutes"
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
                    :severity="slotProps.data.is_active ? 'warning' : 'success'"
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
                    class="p-button-rounded p-button-success p-mr-2"
                    @click="revokeMute(slotProps.data)"
                    v-tooltip="'Revogar mute'"
                  />
                  <Button
                    icon="pi pi-eye"
                    class="p-button-rounded p-button-info"
                    @click="viewMuteDetails(slotProps.data)"
                    v-tooltip="'Ver detalhes'"
                  />
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Criar Mute -->
    <Dialog
      header="Novo Mute"
      v-model:visible="showCreateDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div class="p-fluid">
        <div class="p-field">
          <label for="user_id">ID do Usuário</label>
          <InputNumber
            id="user_id"
            v-model="muteForm.user_id"
            placeholder="Digite o ID do usuário"
            :class="{ 'p-invalid': errors.user_id }"
            required
          />
          <small v-if="errors.user_id" class="p-error">{{ errors.user_id[0] }}</small>
        </div>

        <div class="p-field">
          <label for="username">Username (opcional)</label>
          <InputText
            id="username"
            v-model="muteForm.username"
            placeholder="Nome do usuário"
            :class="{ 'p-invalid': errors.username }"
          />
          <small v-if="errors.username" class="p-error">{{ errors.username[0] }}</small>
        </div>

        <div class="p-field">
          <label for="reason">Motivo</label>
          <Textarea
            id="reason"
            v-model="muteForm.reason"
            rows="3"
            placeholder="Descreva o motivo do mute..."
            :class="{ 'p-invalid': errors.reason }"
            required
          />
          <small v-if="errors.reason" class="p-error">{{ errors.reason[0] }}</small>
        </div>

        <div class="p-field">
          <label for="duration">Duração (minutos)</label>
          <InputNumber
            id="duration"
            v-model="muteForm.duration"
            placeholder="Deixe vazio para mute permanente"
            :min="1"
            :max="525600" // 1 ano em minutos
          />
          <small class="p-help">Deixe vazio para mute permanente</small>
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
          label="Aplicar Mute"
          icon="pi pi-volume-off"
          class="p-button-warning"
          :loading="saving"
          @click="createMute"
        />
      </template>
    </Dialog>

    <!-- Dialog Detalhes do Mute -->
    <Dialog
      header="Detalhes do Mute"
      v-model:visible="showDetailsDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div v-if="selectedMute" class="mute-details">
        <div class="p-grid">
          <div class="p-col-6">
            <h6>Informações do Mute</h6>
            <p><strong>Usuário:</strong> {{ selectedMute.username }}</p>
            <p><strong>ID Usuário:</strong> {{ selectedMute.user_id }}</p>
            <p><strong>Status:</strong>
              <Badge
                :value="selectedMute.is_active ? 'Ativo' : 'Expirado'"
                :severity="selectedMute.is_active ? 'warning' : 'success'"
                class="p-ml-2"
              />
            </p>
            <p><strong>Criado em:</strong> {{ formatDate(selectedMute.created_at) }}</p>
            <p v-if="selectedMute.expires_at"><strong>Expira em:</strong> {{ formatDate(selectedMute.expires_at) }}</p>
            <p v-else><strong>Duração:</strong> Permanente</p>
          </div>
          <div class="p-col-6">
            <h6>Moderador</h6>
            <p><strong>Nome:</strong> {{ selectedMute.moderator_name }}</p>
            <p><strong>ID:</strong> {{ selectedMute.moderator_id }}</p>
          </div>
        </div>

        <div class="p-mt-3">
          <h6>Motivo</h6>
          <p>{{ selectedMute.reason }}</p>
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
import type { Mute } from '@/types'

const toast = useToast()

// Estado
const loading = ref(false)
const saving = ref(false)
const cleaning = ref(false)
const showCreateDialog = ref(false)
const showDetailsDialog = ref(false)
const selectedMute = ref<Mute | null>(null)

// Dados
const mutes = ref<Mute[]>([])
const totalMutes = ref(0)
const sortField = ref('created_at')
const sortOrder = ref(-1)

// Filtros
const filters = reactive({
  active_only: null as boolean | null,
  search: ''
})

// Formulário
const muteForm = reactive({
  user_id: null as number | null,
  username: '',
  reason: '',
  duration: null as number | null
})

const errors = reactive<Record<string, string[]>>({})

// Opções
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
      loadMutes()
    }, 500)
  }
})

// Métodos
const loadMutes = async (page = 0) => {
  loading.value = true
  try {
    const activeOnly = filters.active_only === null ? undefined : filters.active_only
    const result = await moderationService.getMutes(activeOnly, page + 1, 10)
    mutes.value = result.mutes
    totalMutes.value = result.total
  } catch (error) {
    console.error('Erro ao carregar mutes:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar lista de mutes',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const onPage = (event: any) => {
  loadMutes(event.page)
}

const onSort = (event: any) => {
  sortField.value = event.sortField
  sortOrder.value = event.sortOrder
  loadMutes()
}

const createMute = async () => {
  saving.value = true
  errors.value = {}

  try {
    await moderationService.createMute(muteForm)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Mute aplicado com sucesso',
      life: 3000
    })

    hideDialog()
    await loadMutes()
  } catch (error: any) {
    console.error('Erro ao criar mute:', error)

    if (error.response?.data?.errors) {
      errors.value = error.response.data.errors
    } else {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: error.response?.data?.message || 'Erro ao aplicar mute',
        life: 3000
      })
    }
  } finally {
    saving.value = false
  }
}

const revokeMute = async (mute: Mute) => {
  try {
    await moderationService.revokeMute(mute.id)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Mute revogado com sucesso',
      life: 3000
    })

    await loadMutes()
  } catch (error: any) {
    console.error('Erro ao revogar mute:', error)

    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: error.response?.data?.message || 'Erro ao revogar mute',
      life: 3000
    })
  }
}

const viewMuteDetails = (mute: Mute) => {
  selectedMute.value = mute
  showDetailsDialog.value = true
}

const cleanExpired = async () => {
  cleaning.value = true
  try {
    const result = await moderationService.cleanExpired()

    toast.add({
      severity: 'success',
      summary: 'Limpeza concluída',
      detail: `${result.expired_mutes} mutes expirados removidos`,
      life: 3000
    })

    await loadMutes()
  } catch (error: any) {
    console.error('Erro ao limpar mutes expirados:', error)

    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao limpar mutes expirados',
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
  muteForm.user_id = null
  muteForm.username = ''
  muteForm.reason = ''
  muteForm.duration = null
  errors.value = {}
  selectedMute.value = null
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
  loadMutes()
})
</script>

<style scoped>
.p-field {
  margin-bottom: 1.5rem;
}

.mute-details h6 {
  margin-bottom: 1rem;
  color: #495057;
}

.mute-details p {
  margin-bottom: 0.5rem;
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
