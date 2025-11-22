<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Gerenciamento de Mobis</h4>
            <div class="card-options">
              <Button
                label="Novo Mobi"
                icon="pi pi-plus"
                @click="showCreateDialog = true"
                class="p-button-success p-mr-2"
              />
              <Button
                label="Importar"
                icon="pi pi-upload"
                @click="showImportDialog = true"
                class="p-button-info p-mr-2"
              />
              <Button
                label="Exportar"
                icon="pi pi-download"
                @click="exportMobis"
                :loading="exporting"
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
                    <div class="stats-number">{{ stats.total_items }}</div>
                    <div class="stats-label">Total de Itens</div>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="stats-card">
                    <div class="stats-number">{{ stats.rare_items }}</div>
                    <div class="stats-label">Itens Raros</div>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="stats-card">
                    <div class="stats-number">{{ stats.stackable_items }}</div>
                    <div class="stats-label">Empilháveis</div>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="stats-card">
                    <div class="stats-number">{{ stats.tradeable_items }}</div>
                    <div class="stats-label">Trocáveis</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Filtros -->
            <div class="p-mb-4">
              <div class="p-grid">
                <div class="p-col-12 p-md-2">
                  <div class="p-field">
                    <label for="filterType">Tipo</label>
                    <Dropdown
                      id="filterType"
                      v-model="filters.type"
                      :options="typeOptions"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Todos os tipos"
                      @change="loadMobis"
                      showClear
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-2">
                  <div class="p-field">
                    <Checkbox
                      id="filterRare"
                      v-model="filters.rare"
                      :binary="true"
                      @change="loadMobis"
                    />
                    <label for="filterRare" class="p-ml-2">Apenas Raros</label>
                  </div>
                </div>
                <div class="p-col-12 p-md-2">
                  <div class="p-field">
                    <Checkbox
                      id="filterStackable"
                      v-model="filters.allow_stack"
                      :binary="true"
                      @change="loadMobis"
                    />
                    <label for="filterStackable" class="p-ml-2">Empilháveis</label>
                  </div>
                </div>
                <div class="p-col-12 p-md-2">
                  <div class="p-field">
                    <Checkbox
                      id="filterTradeable"
                      v-model="filters.allow_trade"
                      :binary="true"
                      @change="loadMobis"
                    />
                    <label for="filterTradeable" class="p-ml-2">Trocáveis</label>
                  </div>
                </div>
                <div class="p-col-12 p-md-4">
                  <div class="p-field">
                    <label for="search">Buscar</label>
                    <InputText
                      id="search"
                      v-model="filters.search"
                      placeholder="Nome, ID ou sprite..."
                      @input="debouncedSearch"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DataTable
              :value="mobis"
              :loading="loading"
              paginator
              :rows="15"
              :totalRecords="totalMobis"
              @page="onPage($event)"
              responsiveLayout="scroll"
              :sortField="sortField"
              :sortOrder="sortOrder"
              @sort="onSort($event)"
            >
              <Column field="id" header="ID" sortable style="width: 80px;" />
              <Column field="sprite_id" header="Sprite" sortable style="width: 100px;" />
              <Column field="public_name" header="Nome Público" sortable style="max-width: 200px;">
                <template #body="slotProps">
                  <span v-tooltip="slotProps.data.public_name">{{ truncateText(slotProps.data.public_name, 25) }}</span>
                </template>
              </Column>
              <Column field="item_name" header="Nome Item" sortable style="max-width: 200px;">
                <template #body="slotProps">
                  <span v-tooltip="slotProps.data.item_name">{{ truncateText(slotProps.data.item_name, 25) }}</span>
                </template>
              </Column>
              <Column field="type" header="Tipo" sortable style="width: 120px;">
                <template #body="slotProps">
                  <Badge
                    :value="mobisService.getTypeLabel(slotProps.data.type)"
                    severity="info"
                  />
                </template>
              </Column>
              <Column header="Dimensões" style="width: 100px;">
                <template #body="slotProps">
                  {{ slotProps.data.width }}x{{ slotProps.data.length }}
                </template>
              </Column>
              <Column header="Propriedades">
                <template #body="slotProps">
                  <div class="properties-list">
                    <Badge v-if="slotProps.data.rare" value="Raro" severity="warning" class="p-mr-1 p-mb-1" />
                    <Badge v-if="slotProps.data.allow_stack" value="Empilhável" severity="success" class="p-mr-1 p-mb-1" />
                    <Badge v-if="slotProps.data.allow_sit" value="Sentar" severity="info" class="p-mr-1 p-mb-1" />
                    <Badge v-if="slotProps.data.allow_walk" value="Andar" severity="primary" class="p-mr-1 p-mb-1" />
                    <Badge v-if="slotProps.data.allow_trade" value="Trocável" severity="success" class="p-mr-1 p-mb-1" />
                  </div>
                </template>
              </Column>
              <Column field="created_at" header="Criado em" sortable>
                <template #body="slotProps">
                  {{ formatDate(slotProps.data.created_at) }}
                </template>
              </Column>
              <Column header="Ações" style="width: 160px;">
                <template #body="slotProps">
                  <Button
                    icon="pi pi-eye"
                    class="p-button-rounded p-button-info p-mr-2"
                    @click="viewMobi(slotProps.data)"
                    v-tooltip="'Ver detalhes'"
                  />
                  <Button
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-mr-2"
                    @click="editMobi(slotProps.data)"
                    v-tooltip="'Editar'"
                  />
                  <Button
                    icon="pi pi-clone"
                    class="p-button-rounded p-button-secondary p-mr-2"
                    @click="findSimilar(slotProps.data)"
                    v-tooltip="'Encontrar similares'"
                  />
                  <Button
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-danger"
                    @click="confirmDeleteMobi(slotProps.data)"
                    v-tooltip="'Excluir'"
                  />
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Ver/Criar/Editar Mobi -->
    <Dialog
      :header="editingMobi ? 'Editar Mobi' : viewingMobi ? 'Detalhes do Mobi' : 'Novo Mobi'"
      v-model:visible="showCreateDialog"
      modal
      :style="{ width: '800px' }"
    >
      <div class="p-fluid">
        <div class="p-grid">
          <div class="p-col-6">
            <div class="p-field">
              <label for="item_id">ID do Item</label>
              <InputNumber
                id="item_id"
                v-model="mobiForm.item_id"
                :class="{ 'p-invalid': errors.item_id }"
                :disabled="editingMobi || viewingMobi"
                required
              />
              <small v-if="errors.item_id" class="p-error">{{ errors.item_id[0] }}</small>
            </div>
          </div>
          <div class="p-col-6">
            <div class="p-field">
              <label for="sprite_id">Sprite ID</label>
              <InputNumber
                id="sprite_id"
                v-model="mobiForm.sprite_id"
                :class="{ 'p-invalid': errors.sprite_id }"
                :disabled="viewingMobi"
              />
              <small v-if="errors.sprite_id" class="p-error">{{ errors.sprite_id[0] }}</small>
            </div>
          </div>
        </div>

        <div class="p-field">
          <label for="public_name">Nome Público</label>
          <InputText
            id="public_name"
            v-model="mobiForm.public_name"
            :class="{ 'p-invalid': errors.public_name }"
            :disabled="viewingMobi"
            required
          />
          <small v-if="errors.public_name" class="p-error">{{ errors.public_name[0] }}</small>
        </div>

        <div class="p-field">
          <label for="item_name">Nome do Item</label>
          <InputText
            id="item_name"
            v-model="mobiForm.item_name"
            :class="{ 'p-invalid': errors.item_name }"
            :disabled="viewingMobi"
            required
          />
          <small v-if="errors.item_name" class="p-error">{{ errors.item_name[0] }}</small>
        </div>

        <div class="p-grid">
          <div class="p-col-6">
            <div class="p-field">
              <label for="type">Tipo</label>
              <Dropdown
                id="type"
                v-model="mobiForm.type"
                :options="typeOptions"
                optionLabel="label"
                optionValue="value"
                :class="{ 'p-invalid': errors.type }"
                :disabled="viewingMobi"
                required
              />
              <small v-if="errors.type" class="p-error">{{ errors.type[0] }}</small>
            </div>
          </div>
          <div class="p-col-3">
            <div class="p-field">
              <label for="width">Largura</label>
              <InputNumber
                id="width"
                v-model="mobiForm.width"
                :min="1"
                :max="10"
                :disabled="viewingMobi"
              />
            </div>
          </div>
          <div class="p-col-3">
            <div class="p-field">
              <label for="length">Comprimento</label>
              <InputNumber
                id="length"
                v-model="mobiForm.length"
                :min="1"
                :max="10"
                :disabled="viewingMobi"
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
                  id="rare"
                  v-model="mobiForm.rare"
                  :binary="true"
                  :disabled="viewingMobi"
                />
                <label for="rare">Item Raro</label>
              </div>
            </div>
            <div class="p-col-12 p-md-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="allow_stack"
                  v-model="mobiForm.allow_stack"
                  :binary="true"
                  :disabled="viewingMobi"
                />
                <label for="allow_stack">Permite Empilhar</label>
              </div>
            </div>
            <div class="p-col-12 p-md-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="allow_sit"
                  v-model="mobiForm.allow_sit"
                  :binary="true"
                  :disabled="viewingMobi"
                />
                <label for="allow_sit">Permite Sentar</label>
              </div>
            </div>
            <div class="p-col-12 p-md-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="allow_walk"
                  v-model="mobiForm.allow_walk"
                  :binary="true"
                  :disabled="viewingMobi"
                />
                <label for="allow_walk">Permite Andar</label>
              </div>
            </div>
            <div class="p-col-12 p-md-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="allow_trade"
                  v-model="mobiForm.allow_trade"
                  :binary="true"
                  :disabled="viewingMobi"
                />
                <label for="allow_trade">Permite Troca</label>
              </div>
            </div>
            <div class="p-col-12 p-md-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="allow_gift"
                  v-model="mobiForm.allow_gift"
                  :binary="true"
                  :disabled="viewingMobi"
                />
                <label for="allow_gift">Permite Presentear</label>
              </div>
            </div>
          </div>
        </div>

        <div class="p-field">
          <label for="interaction_type">Tipo de Interação</label>
          <InputText
            id="interaction_type"
            v-model="mobiForm.interaction_type"
            :disabled="viewingMobi"
            placeholder="Ex: default, gate, teleporter"
          />
        </div>
      </div>

      <template #footer v-if="!viewingMobi">
        <Button
          label="Cancelar"
          icon="pi pi-times"
          class="p-button-text"
          @click="hideDialog"
        />
        <Button
          :label="editingMobi ? 'Atualizar' : 'Criar'"
          icon="pi pi-check"
          :loading="saving"
          @click="saveMobi"
        />
      </template>

      <template #footer v-else>
        <Button
          label="Editar"
          icon="pi pi-pencil"
          class="p-button-warning"
          @click="startEditing"
        />
        <Button
          label="Fechar"
          icon="pi pi-times"
          class="p-button-text"
          @click="hideDialog"
        />
      </template>
    </Dialog>

    <!-- Dialog Importar Mobis -->
    <Dialog
      header="Importar Mobis"
      v-model:visible="showImportDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div class="p-fluid">
        <div class="p-field">
          <label for="importData">Dados dos Mobis (JSON)</label>
          <Textarea
            id="importData"
            v-model="importData"
            rows="10"
            placeholder='[{"item_id": 123, "item_name": "Nome", "type": "s", ...}, ...]'
            :class="{ 'p-invalid': importError }"
          />
          <small v-if="importError" class="p-error">{{ importError }}</small>
        </div>
      </div>

      <template #footer>
        <Button
          label="Cancelar"
          icon="pi pi-times"
          class="p-button-text"
          @click="showImportDialog = false"
        />
        <Button
          label="Importar"
          icon="pi pi-upload"
          :loading="importing"
          @click="importMobis"
        />
      </template>
    </Dialog>

    <!-- Dialog Mobis Similares -->
    <Dialog
      header="Mobis Similares"
      v-model:visible="showSimilarDialog"
      modal
      :style="{ width: '700px' }"
    >
      <div v-if="similarMobis.length > 0">
        <DataTable :value="similarMobis" responsiveLayout="scroll">
          <Column field="id" header="ID" style="width: 80px;" />
          <Column field="item_name" header="Nome" />
          <Column field="type" header="Tipo">
            <template #body="slotProps">
              <Badge :value="mobisService.getTypeLabel(slotProps.data.type)" severity="info" />
            </template>
          </Column>
          <Column field="sprite_id" header="Sprite" />
          <Column header="Ações" style="width: 80px;">
            <template #body="slotProps">
              <Button
                icon="pi pi-eye"
                class="p-button-rounded p-button-info"
                @click="viewMobi(slotProps.data)"
                v-tooltip="'Ver detalhes'"
              />
            </template>
          </Column>
        </DataTable>
      </div>
      <div v-else>
        <p class="text-center">Nenhum mobi similar encontrado.</p>
      </div>
    </Dialog>

    <!-- Dialog Confirmação Exclusão -->
    <Dialog
      header="Confirmar Exclusão"
      v-model:visible="showDeleteDialog"
      modal
      :style="{ width: '450px' }"
    >
      <div class="confirmation-content">
        <i class="pi pi-exclamation-triangle p-mr-3" style="font-size: 2rem" />
        <span>Tem certeza que deseja excluir o mobi <b>"{{ mobiToDelete?.public_name }}"</b>?</span>
      </div>
      <div class="p-mt-3">
        <small class="p-text-secondary">
          Esta ação não pode ser desfeita. O mobi será removido permanentemente do sistema.
        </small>
      </div>

      <template #footer>
        <Button
          label="Cancelar"
          icon="pi pi-times"
          class="p-button-text"
          @click="showDeleteDialog = false"
        />
        <Button
          label="Excluir"
          icon="pi pi-trash"
          class="p-button-danger"
          :loading="deleting"
          @click="deleteMobi"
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

