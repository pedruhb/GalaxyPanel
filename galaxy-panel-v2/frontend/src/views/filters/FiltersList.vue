<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Filtros de Palavras</h4>
            <div class="card-options">
              <Button
                label="Novo Filtro"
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
                @click="exportFilters"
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
                    <div class="stats-number">{{ stats.total_filters }}</div>
                    <div class="stats-label">Total de Filtros</div>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="stats-card">
                    <div class="stats-number">{{ stats.active_filters }}</div>
                    <div class="stats-label">Filtros Ativos</div>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="stats-card">
                    <div class="stats-number">{{ stats.regex_filters }}</div>
                    <div class="stats-label">Expressões Regulares</div>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="stats-card">
                    <div class="stats-number">{{ stats.replacement_filters }}</div>
                    <div class="stats-label">Com Substituição</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Filtros -->
            <div class="p-mb-4">
              <div class="p-grid">
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <label for="filterSeverity">Severidade</label>
                    <Dropdown
                      id="filterSeverity"
                      v-model="filters.severity"
                      :options="severityOptions"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Todas as severidades"
                      @change="loadFilters"
                      showClear
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <label for="filterActive">Status</label>
                    <Dropdown
                      id="filterActive"
                      v-model="filters.active_only"
                      :options="statusOptions"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Todos os status"
                      @change="loadFilters"
                      showClear
                    />
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <Checkbox
                      id="filterRegex"
                      v-model="filters.regex_only"
                      :binary="true"
                      @change="loadFilters"
                    />
                    <label for="filterRegex" class="p-ml-2">Apenas Regex</label>
                  </div>
                </div>
                <div class="p-col-12 p-md-3">
                  <div class="p-field">
                    <label for="search">Buscar</label>
                    <InputText
                      id="search"
                      v-model="filters.search"
                      placeholder="Palavra ou padrão..."
                      @input="debouncedSearch"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DataTable
              :value="filtersList"
              :loading="loading"
              paginator
              :rows="10"
              :totalRecords="totalFilters"
              @page="onPage($event)"
              responsiveLayout="scroll"
              :sortField="sortField"
              :sortOrder="sortOrder"
              @sort="onSort($event)"
            >
              <Column field="word" header="Palavra/Padrão" style="max-width: 200px;">
                <template #body="slotProps">
                  <div class="word-cell">
                    <code v-if="slotProps.data.is_regex" class="regex-code">{{ slotProps.data.word }}</code>
                    <span v-else>{{ slotProps.data.word }}</span>
                    <Badge v-if="slotProps.data.is_regex" value="Regex" severity="info" class="p-ml-2" />
                  </div>
                </template>
              </Column>
              <Column field="severity" header="Severidade" sortable>
                <template #body="slotProps">
                  <Badge
                    :value="getSeverityLabel(slotProps.data.severity)"
                    :severity="getSeverityBadge(slotProps.data.severity)"
                  />
                </template>
              </Column>
              <Column field="replacement" header="Substituição">
                <template #body="slotProps">
                  <span v-if="slotProps.data.replacement" class="replacement-text">
                    "{{ slotProps.data.replacement }}"
                  </span>
                  <Badge v-else value="Sem substituição" severity="secondary" />
                </template>
              </Column>
              <Column header="Status">
                <template #body="slotProps">
                  <Badge
                    :value="slotProps.data.is_active ? 'Ativo' : 'Inativo'"
                    :severity="slotProps.data.is_active ? 'success' : 'danger'"
                  />
                </template>
              </Column>
              <Column field="created_at" header="Criado em" sortable>
                <template #body="slotProps">
                  {{ formatDate(slotProps.data.created_at) }}
                </template>
              </Column>
              <Column header="Ações" style="width: 140px;">
                <template #body="slotProps">
                  <Button
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-mr-2"
                    @click="editFilter(slotProps.data)"
                    v-tooltip="'Editar'"
                  />
                  <Button
                    icon="pi pi-play"
                    class="p-button-rounded p-button-info p-mr-2"
                    @click="testFilter(slotProps.data)"
                    v-tooltip="'Testar filtro'"
                  />
                  <Button
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-danger"
                    @click="confirmDeleteFilter(slotProps.data)"
                    v-tooltip="'Excluir'"
                  />
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Criar/Editar Filtro -->
    <Dialog
      :header="editingFilter ? 'Editar Filtro' : 'Novo Filtro de Palavras'"
      v-model:visible="showCreateDialog"
      modal
      :style="{ width: '700px' }"
    >
      <div class="p-fluid">
        <div class="p-field">
          <label for="word">Palavra ou Padrão</label>
          <InputText
            id="word"
            v-model="filterForm.word"
            :class="{ 'p-invalid': errors.word }"
            placeholder="Digite a palavra ou expressão regular"
            required
          />
          <small v-if="errors.word" class="p-error">{{ errors.word[0] }}</small>
        </div>

        <div class="p-field">
          <div class="p-grid">
            <div class="p-col-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="is_regex"
                  v-model="filterForm.is_regex"
                  :binary="true"
                />
                <label for="is_regex">É uma expressão regular</label>
              </div>
            </div>
            <div class="p-col-6">
              <div class="p-field-checkbox">
                <Checkbox
                  id="is_active"
                  v-model="filterForm.is_active"
                  :binary="true"
                />
                <label for="is_active">Ativo</label>
              </div>
            </div>
          </div>
        </div>

        <div class="p-field">
          <label for="severity">Severidade</label>
          <Dropdown
            id="severity"
            v-model="filterForm.severity"
            :options="severityOptions"
            optionLabel="label"
            optionValue="value"
            :class="{ 'p-invalid': errors.severity }"
            required
          />
          <small v-if="errors.severity" class="p-error">{{ errors.severity[0] }}</small>
        </div>

        <div class="p-field">
          <label for="replacement">Substituição (opcional)</label>
          <InputText
            id="replacement"
            v-model="filterForm.replacement"
            placeholder="Texto para substituir a palavra filtrada"
          />
          <small class="p-help">Deixe vazio para censurar completamente</small>
        </div>

        <!-- Teste do filtro -->
        <div class="p-field">
          <label for="test_text">Testar Filtro</label>
          <Textarea
            id="test_text"
            v-model="testText"
            rows="2"
            placeholder="Digite um texto para testar o filtro..."
          />
          <div v-if="testText" class="p-mt-2">
            <small><strong>Resultado:</strong></small>
            <div class="test-result">{{ testResult }}</div>
          </div>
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
          :label="editingFilter ? 'Atualizar' : 'Criar'"
          icon="pi pi-check"
          :loading="saving"
          @click="saveFilter"
        />
      </template>
    </Dialog>

    <!-- Dialog Importar Filtros -->
    <Dialog
      header="Importar Filtros"
      v-model:visible="showImportDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div class="p-fluid">
        <div class="p-field">
          <label for="importData">Dados dos Filtros (JSON)</label>
          <Textarea
            id="importData"
            v-model="importData"
            rows="10"
            placeholder='[{"word": "palavra", "severity": "warning", "is_active": true}, ...]'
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
          @click="importFilters"
        />
      </template>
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
        <span>Tem certeza que deseja excluir o filtro <b>"{{ filterToDelete?.word }}"</b>?</span>
      </div>
      <div class="p-mt-3">
        <small class="p-text-secondary">
          Esta ação não pode ser desfeita. O filtro será removido permanentemente.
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
          @click="deleteFilter"
        />
      </template>
    </Dialog>

    <!-- Toast para mensagens -->
    <Toast />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, computed, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Dropdown from 'primevue/dropdown'
