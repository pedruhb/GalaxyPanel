<template>
  <div class="row row-sm">
    <div class="col-lg-12 mt-xl-4">
      <div class="card custom-card overflow-hidden">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Gerenciar CMS</h6>
            <p class="text-muted card-sub-title">Gerencie os sistemas de CMS disponíveis para instalação.</p>
          </div>

          <!-- Actions -->
          <div class="d-flex justify-content-between align-items-center mb-4">
            <div class="d-flex gap-2">
              <Button
                label="Adicionar CMS"
                icon="pi pi-plus"
                @click="$router.push('/cms/create')"
                class="p-button-sm"
              />
              <Button
                label="Atualizar"
                icon="pi pi-refresh"
                @click="loadCMS"
                :loading="loading"
                class="p-button-secondary p-button-sm"
              />
            </div>
            <div class="d-flex gap-2">
              <InputText
                v-model="searchTerm"
                placeholder="Buscar CMS..."
                class="p-inputtext-sm"
                style="width: 250px"
              />
              <Dropdown
                v-model="typeFilter"
                :options="typeOptions"
                option-label="label"
                option-value="value"
                placeholder="Filtrar por tipo"
                class="p-dropdown-sm"
                style="width: 150px"
              />
            </div>
          </div>

          <!-- CMS Table -->
          <DataTable
            :value="filteredCMS"
            :loading="loading"
            paginator
            :rows="10"
            :rows-per-page-options="[10, 25, 50]"
            table-style="min-width: 50rem"
            class="p-datatable-sm"
          >
            <Column field="id" header="ID" style="width: 80px"></Column>
            <Column field="nome" header="Nome"></Column>
            <Column header="Tipo">
              <template #body="slotProps">
                <Badge
                  :value="getTypeLabel(slotProps.data.tipo)"
                  :severity="getTypeSeverity(slotProps.data.tipo)"
                />
              </template>
            </Column>
            <Column field="nome_arquivo" header="Arquivo"></Column>
            <Column field="plano_minimo" header="Plano Mínimo"></Column>
            <Column header="Screenshots">
              <template #body="slotProps">
                <div class="d-flex gap-1">
                  <img
                    v-if="slotProps.data.print1"
                    :src="slotProps.data.print1"
                    alt="Print 1"
                    class="screenshot-thumb"
                    @click="showImage(slotProps.data.print1)"
                  />
                  <img
                    v-if="slotProps.data.print2"
                    :src="slotProps.data.print2"
                    alt="Print 2"
                    class="screenshot-thumb"
                    @click="showImage(slotProps.data.print2)"
                  />
                  <img
                    v-if="slotProps.data.print3"
                    :src="slotProps.data.print3"
                    alt="Print 3"
                    class="screenshot-thumb"
                    @click="showImage(slotProps.data.print3)"
                  />
                </div>
              </template>
            </Column>
            <Column header="Ações" style="width: 200px">
              <template #body="slotProps">
                <div class="d-flex gap-1">
                  <Button
                    label="Editar"
                    icon="pi pi-pencil"
                    class="p-button-warning p-button-sm"
                    @click="editCMS(slotProps.data)"
                  />
                  <Button
                    label="Config"
                    icon="pi pi-cog"
                    class="p-button-info p-button-sm"
                    @click="showConfig(slotProps.data)"
                  />
                  <Button
                    label="Excluir"
                    icon="pi pi-trash"
                    class="p-button-danger p-button-sm"
                    @click="deleteCMS(slotProps.data)"
                  />
                </div>
              </template>
            </Column>
          </DataTable>
        </div>
      </div>
    </div>
  </div>

  <!-- Image Preview Dialog -->
  <Dialog v-model:visible="imageDialogVisible" modal :style="{ width: '50rem' }" header="Preview">
    <img :src="selectedImage" alt="Preview" class="w-full" />
  </Dialog>

  <!-- Config Preview Dialog -->
  <Dialog v-model:visible="configDialogVisible" modal :style="{ width: '60rem' }" header="Configuração da CMS">
    <div class="config-preview">
      <div class="mb-3">
        <label class="form-label">Path do Arquivo de Configuração:</label>
        <InputText :value="selectedCMS?.config_path" readonly class="w-full" />
      </div>
      <div>
        <label class="form-label">Conteúdo da Configuração:</label>
        <Textarea
          :value="selectedCMS?.config_content"
          readonly
          rows="15"
          class="w-full font-monospace"
          style="font-size: 12px"
        />
      </div>
    </div>
  </Dialog>

  <!-- Confirm Dialog -->
  <ConfirmDialog />
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import Badge from 'primevue/badge'
import Dialog from 'primevue/dialog'
import Textarea from 'primevue/textarea'

// Types
interface CMS {
  id: number
  tipo: 'cosmic' | 'brain'
  nome: string
  nome_arquivo: string
  print1?: string
  print2?: string
  print3?: string
  plano_minimo: string
  arquivo_path: string
  config_path: string
  config_content: string
  ativo: boolean
  created_at: string
  updated_at: string
}

