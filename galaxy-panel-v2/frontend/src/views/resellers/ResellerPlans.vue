<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Planos de Revendedor</h4>
            <div class="card-options">
              <Button
                label="Novo Plano"
                icon="pi pi-plus"
                @click="showCreateDialog = true"
                class="p-button-success"
              />
            </div>
          </div>
          <div class="card-body">
            <DataTable
              :value="plans"
              :loading="loading"
              paginator
              :rows="10"
              :totalRecords="totalPlans"
              @page="onPage($event)"
              responsiveLayout="scroll"
            >
              <Column field="name" header="Nome" sortable>
                <template #body="slotProps">
                  <span class="font-weight-bold">{{ slotProps.data.name }}</span>
                </template>
              </Column>
              <Column field="max_hotels" header="Máx. Hotéis" sortable>
                <template #body="slotProps">
                  {{ slotProps.data.max_hotels }}
                </template>
              </Column>
              <Column field="max_disk_space" header="Espaço Disco (MB)" sortable>
                <template #body="slotProps">
                  {{ formatBytes(slotProps.data.max_disk_space * 1024 * 1024) }}
                </template>
              </Column>
              <Column field="price" header="Preço" sortable>
                <template #body="slotProps">
                  R$ {{ slotProps.data.price.toFixed(2) }}
                </template>
              </Column>
              <Column field="is_active" header="Status" sortable>
                <template #body="slotProps">
                  <Badge
                    :value="slotProps.data.is_active ? 'Ativo' : 'Inativo'"
                    :severity="slotProps.data.is_active ? 'success' : 'danger'"
                  />
                </template>
              </Column>
              <Column header="Ações">
                <template #body="slotProps">
                  <Button
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-mr-2"
                    @click="editPlan(slotProps.data)"
                    v-tooltip="'Editar'"
                  />
                  <Button
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-danger"
                    @click="confirmDeletePlan(slotProps.data)"
                    v-tooltip="'Excluir'"
                  />
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Criar/Editar Plano -->
    <Dialog
      :header="editingPlan ? 'Editar Plano' : 'Novo Plano'"
      v-model:visible="showCreateDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div class="p-fluid">
        <div class="p-field">
          <label for="name">Nome do Plano</label>
          <InputText
            id="name"
            v-model="planForm.name"
            :class="{ 'p-invalid': errors.name }"
          />
          <small v-if="errors.name" class="p-error">{{ errors.name[0] }}</small>
        </div>

        <div class="p-field">
          <label for="description">Descrição</label>
          <Textarea
            id="description"
            v-model="planForm.description"
            rows="3"
          />
        </div>

        <div class="p-grid">
          <div class="p-col-6">
            <div class="p-field">
              <label for="max_hotels">Máximo de Hotéis</label>
              <InputNumber
                id="max_hotels"
                v-model="planForm.max_hotels"
                :min="1"
                :max="1000"
                :class="{ 'p-invalid': errors.max_hotels }"
              />
              <small v-if="errors.max_hotels" class="p-error">{{ errors.max_hotels[0] }}</small>
            </div>
          </div>

          <div class="p-col-6">
            <div class="p-field">
              <label for="max_disk_space">Espaço em Disco (MB)</label>
              <InputNumber
                id="max_disk_space"
                v-model="planForm.max_disk_space"
                :min="1"
                :max="100000"
                :class="{ 'p-invalid': errors.max_disk_space }"
              />
              <small v-if="errors.max_disk_space" class="p-error">{{ errors.max_disk_space[0] }}</small>
            </div>
          </div>
        </div>

        <div class="p-field">
          <label for="price">Preço (R$)</label>
          <InputNumber
            id="price"
            v-model="planForm.price"
            mode="currency"
            currency="BRL"
            locale="pt-BR"
            :min="0"
            :max="10000"
            :class="{ 'p-invalid': errors.price }"
          />
          <small v-if="errors.price" class="p-error">{{ errors.price[0] }}</small>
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
          :label="editingPlan ? 'Atualizar' : 'Criar'"
          icon="pi pi-check"
          :loading="saving"
          @click="savePlan"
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
        <span>Tem certeza que deseja excluir o plano <b>{{ planToDelete?.name }}</b>?</span>
      </div>
      <div class="p-mt-3">
        <small class="p-text-secondary">
          Esta ação não pode ser desfeita. Todos os revendedores usando este plano precisarão ser migrados para outro plano primeiro.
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
          @click="deletePlan"
        />
      </template>
    </Dialog>

    <!-- Toast para mensagens -->
    <Toast />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { useToast } from 'primevue/usetoast'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import InputNumber from 'primevue/inputnumber'