import Checkbox from 'primevue/checkbox'
import Badge from 'primevue/badge'
import Toast from 'primevue/toast'

import { filterService } from '@/services/filterService'
import type { WordFilter } from '@/types'

const toast = useToast()

// Estado
const loading = ref(false)
const saving = ref(false)
const exporting = ref(false)
const importing = ref(false)
const deleting = ref(false)
const showCreateDialog = ref(false)
const showImportDialog = ref(false)
const showDeleteDialog = ref(false)
const editingFilter = ref<WordFilter | null>(null)
const filterToDelete = ref<WordFilter | null>(null)

// Dados
const filtersList = ref<WordFilter[]>([])
const stats = ref({
  total_filters: 0,
  active_filters: 0,
  regex_filters: 0,
  replacement_filters: 0
})
const totalFilters = ref(0)
const sortField = ref('created_at')
const sortOrder = ref(-1)

// Filtros
const filters = reactive({
  severity: null as string | null,
  active_only: null as boolean | null,
  regex_only: false,
  search: ''
})

// Formulário
const filterForm = reactive({
  word: '',
  replacement: '',
  severity: 'warning' as 'warning' | 'mute' | 'kick' | 'ban',
  is_regex: false,
  is_active: true
})

const errors = reactive<Record<string, string[]>>({})
const testText = ref('')
const testResult = ref('')
const importData = ref('')
const importError = ref('')

