<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Gerenciamento de Usuários</h4>
            <div class="card-options">
              <Button
                label="Atualizar Lista"
                icon="pi pi-refresh"
                @click="loadUsers"
                :loading="loading"
                class="p-button-secondary"
              />
            </div>
          </div>
          <div class="card-body">
            <!-- Filtros -->
            <div class="p-mb-4">
              <div class="p-grid">
                <div class="p-col-12 p-md-2">
                  <div class="p-field">
                    <label for="filterOnline">Status</label>
                    <Dropdown
                      id="filterOnline"
                      v-model="filters.online"
                      :options="onlineOptions"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Todos"
                      @change="loadUsers"
                      showClear
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-2">
                  <div class="p-field">
                    <label for="filterRank">Rank Min</label>
                    <InputNumber
                      id="filterRank"
                      v-model="filters.rank_min"
                      placeholder="0"
                      :min="0"
                      :max="7"
                      @input="debouncedFilter"
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-2">
                  <div class="p-field">
                    <label for="filterCredits">Créditos Min</label>
                    <InputNumber
                      id="filterCredits"
                      v-model="filters.credits_min"
                      placeholder="0"
                      :min="0"
                      @input="debouncedFilter"
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <label for="search">Buscar</label>
                    <InputText
                      id="search"
                      v-model="filters.search"
                      placeholder="Username, ID ou IP..."
                      @input="debouncedSearch"
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <label for="quickAction">Ação Rápida</label>
                    <Dropdown
                      id="quickAction"
                      v-model="selectedQuickAction"
                      :options="quickActionOptions"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Selecione uma ação"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DataTable
              :value="users"
              :loading="loading"
              paginator
              :rows="15"
              :totalRecords="totalUsers"
              @page="onPage($event)"
              responsiveLayout="scroll"
              :sortField="sortField"
              :sortOrder="sortOrder"
              @sort="onSort($event)"
              selectionMode="multiple"
              v-model:selection="selectedUsers"
              dataKey="id"
            >
              <Column selectionMode="multiple" headerStyle="width: 3rem"></Column>
              <Column field="id" header="ID" sortable style="width: 80px;"></Column>
              <Column field="username" header="Username" sortable>
                <template #body="slotProps">
                  <div class="user-info">
                    <strong>{{ slotProps.data.username }}</strong>
                    <Badge
                      :value="slotProps.data.online ? 'Online' : 'Offline'"
                      :severity="slotProps.data.online ? 'success' : 'secondary'"
                      class="p-ml-2"
                    />
                  </div>
                </template>
              </Column>
              <Column field="rank" header="Rank" sortable style="width: 100px;">
                <template #body="slotProps">
                  <Badge
                    :value="getRankLabel(slotProps.data.rank)"
                    :severity="getRankColor(slotProps.data.rank)"
                  />
                </template>
              </Column>
              <Column field="credits" header="Créditos" sortable>
                <template #body="slotProps">
                  {{ slotProps.data.credits.toLocaleString() }}
                </template>
              </Column>
              <Column field="diamonds" header="Diamantes" sortable>
                <template #body="slotProps">
                  {{ slotProps.data.diamonds.toLocaleString() }}
                </template>
              </Column>
              <Column field="ducket" header="Duckets" sortable>
                <template #body="slotProps">
                  {{ slotProps.data.duckets.toLocaleString() }}
                </template>
              </Column>
              <Column field="last_online" header="Último Login" sortable>
                <template #body="slotProps">
                  <span v-if="slotProps.data.last_online">
                    {{ formatDate(slotProps.data.last_online) }}
                  </span>
                  <Badge v-else value="Nunca" severity="warning" />
                </template>
              </Column>
              <Column header="Ações" style="width: 180px;">
                <template #body="slotProps">
                  <Button
                    icon="pi pi-eye"
                    class="p-button-rounded p-button-info p-mr-2"
                    @click="viewUser(slotProps.data)"
                    v-tooltip="'Ver detalhes'"
                  />
                  <Button
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-mr-2"
                    @click="editUser(slotProps.data)"
                    v-tooltip="'Editar'"
                  />
                  <Button
                    icon="pi pi-gift"
                    class="p-button-rounded p-button-success"
                    @click="giveItem(slotProps.data)"
                    v-tooltip="'Dar item'"
                  />
                </template>
              </Column>
            </DataTable>

            <!-- Ações em lote -->
            <div v-if="selectedUsers.length > 0" class="p-mt-3 p-d-flex p-jc-between p-ai-center">
              <div>
                <strong>{{ selectedUsers.length }} usuário(s) selecionado(s)</strong>
              </div>
              <div>
                <Button
                  v-if="selectedQuickAction"
                  :label="`Aplicar: ${getQuickActionLabel(selectedQuickAction)}`"
                  :icon="getQuickActionIcon(selectedQuickAction)"
                  :class="getQuickActionClass(selectedQuickAction)"
                  @click="applyBulkAction"
                  :loading="bulkProcessing"
                />
                <Button
                  label="Limpar Seleção"
                  icon="pi pi-times"
                  class="p-button-text p-ml-2"
                  @click="selectedUsers = []"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Ver Usuário -->
    <Dialog
      header="Detalhes do Usuário"
      v-model:visible="showViewDialog"
      modal
      :style="{ width: '800px' }"
    >
      <div v-if="selectedUser" class="user-details">
        <div class="p-grid">
          <div class="p-col-12 p-md-6">
            <h6>Informações Básicas</h6>
            <p><strong>ID:</strong> {{ selectedUser.id }}</p>
            <p><strong>Username:</strong> {{ selectedUser.username }}</p>
            <p><strong>Figure:</strong> {{ selectedUser.figure || 'N/A' }}</p>
            <p><strong>Gênero:</strong> {{ selectedUser.gender === 'M' ? 'Masculino' : 'Feminino' }}</p>
            <p><strong>Motto:</strong> {{ selectedUser.motto }}</p>
          </div>
          <div class="p-col-12 p-md-6">
            <h6>Status e Conexão</h6>
            <p><strong>Online:</strong>
              <Badge
                :value="selectedUser.online ? 'Sim' : 'Não'"
                :severity="selectedUser.online ? 'success' : 'danger'"
                class="p-ml-2"
              />
            </p>
            <p><strong>Rank:</strong>
              <Badge
                :value="getRankLabel(selectedUser.rank)"
                :severity="getRankColor(selectedUser.rank)"
                class="p-ml-2"
              />
            </p>
            <p><strong>IP Atual:</strong> {{ selectedUser.ip_current || 'N/A' }}</p>
            <p><strong>IP Registrado:</strong> {{ selectedUser.ip_registered }}</p>
            <p><strong>Criado em:</strong> {{ formatDate(selectedUser.created_at) }}</p>
          </div>
        </div>

        <div class="p-mt-3">
          <h6>Economia</h6>
          <div class="p-grid">
            <div class="p-col-4">
              <div class="currency-card">
                <div class="currency-amount">{{ selectedUser.credits.toLocaleString() }}</div>
                <div class="currency-label">Créditos</div>
              </div>
            </div>
            <div class="p-col-4">
              <div class="currency-card">
                <div class="currency-amount">{{ selectedUser.diamonds.toLocaleString() }}</div>
                <div class="currency-label">Diamantes</div>
              </div>
            </div>
            <div class="p-col-4">
              <div class="currency-card">
                <div class="currency-amount">{{ selectedUser.duckets.toLocaleString() }}</div>
                <div class="currency-label">Duckets</div>
              </div>
            </div>
          </div>
        </div>

        <div class="p-mt-3">
          <h6>Inventário</h6>
          <Button
            label="Ver Inventário Completo"
            icon="pi pi-list"
            @click="viewInventory(selectedUser)"
            class="p-button-info"
          />
        </div>
      </div>
    </Dialog>

    <!-- Dialog Editar Usuário -->
    <Dialog
      header="Editar Usuário"
      v-model:visible="showEditDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div v-if="editingUser" class="p-fluid">
        <div class="p-field">
          <label for="motto">Motto</label>
          <Textarea
            id="motto"
            v-model="editForm.motto"
            rows="2"
            placeholder="Digite o motto do usuário"
          />
        </div>

        <div class="p-grid">
          <div class="p-col-6">
            <div class="p-field">
              <label for="credits">Créditos</label>
              <InputNumber
                id="credits"
                v-model="editForm.credits"
                :min="0"
                :max="999999999"
              />
            </div>
          </div>
          <div class="p-col-6">
            <div class="p-field">
              <label for="diamonds">Diamantes</label>
              <InputNumber
                id="diamonds"
                v-model="editForm.diamonds"
                :min="0"
                :max="999999999"
              />
            </div>
          </div>
        </div>

        <div class="p-grid">
          <div class="p-col-6">
            <div class="p-field">
              <label for="duckets">Duckets</label>
              <InputNumber
                id="duckets"
                v-model="editForm.duckets"
                :min="0"
                :max="999999999"
              />
            </div>
          </div>
          <div class="p-col-6">
            <div class="p-field">
              <label for="rank">Rank</label>
              <Dropdown
                id="rank"
                v-model="editForm.rank"
                :options="rankOptions"
                optionLabel="label"
                optionValue="value"
              />
            </div>
          </div>
        </div>

        <div class="p-field">
          <label for="home_room">Quarto Inicial (ID)</label>
          <InputNumber
            id="home_room"
            v-model="editForm.home_room"
            placeholder="ID do quarto inicial"
          />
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
          @click="saveUser"
        />
      </template>
    </Dialog>

    <!-- Dialog Dar Item -->
    <Dialog
      header="Dar Item ao Usuário"
      v-model:visible="showGiveItemDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div v-if="givingToUser" class="p-fluid">
        <div class="p-field">
          <label for="item_id">ID do Item</label>
          <InputNumber
            id="item_id"
            v-model="itemForm.item_id"
            placeholder="Digite o ID do item"
            :class="{ 'p-invalid': itemErrors.item_id }"
            required
          />
          <small v-if="itemErrors.item_id" class="p-error">{{ itemErrors.item_id[0] }}</small>
        </div>

        <div class="p-field">
          <label for="item_name">Nome do Item</label>
          <InputText
            id="item_name"
            v-model="itemForm.item_name"
            placeholder="Nome do item (opcional)"
          />
        </div>

        <div class="p-field">
          <label for="type">Tipo</label>
          <Dropdown
            id="type"
            v-model="itemForm.type"
            :options="itemTypeOptions"
            optionLabel="label"
            optionValue="value"
            :class="{ 'p-invalid': itemErrors.type }"
            required
          />
          <small v-if="itemErrors.type" class="p-error">{{ itemErrors.type[0] }}</small>
        </div>

        <div class="p-field">
          <label for="amount">Quantidade</label>
          <InputNumber
            id="amount"
            v-model="itemForm.amount"
            :min="1"
            :max="999"
            :class="{ 'p-invalid': itemErrors.amount }"
            required
          />
          <small v-if="itemErrors.amount" class="p-error">{{ itemErrors.amount[0] }}</small>
        </div>
      </div>

      <template #footer>
        <Button
          label="Cancelar"
          icon="pi pi-times"
          class="p-button-text"
          @click="showGiveItemDialog = false"
        />
        <Button
          label="Dar Item"
          icon="pi pi-gift"
          class="p-button-success"
          :loading="giving"
          @click="confirmGiveItem"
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
import Badge from 'primevue/badge'
import Toast from 'primevue/toast'

