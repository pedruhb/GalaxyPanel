<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Gerenciamento de Quartos</h4>
            <div class="card-options">
              <Button
                label="Atualizar Lista"
                icon="pi pi-refresh"
                @click="loadRooms"
                :loading="loading"
                class="p-button-secondary"
              />
            </div>
          </div>
          <div class="card-body">
            <!-- Filtros -->
            <div class="p-mb-4">
              <div class="p-grid">
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <label for="filterOwner">Dono</label>
                    <InputText
                      id="filterOwner"
                      v-model="filters.owner_name"
                      placeholder="Nome do dono"
                      @input="debouncedSearch"
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <label for="filterCategory">Categoria</label>
                    <InputNumber
                      id="filterCategory"
                      v-model="filters.category"
                      placeholder="ID da categoria"
                      :min="0"
                      @input="debouncedFilter"
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <Checkbox
                      id="filterActive"
                      v-model="filters.active_only"
                      :binary="true"
                      @change="loadRooms"
                    />
                    <label for="filterActive" class="p-ml-2">Apenas ativos</label>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <label for="search">Buscar Quarto</label>
                    <InputText
                      id="search"
                      v-model="filters.search"
                      placeholder="Nome do quarto"
                      @input="debouncedSearch"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DataTable
              :value="rooms"
              :loading="loading"
              paginator
              :rows="15"
              :totalRecords="totalRooms"
              @page="onPage($event)"
              responsiveLayout="scroll"
              :sortField="sortField"
              :sortOrder="sortOrder"
              @sort="onSort($event)"
            >
              <Column field="id" header="ID" sortable style="width: 80px;" />
              <Column field="name" header="Nome" sortable style="max-width: 200px;">
                <template #body="slotProps">
                  <span v-tooltip="slotProps.data.name">{{ truncateText(slotProps.data.name, 25) }}</span>
                </template>
              </Column>
              <Column header="Dono">
                <template #body="slotProps">
                  <div>
                    <strong>{{ slotProps.data.owner_name }}</strong><br>
                    <small class="text-muted">ID: {{ slotProps.data.owner_id }}</small>
                  </div>
                </template>
              </Column>
              <Column field="description" header="Descrição" style="max-width: 150px;">
                <template #body="slotProps">
                  <span v-tooltip="slotProps.data.description">{{ truncateText(slotProps.data.description, 20) }}</span>
                </template>
              </Column>
              <Column header="Ocupação">
                <template #body="slotProps">
                  <Badge
                    :value="`${slotProps.data.users_now}/${slotProps.data.users_max}`"
                    :severity="getOccupationSeverity(slotProps.data.users_now, slotProps.data.users_max)"
                  />
                </template>
              </Column>
              <Column field="score" header="Pontuação" sortable />
              <Column field="category" header="Categoria" sortable style="width: 100px;" />
              <Column header="Propriedades">
                <template #body="slotProps">
                  <div class="properties-list">
                    <Badge v-if="slotProps.data.password" value="Privado" severity="warning" class="p-mr-1 p-mb-1" />
                    <Badge v-if="slotProps.data.allow_pets" value="Pets" severity="success" class="p-mr-1 p-mb-1" />
                    <Badge v-if="slotProps.data.allow_walkthrough" value="Walkthrough" severity="info" class="p-mr-1 p-mb-1" />
                    <Badge v-if="slotProps.data.allow_hide_walls" value="Paredes" severity="secondary" class="p-mr-1 p-mb-1" />
                  </div>
                </template>
              </Column>
              <Column field="created_at" header="Criado em" sortable>
                <template #body="slotProps">
                  {{ formatDate(slotProps.data.created_at) }}
                </template>
              </Column>
              <Column header="Ações" style="width: 200px;">
                <template #body="slotProps">
                  <Button
                    icon="pi pi-eye"
                    class="p-button-rounded p-button-info p-mr-2"
                    @click="viewRoom(slotProps.data)"
                    v-tooltip="'Ver detalhes'"
                  />
                  <Button
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-mr-2"
                    @click="editRoom(slotProps.data)"
                    v-tooltip="'Editar quarto'"
                  />
                  <Button
                    v-if="slotProps.data.users_now > 0"
                    icon="pi pi-sign-out"
                    class="p-button-rounded p-button-danger p-mr-2"
                    @click="kickAllFromRoom(slotProps.data)"
                    v-tooltip="'Kick todos'"
                  />
                  <Button
                    icon="pi pi-ban"
                    class="p-button-rounded p-button-dark"
                    @click="banRoom(slotProps.data)"
                    v-tooltip="'Banir quarto'"
                  />
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Ver Quarto -->
    <Dialog
      header="Detalhes do Quarto"
      v-model:visible="showViewDialog"
      modal
      :style="{ width: '700px' }"
    >
      <div v-if="selectedRoom" class="room-details">
        <div class="p-grid">
          <div class="p-col-12 p-md-6">
            <h6>Informações Básicas</h6>
            <p><strong>ID:</strong> {{ selectedRoom.id }}</p>
            <p><strong>Nome:</strong> {{ selectedRoom.name }}</p>
            <p><strong>Modelo:</strong> {{ selectedRoom.model }}</p>
            <p><strong>Categoria:</strong> {{ selectedRoom.category }}</p>
            <p><strong>Pontuação:</strong> {{ selectedRoom.score }}</p>
          </div>
          <div class="p-col-12 p-md-6">
            <h6>Configurações</h6>
            <p><strong>Ocupação:</strong> {{ selectedRoom.users_now }}/{{ selectedRoom.users_max }}</p>
            <p><strong>Privado:</strong>
              <Badge
                :value="selectedRoom.password ? 'Sim' : 'Não'"
                :severity="selectedRoom.password ? 'warning' : 'success'"
                class="p-ml-2"
              />
            </p>
            <p><strong>Espessura Paredes:</strong> {{ selectedRoom.wall_thickness }}</p>
            <p><strong>Espessura Piso:</strong> {{ selectedRoom.floor_thickness }}</p>
            <p><strong>Criado em:</strong> {{ formatDateTime(selectedRoom.created_at) }}</p>
          </div>
        </div>

        <div class="p-mt-3">
          <h6>Propriedades do Quarto</h6>
          <div class="properties-grid">
            <div class="property-item">
              <Badge :value="selectedRoom.allow_pets ? 'Pets Permitidos' : 'Pets Bloqueados'" :severity="selectedRoom.allow_pets ? 'success' : 'danger'" />
            </div>
            <div class="property-item">
              <Badge :value="selectedRoom.allow_pets_eat ? 'Pets Podem Comer' : 'Pets Não Comem'" :severity="selectedRoom.allow_pets_eat ? 'success' : 'secondary'" />
            </div>
            <div class="property-item">
              <Badge :value="selectedRoom.allow_walkthrough ? 'Walkthrough' : 'Sem Walkthrough'" :severity="selectedRoom.allow_walkthrough ? 'info' : 'secondary'" />
            </div>
            <div class="property-item">
              <Badge :value="selectedRoom.allow_hide_walls ? 'Paredes Ocultáveis' : 'Paredes Visíveis'" :severity="selectedRoom.allow_hide_walls ? 'primary' : 'secondary'" />
            </div>
          </div>
        </div>

        <div class="p-mt-3">
          <h6>Configurações de Chat</h6>
          <div class="chat-settings">
            <p><strong>Modo:</strong> {{ getChatModeLabel(selectedRoom.chat_mode) }}</p>
            <p><strong>Velocidade:</strong> {{ selectedRoom.chat_speed }}</p>
            <p><strong>Peso:</strong> {{ selectedRoom.chat_weight }}</p>
            <p><strong>Distância de Audição:</strong> {{ selectedRoom.chat_hearing_distance }}</p>
            <p><strong>Proteção:</strong> {{ selectedRoom.chat_protection }}</p>
          </div>
        </div>
      </div>
    </Dialog>

    <!-- Dialog Editar Quarto -->
    <Dialog
      header="Editar Quarto"
      v-model:visible="showEditDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div v-if="editingRoom" class="p-fluid">
        <div class="p-field">
          <label for="name">Nome do Quarto</label>
          <InputText
            id="name"
            v-model="editForm.name"
            :class="{ 'p-invalid': errors.name }"
            required
          />
          <small v-if="errors.name" class="p-error">{{ errors.name[0] }}</small>
        </div>

        <div class="p-field">
          <label for="description">Descrição</label>
          <Textarea
            id="description"
            v-model="editForm.description"
            rows="3"
          />
        </div>

        <div class="p-grid">
          <div class="p-col-6">
            <div class="p-field">
              <label for="users_max">Máximo de Usuários</label>
              <InputNumber
                id="users_max"
                v-model="editForm.users_max"
                :min="1"
                :max="500"
                :class="{ 'p-invalid': errors.users_max }"
              />
              <small v-if="errors.users_max" class="p-error">{{ errors.users_max[0] }}</small>
            </div>
          </div>
          <div class="p-col-6">
            <div class="p-field">
              <label for="password">Senha (opcional)</label>
              <InputText
                id="password"
                v-model="editForm.password"
                placeholder="Deixe vazio para público"
              />
            </div>
          </div>
        </div>

        <div class="p-field">
          <label>Propriedades</label>
          <div class="p-grid">
            <div class="p-col-12 p-md-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="allow_pets"
                  v-model="editForm.allow_pets"
                  :binary="true"
                />
                <label for="allow_pets">Permitir Pets</label>
              </div>
            </div>
            <div class="p-col-12 p-md-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="allow_pets_eat"
                  v-model="editForm.allow_pets_eat"
                  :binary="true"
                />
                <label for="allow_pets_eat">Pets Podem Comer</label>
              </div>
            </div>
            <div class="p-col-12 p-md-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="allow_walkthrough"
                  v-model="editForm.allow_walkthrough"
                  :binary="true"
                />
                <label for="allow_walkthrough">Walkthrough</label>
              </div>
            </div>
            <div class="p-col-12 p-md-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="allow_hide_walls"
                  v-model="editForm.allow_hide_walls"
                  :binary="true"
                />
                <label for="allow_hide_walls">Ocultar Paredes</label>
              </div>
            </div>
          </div>
        </div>

        <div class="p-field">
          <label>Configurações de Chat</label>
          <div class="p-grid">
            <div class="p-col-6">
              <div class="p-field">
                <label for="chat_mode">Modo</label>
                <Dropdown
                  id="chat_mode"
                  v-model="editForm.chat_mode"
                  :options="chatModeOptions"
                  optionLabel="label"
                  optionValue="value"
                />
              </div>
            </div>
            <div class="p-col-3">
              <div class="p-field">
                <label for="chat_speed">Velocidade</label>
                <InputNumber
                  id="chat_speed"
                  v-model="editForm.chat_speed"
                  :min="1"
                  :max="100"
                />
              </div>
            </div>
            <div class="p-col-3">
              <div class="p-field">
                <label for="chat_hearing_distance">Distância</label>
                <InputNumber
                  id="chat_hearing_distance"
                  v-model="editForm.chat_hearing_distance"
                  :min="1"
                  :max="100"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <Button
          label="Cancelar"
          icon="pi pi-times"
          class="p-button-text"
          @click="showEditDialog = false"
        />
        <Button
          label="Salvar"
          icon="pi pi-check"
          :loading="saving"
          @click="saveRoom"
        />
      </template>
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
import Checkbox from 'primevue/checkbox'
import Badge from 'primevue/badge'
import Toast from 'primevue/toast'