import { mobisService } from '@/services/mobisService'
import type { MobisItem } from '@/types'

const toast = useToast()

// Estado
const loading = ref(false)
const saving = ref(false)
const exporting = ref(false)
const importing = ref(false)
const deleting = ref(false)
const showCreateDialog = ref(false)
const showImportDialog = ref(false)
const showSimilarDialog = ref(false)
const showDeleteDialog = ref(false)
const editingMobi = ref<MobisItem | null>(null)
const viewingMobi = ref<MobisItem | null>(null)
const mobiToDelete = ref<MobisItem | null>(null)

// Dados
const mobis = ref<MobisItem[]>([])
const similarMobis = ref<MobisItem[]>([])
const stats = ref({
  total_items: 0,
  rare_items: 0,
  stackable_items: 0,
  tradeable_items: 0
})
const totalMobis = ref(0)
const sortField = ref('id')
const sortOrder = ref(1)

// Filtros
const filters = reactive({
  type: null as string | null,
  rare: false,
  allow_stack: false,
  allow_trade: false,
  search: ''
})

// Formulário
const mobiForm = reactive({
  item_id: null as number | null,
  item_name: '',
  public_name: '',
  sprite_id: null as number | null,
  width: 1,
  length: 1,
  stack_height: 1,
  allow_stack: false,
  allow_sit: false,
  allow_lay: false,
  allow_walk: false,
  allow_gift: false,
  allow_trade: false,
  allow_recycle: false,
  allow_marketplace: true,
  allow_inventory_stack: true,
  type: 's' as 's' | 'i' | 'e' | 'h' | 'v' | 'b' | 'r',
  interaction_type: 'default',
  interaction_modes_count: 1,
  vending_ids: '',
  multiheight: '1.0',
  customparams: '',
  effect_id_male: null as number | null,
  effect_id_female: null as number | null,
  clothing_on_walk: '',
  rare: false,
  can_stand_on: true
})