import { userManagementService } from '@/services/userManagementService'
import type { HotelUser } from '@/types'

const toast = useToast()

// Estado
const loading = ref(false)
const saving = ref(false)
const giving = ref(false)
const bulkProcessing = ref(false)
const showViewDialog = ref(false)
const showEditDialog = ref(false)
const showGiveItemDialog = ref(false)
const selectedUser = ref<HotelUser | null>(null)
const editingUser = ref<HotelUser | null>(null)
const givingToUser = ref<HotelUser | null>(null)
const selectedUsers = ref<HotelUser[]>([])
const selectedQuickAction = ref<string>('')

// Dados
const users = ref<HotelUser[]>([])
const totalUsers = ref(0)
const sortField = ref('last_online')
const sortOrder = ref(-1)

// Filtros
const filters = reactive({
  online: null as boolean | null,
  rank_min: null as number | null,
  rank_max: null as number | null,
  credits_min: null as number | null,
  credits_max: null as number | null,
  search: ''
})

// Formulários
const editForm = reactive({
  motto: '',
  credits: 0,
  diamonds: 0,
  duckets: 0,
  rank: 1,
  home_room: null as number | null
})

const itemForm = reactive({
  item_id: null as number | null,
  item_name: '',
  type: 'furni' as 'furni' | 'badge' | 'pet' | 'bot',
  amount: 1
})