import Badge from 'primevue/badge'
import Toast from 'primevue/toast'

import { resellerService } from '@/services/resellerService'
import type { ResellerPlan } from '@/types'

const toast = useToast()

// Estado
const loading = ref(false)
const saving = ref(false)
const deleting = ref(false)
const showCreateDialog = ref(false)
const showDeleteDialog = ref(false)
const editingPlan = ref<ResellerPlan | null>(null)
const planToDelete = ref<ResellerPlan | null>(null)

// Dados
const plans = ref<ResellerPlan[]>([])
const totalPlans = ref(0)
const currentPage = ref(0)

// Formulário
const planForm = reactive({
  name: '',
  description: '',
  max_hotels: 1,
  max_disk_space: 1024,
  price: 0
})

const errors = reactive<Record<string, string[]>>({})

// Métodos
const loadPlans = async (page = 0) => {
  loading.value = true
  try {
    const result = await resellerService.getPlans()
    plans.value = result
    totalPlans.value = result.length
  } catch (error) {
    console.error('Erro ao carregar planos:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar planos',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const onPage = (event: any) => {
  currentPage.value = event.page
  loadPlans(event.page)
}

const showCreateDialogToggle = () => {
  editingPlan.value = null
  resetForm()
  showCreateDialog.value = true
}

const editPlan = (plan: ResellerPlan) => {
  editingPlan.value = plan
  planForm.name = plan.name
  planForm.description = plan.description || ''
  planForm.max_hotels = plan.max_hotels
  planForm.max_disk_space = plan.max_disk_space
  planForm.price = plan.price
  errors.value = {}
  showCreateDialog.value = true
}

const hideDialog = () => {
  showCreateDialog.value = false
  resetForm()
}

const resetForm = () => {
  planForm.name = ''
  planForm.description = ''
  planForm.max_hotels = 1
  planForm.max_disk_space = 1024
  planForm.price = 0
  errors.value = {}
}

const savePlan = async () => {
  saving.value = true
  errors.value = {}

  try {
    if (editingPlan.value) {
      await resellerService.updatePlan(editingPlan.value.id, {
        name: planForm.name,
        description: planForm.description,
        max_hotels: planForm.max_hotels,
        max_disk_space: planForm.max_disk_space,
        price: planForm.price
      })

      toast.add({
        severity: 'success',
        summary: 'Sucesso',
        detail: 'Plano atualizado com sucesso',
        life: 3000
      })
    } else {
      await resellerService.createPlan({
        name: planForm.name,
        description: planForm.description,
        max_hotels: planForm.max_hotels,
        max_disk_space: planForm.max_disk_space,
        price: planForm.price
      })

      toast.add({
        severity: 'success',
        summary: 'Sucesso',
        detail: 'Plano criado com sucesso',
        life: 3000
      })
    }

    hideDialog()
    await loadPlans()
  } catch (error: any) {
    console.error('Erro ao salvar plano:', error)

    if (error.response?.data?.errors) {
      errors.value = error.response.data.errors
    } else {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: error.response?.data?.message || 'Erro ao salvar plano',
        life: 3000
      })
    }
  } finally {
    saving.value = false
  }
}

const confirmDeletePlan = (plan: ResellerPlan) => {
  planToDelete.value = plan
  showDeleteDialog.value = true
}

const deletePlan = async () => {
  if (!planToDelete.value) return

  deleting.value = true
  try {
    await resellerService.deletePlan(planToDelete.value.id)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Plano excluído com sucesso',
      life: 3000
    })

    showDeleteDialog.value = false
    await loadPlans()
  } catch (error: any) {
    console.error('Erro ao excluir plano:', error)

    if (error.response?.data?.message) {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: error.response.data.message,
        life: 3000
      })
    } else {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: 'Erro ao excluir plano',
        life: 3000
      })
    }
  } finally {
    deleting.value = false
  }
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// Inicialização
onMounted(() => {
  loadPlans()
})
</script>

<style scoped>
.p-field {
  margin-bottom: 1.5rem;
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