import { userManagementService } from '@/services/userManagementService'
import type { Room } from '@/types'

const toast = useToast()

// Estado
const loading = ref(false)
const saving = ref(false)
const showViewDialog = ref(false)
const showEditDialog = ref(false)
const selectedRoom = ref<Room | null>(null)
const editingRoom = ref<Room | null>(null)

// Dados
const rooms = ref<Room[]>([])
const totalRooms = ref(0)
const sortField = ref('created_at')
const sortOrder = ref(-1)

// Filtros
const filters = reactive({
  owner_name: '',
  category: null as number | null,
  active_only: true,
  search: ''
})

// Formulário
const editForm = reactive({
  name: '',
  description: '',
  users_max: 25,
  password: '',
  allow_pets: true,
  allow_pets_eat: false,
  allow_walkthrough: false,
  allow_hide_walls: false,
  chat_mode: 0,
  chat_speed: 20,
  chat_hearing_distance: 14
})

const errors = reactive<Record<string, string[]>>({})

// Opções
const chatModeOptions = [
  { label: 'Livre', value: 0 },
  { label: 'Apenas Emojis', value: 1 },
  { label: 'Muted', value: 2 }
]

// Computed
const debouncedSearch = computed(() => {
  let timeout: NodeJS.Timeout
  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      loadRooms()
    }, 500)
  }
})