const errors = reactive<Record<string, string[]>>({})
const itemErrors = reactive<Record<string, string[]>>({})

// Opções
const onlineOptions = [
  { label: 'Online', value: true },
  { label: 'Offline', value: false }
]

const rankOptions = [
  { label: 'Usuário', value: 1 },
  { label: 'VIP', value: 2 },
  { label: 'VIP Plus', value: 3 },
  { label: 'Staff', value: 4 },
  { label: 'Moderador', value: 5 },
  { label: 'Administrador', value: 6 },
  { label: 'Proprietário', value: 7 }
]

const itemTypeOptions = [
  { label: 'Móvel', value: 'furni' },
  { label: 'Badge', value: 'badge' },
  { label: 'Pet', value: 'pet' },
  { label: 'Bot', value: 'bot' }
]

const quickActionOptions = [
  { label: 'Dar 1000 Créditos', value: 'give_credits' },
  { label: 'Dar 100 Diamantes', value: 'give_diamonds' },
  { label: 'Dar 1000 Duckets', value: 'give_duckets' },
  { label: 'Definir Rank 2 (VIP)', value: 'set_rank_2' },
  { label: 'Kick do Hotel', value: 'kick_hotel' }
]

// Computed
const debouncedSearch = computed(() => {
  let timeout: NodeJS.Timeout
  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      loadUsers()
    }, 500)
  }
})