const errors = reactive<Record<string, string[]>>({})
const importData = ref('')
const importError = ref('')

// Opções
const typeOptions = [
  { label: 'Parede', value: 's' },
  { label: 'Piso', value: 'i' },
  { label: 'Efeitos', value: 'e' },
  { label: 'Cabeça', value: 'h' },
  { label: 'Vestuário', value: 'v' },
  { label: 'Badge', value: 'b' },
  { label: 'Robô', value: 'r' }
]

// Computed
const debouncedSearch = computed(() => {
  let timeout: NodeJS.Timeout
  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      loadMobis()
    }, 500)
  }
})

// Métodos
const loadMobis = async (page = 0) => {
  loading.value = true
  try {
    const result = await mobisService.getMobis({
      type: filters.type || undefined,
      rare: filters.rare || undefined,
      search: filters.search || undefined,
      page: page + 1,
      limit: 15
    })

    mobis.value = result.items
    totalMobis.value = result.total
  } catch (error) {
    console.error('Erro ao carregar mobis:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar lista de mobis',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const loadStats = async () => {
  try {
    const statsResult = await mobisService.getStats()
    if (statsResult) {
      stats.value = statsResult
    }
  } catch (error) {
    console.error('Erro ao carregar estatísticas:', error)
  }
}

const onPage = (event: any) => {
  loadMobis(event.page)
}

const onSort = (event: any) => {
  sortField.value = event.sortField
  sortOrder.value = event.sortOrder
  loadMobis()
}

const viewMobi = (mobi: MobisItem) => {
  viewingMobi.value = mobi
  populateForm(mobi)
  showCreateDialog.value = true
}

const editMobi = (mobi: MobisItem) => {
  editingMobi.value = mobi
  viewingMobi.value = null
  populateForm(mobi)
  showCreateDialog.value = true
}

const startEditing = () => {
  if (viewingMobi.value) {
    editingMobi.value = viewingMobi.value
    viewingMobi.value = null
  }
}

const populateForm = (mobi: MobisItem) => {
  mobiForm.item_id = mobi.item_id
  mobiForm.item_name = mobi.item_name
  mobiForm.public_name = mobi.public_name
  mobiForm.sprite_id = mobi.sprite_id
  mobiForm.width = mobi.width
  mobiForm.length = mobi.length
  mobiForm.stack_height = mobi.stack_height
  mobiForm.allow_stack = mobi.allow_stack
  mobiForm.allow_sit = mobi.allow_sit
  mobiForm.allow_lay = mobi.allow_lay
  mobiForm.allow_walk = mobi.allow_walk
  mobiForm.allow_gift = mobi.allow_gift
  mobiForm.allow_trade = mobi.allow_trade
  mobiForm.allow_recycle = mobi.allow_recycle
  mobiForm.allow_marketplace = mobi.allow_marketplace
  mobiForm.allow_inventory_stack = mobi.allow_inventory_stack
  mobiForm.type = mobi.type
  mobiForm.interaction_type = mobi.interaction_type
  mobiForm.interaction_modes_count = mobi.interaction_modes_count
  mobiForm.vending_ids = mobi.vending_ids
  mobiForm.multiheight = mobi.multiheight
  mobiForm.customparams = mobi.customparams
  mobiForm.effect_id_male = mobi.effect_id_male
  mobiForm.effect_id_female = mobi.effect_id_female
  mobiForm.clothing_on_walk = mobi.clothing_on_walk
  mobiForm.rare = mobi.rare
  mobiForm.can_stand_on = mobi.can_stand_on
}

const saveMobi = async () => {
  saving.value = true
  errors.value = {}

  try {
    if (editingMobi.value) {
      await mobisService.updateMobi(editingMobi.value.id, mobiForm)
      toast.add({
        severity: 'success',
        summary: 'Sucesso',
        detail: 'Mobi atualizado com sucesso',
        life: 3000
      })
    } else {
      await mobisService.createMobi(mobiForm)
      toast.add({
        severity: 'success',
        summary: 'Sucesso',
        detail: 'Mobi criado com sucesso',
        life: 3000
      })
    }

    hideDialog()
    await Promise.all([loadMobis(), loadStats()])
  } catch (error: any) {
    console.error('Erro ao salvar mobi:', error)

    if (error.response?.data?.errors) {
      errors.value = error.response.data.errors
    } else {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: error.response?.data?.message || 'Erro ao salvar mobi',
        life: 3000
      })
    }
  } finally {
    saving.value = false
  }
}

const findSimilar = async (mobi: MobisItem) => {
  try {
    similarMobis.value = await mobisService.findSimilar(mobi.sprite_id, mobi.id)
    showSimilarDialog.value = true
  } catch (error) {
    console.error('Erro ao buscar mobis similares:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao buscar mobis similares',
      life: 3000
    })
  }
}