const debouncedFilter = computed(() => {
  let timeout: NodeJS.Timeout
  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      loadRooms()
    }, 300)
  }
})

// Métodos
const loadRooms = async (page = 0) => {
  loading.value = true
  try {
    const result = await userManagementService.getRooms({
      owner_id: undefined,
      category: filters.category || undefined,
      search: filters.search || undefined,
      page: page + 1,
      limit: 15
    })

    rooms.value = result.rooms
    totalRooms.value = result.total
  } catch (error) {
    console.error('Erro ao carregar quartos:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar lista de quartos',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const onPage = (event: any) => {
  loadRooms(event.page)
}

const onSort = (event: any) => {
  sortField.value = event.sortField
  sortOrder.value = event.sortOrder
  loadRooms()
}

const viewRoom = (room: Room) => {
  selectedRoom.value = room
  showViewDialog.value = true
}

const editRoom = (room: Room) => {
  editingRoom.value = room
  editForm.name = room.name
  editForm.description = room.description
  editForm.users_max = room.users_max
  editForm.password = room.password || ''
  editForm.allow_pets = room.allow_pets
  editForm.allow_pets_eat = room.allow_pets_eat
  editForm.allow_walkthrough = room.allow_walkthrough
  editForm.allow_hide_walls = room.allow_hide_walls
  editForm.chat_mode = room.chat_mode
  editForm.chat_speed = room.chat_speed
  editForm.chat_hearing_distance = room.chat_hearing_distance
  errors.value = {}
  showEditDialog.value = true
}

const saveRoom = async () => {
  if (!editingRoom.value) return

  saving.value = true
  errors.value = {}

  try {
    await userManagementService.updateRoom(editingRoom.value.id, editForm)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Quarto atualizado com sucesso',
      life: 3000
    })

    showEditDialog.value = false
    await loadRooms()
  } catch (error: any) {
    console.error('Erro ao salvar quarto:', error)

    if (error.response?.data?.errors) {
      errors.value = error.response.data.errors
    } else {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: error.response?.data?.message || 'Erro ao atualizar quarto',
        life: 3000
      })
    }
  } finally {
    saving.value = false
  }
}