const debouncedFilter = computed(() => {
  let timeout: NodeJS.Timeout
  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      loadUsers()
    }, 300)
  }
})

// Métodos
const loadUsers = async (page = 0) => {
  loading.value = true
  try {
    const result = await userManagementService.listUsers({
      online: filters.online === null ? undefined : filters.online,
      rank_min: filters.rank_min || undefined,
      rank_max: filters.rank_max || undefined,
      credits_min: filters.credits_min || undefined,
      credits_max: filters.credits_max || undefined,
      search: filters.search || undefined,
      page: page + 1,
      limit: 15
    })

    users.value = result.users
    totalUsers.value = result.total
  } catch (error) {
    console.error('Erro ao carregar usuários:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar lista de usuários',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const onPage = (event: any) => {
  loadUsers(event.page)
}

const onSort = (event: any) => {
  sortField.value = event.sortField
  sortOrder.value = event.sortOrder
  loadUsers()
}

const viewUser = (user: HotelUser) => {
  selectedUser.value = user
  showViewDialog.value = true
}

const editUser = (user: HotelUser) => {
  editingUser.value = user
  editForm.motto = user.motto
  editForm.credits = user.credits
  editForm.diamonds = user.diamonds
  editForm.duckets = user.duckets
  editForm.rank = user.rank
  editForm.home_room = user.home_room || null
  showEditDialog.value = true
}

const saveUser = async () => {
  if (!editingUser.value) return

  saving.value = true
  try {
    await userManagementService.updateUser(editingUser.value.id, {
      motto: editForm.motto,
      credits: editForm.credits,
      diamonds: editForm.diamonds,
      duckets: editForm.duckets,
      rank: editForm.rank,
      home_room: editForm.home_room || undefined
    })

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Usuário atualizado com sucesso',
      life: 3000
    })

    showEditDialog.value = false
    await loadUsers()
  } catch (error: any) {
    console.error('Erro ao salvar usuário:', error)

    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: error.response?.data?.message || 'Erro ao atualizar usuário',
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

const giveItem = (user: HotelUser) => {
  givingToUser.value = user
  itemForm.item_id = null
  itemForm.item_name = ''
  itemForm.type = 'furni'
  itemForm.amount = 1
  itemErrors.value = {}
  showGiveItemDialog.value = true
}

const confirmGiveItem = async () => {
  if (!givingToUser.value || !itemForm.item_id) return

  giving.value = true
  itemErrors.value = {}

  try {
    await userManagementService.giveItemToUser(givingToUser.value.id, {
      item_id: itemForm.item_id,
      item_name: itemForm.item_name || `Item ${itemForm.item_id}`,
      type: itemForm.type,
      amount: itemForm.amount
    })

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: `Item dado ao usuário ${givingToUser.value.username}`,
      life: 3000
    })

    showGiveItemDialog.value = false
  } catch (error: any) {
    console.error('Erro ao dar item:', error)

    if (error.response?.data?.errors) {
      itemErrors.value = error.response.data.errors
    } else {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: error.response?.data?.message || 'Erro ao dar item',
        life: 3000
      })
    }
  } finally {
    giving.value = false
  }
}