// Opções
const severityOptions = [
  { label: 'Aviso', value: 'warning' },
  { label: 'Mute', value: 'mute' },
  { label: 'Kick', value: 'kick' },
  { label: 'Ban', value: 'ban' }
]

const statusOptions = [
  { label: 'Ativos', value: true },
  { label: 'Inativos', value: false }
]

// Computed
const debouncedSearch = computed(() => {
  let timeout: NodeJS.Timeout
  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      loadFilters()
    }, 500)
  }
})

// Watch para teste de filtro
watch([testText, () => filterForm], async () => {
  if (testText.value) {
    try {
      const result = await filterService.checkText(testText.value)
      testResult.value = result.filtered_text
    } catch (error) {
      testResult.value = 'Erro ao testar filtro'
    }
  } else {
    testResult.value = ''
  }
}, { deep: true })

// Métodos
const loadFilters = async (page = 0) => {
  loading.value = true
  try {
    const result = await filterService.getFilters(filters.active_only === null ? undefined : filters.active_only, page + 1, 10)
    filtersList.value = result.filters
    totalFilters.value = result.total
  } catch (error) {
    console.error('Erro ao carregar filtros:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar filtros',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const loadStats = async () => {
  try {
    const statsResult = await filterService.getStats()
    if (statsResult) {
      stats.value = statsResult
    }
  } catch (error) {
    console.error('Erro ao carregar estatísticas:', error)
  }
}

const onPage = (event: any) => {
  loadFilters(event.page)
}

const onSort = (event: any) => {
  sortField.value = event.sortField
  sortOrder.value = event.sortOrder
  loadFilters()
}

const saveFilter = async () => {
  saving.value = true
  errors.value = {}

  try {
    if (editingFilter.value) {
      await filterService.updateFilter(editingFilter.value.id, {
        word: filterForm.word,
        replacement: filterForm.replacement || undefined,
        severity: filterForm.severity,
        is_regex: filterForm.is_regex,
        is_active: filterForm.is_active
      })

      toast.add({
        severity: 'success',
        summary: 'Sucesso',
        detail: 'Filtro atualizado com sucesso',
        life: 3000
      })
    } else {
      await filterService.createFilter({
        word: filterForm.word,
        replacement: filterForm.replacement || undefined,
        severity: filterForm.severity,
        is_regex: filterForm.is_regex
      })

      toast.add({
        severity: 'success',
        summary: 'Sucesso',
        detail: 'Filtro criado com sucesso',
        life: 3000
      })
    }

    hideDialog()
    await Promise.all([loadFilters(), loadStats()])
  } catch (error: any) {
    console.error('Erro ao salvar filtro:', error)

    if (error.response?.data?.errors) {
      errors.value = error.response.data.errors
    } else {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: error.response?.data?.message || 'Erro ao salvar filtro',
        life: 3000
      })
    }
  } finally {
    saving.value = false
  }
}

const editFilter = (filter: WordFilter) => {
  editingFilter.value = filter
  filterForm.word = filter.word
  filterForm.replacement = filter.replacement || ''
  filterForm.severity = filter.severity
  filterForm.is_regex = filter.is_regex
  filterForm.is_active = filter.is_active
  errors.value = {}
  showCreateDialog.value = true
}

const testFilter = async (filter: WordFilter) => {
  const testInput = prompt('Digite um texto para testar o filtro:')
  if (testInput) {
    try {
      const result = await filterService.checkText(testInput)
      alert(`Texto original: "${testInput}"\nTexto filtrado: "${result.filtered_text}"`)
    } catch (error) {
      alert('Erro ao testar filtro')
    }
  }
}

const exportFilters = async () => {
  exporting.value = true
  try {
    const filtersData = await filterService.exportFilters()

    const blob = new Blob([JSON.stringify(filtersData, null, 2)], {
      type: 'application/json'
    })

    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `filters_export_${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: `${filtersData.length} filtros exportados`,
      life: 3000
    })
  } catch (error) {
    console.error('Erro ao exportar filtros:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao exportar filtros',
      life: 3000
    })
  } finally {
    exporting.value = false
  }
}

const importFilters = async () => {
  importError.value = ''

  try {
    const filtersData = JSON.parse(importData.value)
    if (!Array.isArray(filtersData)) {
      importError.value = 'Dados devem ser um array de filtros'
      return
    }

    importing.value = true
    const count = await filterService.importFilters(filtersData)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: `${count} filtros importados`,
      life: 3000
    })

    showImportDialog.value = false
    importData.value = ''
    await Promise.all([loadFilters(), loadStats()])
  } catch (error: any) {
    importError.value = error.message || 'Erro ao importar filtros'
  } finally {
    importing.value = false
  }
}

const confirmDeleteFilter = (filter: WordFilter) => {
  filterToDelete.value = filter
  showDeleteDialog.value = true
}

const deleteFilter = async () => {
  if (!filterToDelete.value) return

  deleting.value = true
  try {
    await filterService.deleteFilter(filterToDelete.value.id)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Filtro excluído com sucesso',
      life: 3000
    })

    showDeleteDialog.value = false
    await Promise.all([loadFilters(), loadStats()])
  } catch (error: any) {
    console.error('Erro ao excluir filtro:', error)

    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao excluir filtro',
      life: 3000
    })
  } finally {
    deleting.value = false
  }
}

const hideDialog = () => {
  showCreateDialog.value = false
  resetForm()
}

const resetForm = () => {
  filterForm.word = ''
  filterForm.replacement = ''
  filterForm.severity = 'warning'
  filterForm.is_regex = false
  filterForm.is_active = true
  errors.value = {}
  editingFilter.value = null
  testText.value = ''
  testResult.value = ''
}

const getSeverityLabel = (severity: string) => {
  const labels: Record<string, string> = {
    'warning': 'Aviso',
    'mute': 'Mute',
    'kick': 'Kick',
    'ban': 'Ban'
  }
  return labels[severity] || severity
}

const getSeverityBadge = (severity: string) => {
  const badges: Record<string, string> = {
    'warning': 'warning',
    'mute': 'info',
    'kick': 'danger',
    'ban': 'dark'
  }
  return badges[severity] || 'secondary'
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
onMounted(async () => {
  await Promise.all([loadFilters(), loadStats()])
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

.word-cell {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.regex-code {
  background: #f1f3f4;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-family: monospace;
  color: #d63384;
}

.replacement-text {
  font-style: italic;
  color: #198754;
}

.test-result {
  background: #f8f9fa;
  padding: 0.5rem;
  border-radius: 4px;
  border: 1px solid #dee2e6;
  font-family: monospace;
  margin-top: 0.25rem;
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