const kickAllFromRoom = async (room: Room) => {
  // Implementar kick de todos os usuários do quarto
  toast.add({
    severity: 'info',
    summary: 'Funcionalidade',
    detail: 'Kick em lote será implementado em breve',
    life: 3000
  })
}

const banRoom = async (room: Room) => {
  // Implementar ban do quarto
  toast.add({
    severity: 'info',
    summary: 'Funcionalidade',
    detail: 'Ban de quarto será implementado em breve',
    life: 3000
  })
}

const getOccupationSeverity = (current: number, max: number) => {
  const percentage = (current / max) * 100
  if (percentage >= 100) return 'danger'
  if (percentage >= 80) return 'warning'
  return 'success'
}

const getChatModeLabel = (mode: number) => {
  const modes = ['Livre', 'Apenas Emojis', 'Muted']
  return modes[mode] || `Modo ${mode}`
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
  loadRooms()
})
</script>

<style scoped>
.p-field {
  margin-bottom: 1.5rem;
}

.properties-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.room-details h6 {
  margin-bottom: 1rem;
  color: #495057;
}

.room-details p {
  margin-bottom: 0.5rem;
}

.properties-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.property-item {
  margin-bottom: 0.5rem;
}

.chat-settings p {
  margin-bottom: 0.25rem;
  font-size: 0.9rem;
}

.p-error {
  color: #dc3545;
  font-size: 0.875rem;
}

.text-muted {
  color: #6c757d;
}
</style>