const viewInventory = (user: HotelUser) => {
  // Implementar visualização de inventário
  toast.add({
    severity: 'info',
    summary: 'Funcionalidade',
    detail: 'Visualização de inventário será implementada em breve',
    life: 3000
  })
}

const applyBulkAction = async () => {
  if (selectedUsers.value.length === 0 || !selectedQuickAction.value) return

  bulkProcessing.value = true
  try {
    let successCount = 0
    let errorCount = 0

    for (const user of selectedUsers.value) {
      try {
        await applyActionToUser(user, selectedQuickAction.value)
        successCount++
      } catch (error) {
        errorCount++
        console.error(`Erro ao aplicar ação ${selectedQuickAction.value} ao usuário ${user.username}:`, error)
      }
    }

    toast.add({
      severity: 'success',
      summary: 'Ação em Lote',
      detail: `${successCount} usuários processados com sucesso${errorCount > 0 ? `, ${errorCount} falharam` : ''}`,
      life: 3000
    })

    selectedUsers.value = []
    selectedQuickAction.value = ''
    await loadUsers()
  } catch (error) {
    console.error('Erro na ação em lote:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro na ação em lote',
      life: 3000
    })
  } finally {
    bulkProcessing.value = false
  }
}

const applyActionToUser = async (user: HotelUser, action: string) => {
  switch (action) {
    case 'give_credits':
      await userManagementService.updateUser(user.id, { credits: user.credits + 1000 })
      break
    case 'give_diamonds':
      await userManagementService.updateUser(user.id, { diamonds: user.diamonds + 100 })
      break
    case 'give_duckets':
      await userManagementService.updateUser(user.id, { duckets: user.duckets + 1000 })
      break
    case 'set_rank_2':
      await userManagementService.updateUser(user.id, { rank: 2 })
      break
    case 'kick_hotel':
      // Implementar kick do hotel
      break
  }
}

const getRankLabel = (rank: number) => {
  const labels = ['Visitante', 'Usuário', 'VIP', 'VIP Plus', 'Staff', 'Moderador', 'Administrador', 'Proprietário']
  return labels[rank] || `Rank ${rank}`
}

const getRankColor = (rank: number) => {
  const colors = ['secondary', 'info', 'success', 'warning', 'primary', 'danger', 'dark', 'dark']
  return colors[rank] || 'secondary'
}

const getQuickActionLabel = (action: string) => {
  const labels: Record<string, string> = {
    'give_credits': 'Dar Créditos',
    'give_diamonds': 'Dar Diamantes',
    'give_duckets': 'Dar Duckets',
    'set_rank_2': 'Definir VIP',
    'kick_hotel': 'Kick do Hotel'
  }
  return labels[action] || action
}

const getQuickActionIcon = (action: string) => {
  const icons: Record<string, string> = {
    'give_credits': 'pi pi-plus-circle',
    'give_diamonds': 'pi pi-plus-circle',
    'give_duckets': 'pi pi-plus-circle',
    'set_rank_2': 'pi pi-star',
    'kick_hotel': 'pi pi-sign-out'
  }
  return icons[action] || 'pi pi-cog'
}

const getQuickActionClass = (action: string) => {
  const classes: Record<string, string> = {
    'give_credits': 'p-button-success',
    'give_diamonds': 'p-button-info',
    'give_duckets': 'p-button-warning',
    'set_rank_2': 'p-button-primary',
    'kick_hotel': 'p-button-danger'
  }
  return classes[action] || 'p-button-secondary'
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

// Inicialização
onMounted(() => {
  loadUsers()
})
</script>

<style scoped>
.user-info {
  display: flex;
  align-items: center;
}

.currency-card {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 1rem;
  text-align: center;
  border: 1px solid #e9ecef;
}

.currency-amount {
  font-size: 1.5rem;
  font-weight: bold;
  color: #495057;
}

.currency-label {
  color: #6c757d;
  font-size: 0.875rem;
  margin-top: 0.5rem;
}

.user-details h6 {
  margin-bottom: 1rem;
  color: #495057;
}

.user-details p {
  margin-bottom: 0.5rem;
}

.p-error {
  color: #dc3545;
  font-size: 0.875rem;
}
</style>