const exportMobis = async () => {
  exporting.value = true
  try {
    const mobisData = await mobisService.exportMobis(filters.type || undefined, filters.rare || undefined)

    const blob = new Blob([JSON.stringify(mobisData, null, 2)], {
      type: 'application/json'
    })

    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `mobis_export_${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: `${mobisData.length} mobis exportados`,
      life: 3000
    })
  } catch (error) {
    console.error('Erro ao exportar mobis:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao exportar mobis',
      life: 3000
    })
  } finally {
    exporting.value = false
  }
}

const importMobis = async () => {
  importError.value = ''

  try {
    const mobisData = JSON.parse(importData.value)
    if (!Array.isArray(mobisData)) {
      importError.value = 'Dados devem ser um array de mobis'
      return
    }

    importing.value = true
    const count = await mobisService.importMobis(mobisData)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: `${count} mobis importados`,
      life: 3000
    })

    showImportDialog.value = false
    importData.value = ''
    await Promise.all([loadMobis(), loadStats()])
  } catch (error: any) {
    importError.value = error.message || 'Erro ao importar mobis'
  } finally {
    importing.value = false
  }
}

const confirmDeleteMobi = (mobi: MobisItem) => {
  mobiToDelete.value = mobi
  showDeleteDialog.value = true
}

const deleteMobi = async () => {
  if (!mobiToDelete.value) return

  deleting.value = true
  try {
    await mobisService.deleteMobi(mobiToDelete.value.id)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Mobi excluído com sucesso',
      life: 3000
    })

    showDeleteDialog.value = false
    await Promise.all([loadMobis(), loadStats()])
  } catch (error: any) {
    console.error('Erro ao excluir mobi:', error)

    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao excluir mobi',
      life: 3000
    })
  } finally {
    deleting.value = false
  }
}

const hideDialog = () => {
  showCreateDialog.value = false
  showImportDialog.value = false
  showSimilarDialog.value = false
  resetForm()
}

const resetForm = () => {
  mobiForm.item_id = null
  mobiForm.item_name = ''
  mobiForm.public_name = ''
  mobiForm.sprite_id = null
  mobiForm.width = 1
  mobiForm.length = 1
  mobiForm.stack_height = 1
  mobiForm.allow_stack = false
  mobiForm.allow_sit = false
  mobiForm.allow_lay = false
  mobiForm.allow_walk = false
  mobiForm.allow_gift = false
  mobiForm.allow_trade = false
  mobiForm.allow_recycle = false
  mobiForm.allow_marketplace = true
  mobiForm.allow_inventory_stack = true
  mobiForm.type = 's'
  mobiForm.interaction_type = 'default'
  mobiForm.interaction_modes_count = 1
  mobiForm.vending_ids = ''
  mobiForm.multiheight = '1.0'
  mobiForm.customparams = ''
  mobiForm.effect_id_male = null
  mobiForm.effect_id_female = null
  mobiForm.clothing_on_walk = ''
  mobiForm.rare = false
  mobiForm.can_stand_on = true
  errors.value = {}
  editingMobi.value = null
  viewingMobi.value = null
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const truncateText = (text: string, maxLength: number) => {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

// Inicialização
onMounted(async () => {
  await Promise.all([loadMobis(), loadStats()])
})
</script>

<style scoped>
.p-field {
  margin-bottom: 1.5rem;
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

.properties-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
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
</style>