// Composables
const confirm = useConfirm()
const toast = useToast()

// Reactive data
const loading = ref(false)
const searchTerm = ref('')
const typeFilter = ref('')
const cmsList = ref<CMS[]>([])
const imageDialogVisible = ref(false)
const configDialogVisible = ref(false)
const selectedImage = ref('')
const selectedCMS = ref<CMS | null>(null)

// Computed
const filteredCMS = computed(() => {
  let filtered = cmsList.value

  if (searchTerm.value) {
    filtered = filtered.filter(cms =>
      cms.nome.toLowerCase().includes(searchTerm.value.toLowerCase()) ||
      cms.nome_arquivo.toLowerCase().includes(searchTerm.value.toLowerCase())
    )
  }

  if (typeFilter.value !== '') {
    filtered = filtered.filter(cms => cms.tipo === typeFilter.value)
  }

  return filtered
})

const typeOptions = [
  { label: 'Todos', value: '' },
  { label: 'Cosmic', value: 'cosmic' },
  { label: 'Brain', value: 'brain' }
]

// Methods
const loadCMS = async () => {
  loading.value = true
  try {
    // TODO: Load CMS from API
    cmsList.value = [
      {
        id: 1,
        tipo: 'cosmic',
        nome: 'Cosmic CMS',
        nome_arquivo: 'cosmic.zip',
        print1: 'https://via.placeholder.com/100x60?text=Print+1',
        print2: 'https://via.placeholder.com/100x60?text=Print+2',
        plano_minimo: '1',
        arquivo_path: 'cosmic.zip',
        config_path: 'config.php',
        config_content: '<?php\n\n// Configuração da Cosmic CMS\n\n$hotelName = "{{nomeHotel}}";\n$hotelUrl = "{{urlHotel}}";\n$username = "{{usuarioHotel}}";\n$password = "{{senhaHotel}}";\n\n?>',
        ativo: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: 2,
        tipo: 'brain',
        nome: 'BrainCMS',
        nome_arquivo: 'brain.zip',
        print1: 'https://via.placeholder.com/100x60?text=Brain+1',
        plano_minimo: '1',
        arquivo_path: 'brain.zip',
        config_path: 'config.php',
        config_content: '<?php\n\n// Configuração da BrainCMS\n\n$hotel_name = "{{nomeHotel}}";\n$hotel_url = "{{urlHotel}}";\n$db_username = "{{usuarioHotel}}";\n$db_password = "{{senhaHotel}}";\n\n?>',
        ativo: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ]
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar CMS',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const getTypeLabel = (tipo: string) => {
  return tipo === 'cosmic' ? 'Cosmic' : 'Brain'
}

const getTypeSeverity = (tipo: string) => {
  return tipo === 'cosmic' ? 'success' : 'info'
}

const showImage = (imageUrl: string) => {
  selectedImage.value = imageUrl
  imageDialogVisible.value = true
}

const showConfig = (cms: CMS) => {
  selectedCMS.value = cms
  configDialogVisible.value = true
}

const editCMS = (cms: CMS) => {
  // TODO: Navigate to edit page
  console.log('Edit CMS:', cms)
}

const deleteCMS = (cms: CMS) => {
  confirm.require({
    message: `Tem certeza que deseja excluir a CMS "${cms.nome}"? Esta ação não pode ser desfeita.`,
    header: 'Confirmar Exclusão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Sim, excluir',
    rejectLabel: 'Cancelar',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        // TODO: Call API to delete CMS
        const index = cmsList.value.findIndex(c => c.id === cms.id)
        if (index > -1) {
          cmsList.value.splice(index, 1)
        }
        toast.add({
          severity: 'success',
          summary: 'Sucesso',
          detail: `CMS "${cms.nome}" foi excluída`,
          life: 3000
        })
      } catch (error) {
        toast.add({
          severity: 'error',
          summary: 'Erro',
          detail: 'Erro ao excluir CMS',
          life: 3000
        })
      }
    }
  })
}

onMounted(() => {
  loadCMS()
})
</script>

<style scoped>
.card {
  border: 1px solid #dee2e6;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.card-body {
  padding: 20px;
}

.main-content-label {
  font-size: 18px;
  font-weight: 600;
  color: #495057;
}

.card-sub-title {
  color: #6c757d;
  font-size: 14px;
  margin-bottom: 20px;
}

.d-flex {
  display: flex;
}

.justify-content-between {
  justify-content: space-between;
}

.align-items-center {
  align-items: center;
}

.gap-2 {
  gap: 0.5rem;
}

.mb-4 {
  margin-bottom: 1rem;
}

.screenshot-thumb {
  width: 60px;
  height: 40px;
  object-fit: cover;
  border-radius: 4px;
  cursor: pointer;
  border: 1px solid #ddd;
}

.screenshot-thumb:hover {
  border-color: #007bff;
}

.config-preview {
  max-height: 500px;
  overflow-y: auto;
}

.form-label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #495057;
}

.font-monospace {
  font-family: 'Courier New', monospace;
}
</style>
