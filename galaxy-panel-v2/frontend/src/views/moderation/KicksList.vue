<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Lista de Kicks</h4>
            <div class="card-options">
              <Button
                label="Novo Kick"
                icon="pi pi-sign-out"
                @click="showCreateDialog = true"
                class="p-button-info"
              />
            </div>
          </div>
          <div class="card-body">
            <!-- Filtros -->
            <div class="p-mb-4">
              <div class="p-grid">
                <div class="p-col-12 p-md-6">
                  <div class="p-field">
                    <label for="search">Buscar</label>
                    <InputText
                      id="search"
                      v-model="filters.search"
                      placeholder="Username, moderador ou motivo..."
                      @input="debouncedSearch"
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <label for="dateFrom">De</label>
                    <Calendar
                      id="dateFrom"
                      v-model="filters.dateFrom"
                      dateFormat="dd/mm/yy"
                      placeholder="Data inicial"
                      @date-select="loadKicks"
                      showButtonBar
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <label for="dateTo">Até</label>
                    <Calendar
                      id="dateTo"
                      v-model="filters.dateTo"
                      dateFormat="dd/mm/yy"
                      placeholder="Data final"
                      @date-select="loadKicks"
                      showButtonBar
                    />
                  </div>
                </div>
              </div>
            </div>

            <DataTable
              :value="kicks"
              :loading="loading"
              paginator
              :rows="10"
              :totalRecords="totalKicks"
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
              <Column field="created_at" header="Data/Hora" sortable>
                <template #body="slotProps">
                  {{ formatDateTime(slotProps.data.created_at) }}
                </template>
              </Column>
              <Column header="Ações" style="width: 80px;">
                <template #body="slotProps">
                  <Button
                    icon="pi pi-eye"
                    class="p-button-rounded p-button-info"
                    @click="viewKickDetails(slotProps.data)"
                    v-tooltip="'Ver detalhes'"
                  />
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Criar Kick -->
    <Dialog
      header="Novo Kick"
      v-model:visible="showCreateDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div class="p-fluid">
        <div class="p-field">
          <label for="user_id">ID do Usuário</label>
          <InputNumber
            id="user_id"
            v-model="kickForm.user_id"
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
            v-model="kickForm.username"
            placeholder="Nome do usuário"
            :class="{ 'p-invalid': errors.username }"
          />
          <small v-if="errors.username" class="p-error">{{ errors.username[0] }}</small>
        </div>

        <div class="p-field">
          <label for="reason">Motivo</label>
          <Textarea
            id="reason"
            v-model="kickForm.reason"
            rows="3"
            placeholder="Descreva o motivo do kick..."
            :class="{ 'p-invalid': errors.reason }"
            required
          />
          <small v-if="errors.reason" class="p-error">{{ errors.reason[0] }}</small>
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
          label="Aplicar Kick"
          icon="pi pi-sign-out"
          class="p-button-info"
          :loading="saving"
          @click="createKick"
        />
      </template>
    </Dialog>

    <!-- Dialog Detalhes do Kick -->
    <Dialog
      header="Detalhes do Kick"
      v-model:visible="showDetailsDialog"
      modal
      :style="{ width: '500px' }"
    >
      <div v-if="selectedKick" class="kick-details">
        <div class="p-grid">
          <div class="p-col-12">
            <h6>Informações do Kick</h6>
            <p><strong>Usuário:</strong> {{ selectedKick.username }}</p>
            <p><strong>ID Usuário:</strong> {{ selectedKick.user_id }}</p>
            <p><strong>Data/Hora:</strong> {{ formatDateTime(selectedKick.created_at) }}</p>
          </div>
          <div class="p-col-12">
            <h6>Moderador</h6>
            <p><strong>Nome:</strong> {{ selectedKick.moderator_name }}</p>
            <p><strong>ID:</strong> {{ selectedKick.moderator_id }}</p>
          </div>
        </div>

        <div class="p-mt-3">
          <h6>Motivo</h6>
          <p>{{ selectedKick.reason }}</p>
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
import Calendar from 'primevue/calendar'
import Toast from 'primevue/toast'

import { moderationService } from '@/services/moderationService'
import type { Kick } from '@/types'

const toast = useToast()

// Estado
const loading = ref(false)
const saving = ref(false)
const showCreateDialog = ref(false)
const showDetailsDialog = ref(false)
const selectedKick = ref<Kick | null>(null)

// Dados
const kicks = ref<Kick[]>([])
const totalKicks = ref(0)
const sortField = ref('created_at')
const sortOrder = ref(-1)

// Filtros
const filters = reactive({
  search: '',
  dateFrom: null as Date | null,
  dateTo: null as Date | null
})

// Formulário
const kickForm = reactive({
  user_id: null as number | null,
  username: '',
  reason: ''
})

const errors = reactive<Record<string, string[]>>({})

// Computed
const debouncedSearch = computed(() => {
  let timeout: NodeJS.Timeout
  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      loadKicks()
    }, 500)
  }
})

// Métodos
const loadKicks = async (page = 0) => {
  loading.value = true
  try {
    const result = await moderationService.getKicks(page + 1, 10)
    kicks.value = result.kicks
    totalKicks.value = result.total
  } catch (error) {
    console.error('Erro ao carregar kicks:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar lista de kicks',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const onPage = (event: any) => {
  loadKicks(event.page)
}

const onSort = (event: any) => {
  sortField.value = event.sortField
  sortOrder.value = event.sortOrder
  loadKicks()
}

const createKick = async () => {
  saving.value = true
  errors.value = {}

  try {
    await moderationService.createKick(kickForm)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Kick aplicado com sucesso',
      life: 3000
    })

    hideDialog()
    await loadKicks()
  } catch (error: any) {
    console.error('Erro ao criar kick:', error)

    if (error.response?.data?.errors) {
      errors.value = error.response.data.errors
    } else {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: error.response?.data?.message || 'Erro ao aplicar kick',
        life: 3000
      })
    }
  } finally {
    saving.value = false
  }
}

const viewKickDetails = (kick: Kick) => {
  selectedKick.value = kick
  showDetailsDialog.value = true
}

const hideDialog = () => {
  showCreateDialog.value = false
  showDetailsDialog.value = false
  resetForm()
}

const resetForm = () => {
  kickForm.user_id = null
  kickForm.username = ''
  kickForm.reason = ''
  errors.value = {}
  selectedKick.value = null
}

const formatDateTime = (date: string) => {
  return new Date(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const truncateText = (text: string, maxLength: number) => {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

// Inicialização
onMounted(() => {
  loadKicks()
})
</script>

<style scoped>
.p-field {
  margin-bottom: 1.5rem;
}

.kick-details h6 {
  margin-bottom: 1rem;
  color: #495057;
}

.kick-details p {
  margin-bottom: 0.5rem;
}

.p-error {
  color: #dc3545;
  font-size: 0.875rem;
}
</style>
