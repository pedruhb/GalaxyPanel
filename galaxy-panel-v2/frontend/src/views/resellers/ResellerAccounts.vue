<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Contas de Revendedor</h4>
            <div class="card-options">
              <Button
                label="Nova Conta"
                icon="pi pi-plus"
                @click="showCreateDialog = true"
                class="p-button-success"
              />
            </div>
          </div>
          <div class="card-body">
            <DataTable
              :value="accounts"
              :loading="loading"
              paginator
              :rows="10"
              :totalRecords="totalAccounts"
              @page="onPage($event)"
              responsiveLayout="scroll"
            >
              <Column field="username" header="Username" sortable>
                <template #body="slotProps">
                  <span class="font-weight-bold">{{ slotProps.data.username }}</span>
                </template>
              </Column>
              <Column field="email" header="Email" sortable />
              <Column header="Plano">
                <template #body="slotProps">
                  <Badge
                    :value="slotProps.data.plan.name"
                    severity="info"
                    v-tooltip="slotProps.data.plan.description"
                  />
                </template>
              </Column>
              <Column header="Uso">
                <template #body="slotProps">
                  <div class="usage-info">
                    <small>Hotéis: {{ slotProps.data.used_hotels }}/{{ slotProps.data.plan.max_hotels }}</small><br>
                    <small>Disco: {{ formatBytes(slotProps.data.used_disk_space * 1024 * 1024) }}/{{ formatBytes(slotProps.data.plan.max_disk_space * 1024 * 1024) }}</small>
                  </div>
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
              <Column header="Ações">
                <template #body="slotProps">
                  <Button
                    icon="pi pi-eye"
                    class="p-button-rounded p-button-info p-mr-2"
                    @click="viewAccount(slotProps.data)"
                    v-tooltip="'Ver detalhes'"
                  />
                  <Button
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-mr-2"
                    @click="editAccount(slotProps.data)"
                    v-tooltip="'Editar'"
                  />
                  <Button
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-danger"
                    @click="confirmDeleteAccount(slotProps.data)"
                    v-tooltip="'Excluir'"
                  />
                </template>
              </Column>
            </DataTable>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Criar/Editar Conta -->
    <Dialog
      :header="editingAccount ? 'Editar Conta' : 'Nova Conta de Revendedor'"
      v-model:visible="showCreateDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div class="p-fluid">
        <div v-if="!editingAccount" class="p-field">
          <label for="username">Username</label>
          <InputText
            id="username"
            v-model="accountForm.username"
            :class="{ 'p-invalid': errors.username }"
            placeholder="ex: revendedor1"
          />
          <small v-if="errors.username" class="p-error">{{ errors.username[0] }}</small>
        </div>

        <div class="p-field">
          <label for="email">Email</label>
          <InputText
            id="email"
            v-model="accountForm.email"
            :class="{ 'p-invalid': errors.email }"
            type="email"
          />
          <small v-if="errors.email" class="p-error">{{ errors.email[0] }}</small>
        </div>

        <div v-if="!editingAccount" class="p-field">
          <label for="plan_id">Plano</label>
          <Dropdown
            id="plan_id"
            v-model="accountForm.plan_id"
            :options="plans"
            optionLabel="name"
            optionValue="id"
            placeholder="Selecione um plano"
            :class="{ 'p-invalid': errors.plan_id }"
          />
          <small v-if="errors.plan_id" class="p-error">{{ errors.plan_id[0] }}</small>
        </div>

        <div v-if="!editingAccount" class="p-field">
          <label for="password">Senha</label>
          <Password
            id="password"
            v-model="accountForm.password"
            :class="{ 'p-invalid': errors.password }"
            placeholder="Digite uma senha segura"
            :feedback="false"
            toggleMask
          />
          <small v-if="errors.password" class="p-error">{{ errors.password[0] }}</small>
        </div>

        <div v-if="editingAccount" class="p-field">
          <label for="is_active">Status</label>
          <Dropdown
            id="is_active"
            v-model="accountForm.is_active"
            :options="statusOptions"
            optionLabel="label"
            optionValue="value"
            placeholder="Selecione o status"
          />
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
          :label="editingAccount ? 'Atualizar' : 'Criar'"
          icon="pi pi-check"
          :loading="saving"
          @click="saveAccount"
        />
      </template>
    </Dialog>

    <!-- Dialog Visualizar Conta -->
    <Dialog
      header="Detalhes da Conta"
      v-model:visible="showViewDialog"
      modal
      :style="{ width: '700px' }"
    >
      <div v-if="viewingAccount" class="account-details">
        <div class="p-grid">
          <div class="p-col-6">
            <h6>Informações Básicas</h6>
            <p><strong>Username:</strong> {{ viewingAccount.username }}</p>
            <p><strong>Email:</strong> {{ viewingAccount.email }}</p>
            <p><strong>Status:</strong>
              <Badge
                :value="viewingAccount.is_active ? 'Ativo' : 'Inativo'"
                :severity="viewingAccount.is_active ? 'success' : 'danger'"
                class="p-ml-2"
              />
            </p>
            <p><strong>Criado em:</strong> {{ formatDate(viewingAccount.created_at) }}</p>
          </div>

          <div class="p-col-6">
            <h6>Plano e Uso</h6>
            <p><strong>Plano:</strong> {{ viewingAccount.plan.name }}</p>
            <p><strong>Hotéis:</strong> {{ viewingAccount.used_hotels }}/{{ viewingAccount.plan.max_hotels }}</p>
            <p><strong>Disco:</strong> {{ formatBytes(viewingAccount.used_disk_space * 1024 * 1024) }}/{{ formatBytes(viewingAccount.plan.max_disk_space * 1024 * 1024) }}</p>

            <div class="p-mt-3">
              <h6>Uso de Recursos</h6>
              <div class="progress-bars">
                <div>
                  <small>Hotéis: {{ Math.round((viewingAccount.used_hotels / viewingAccount.plan.max_hotels) * 100) }}%</small>
                  <ProgressBar :value="(viewingAccount.used_hotels / viewingAccount.plan.max_hotels) * 100" />
                </div>
                <div class="p-mt-2">
                  <small>Disco: {{ Math.round((viewingAccount.used_disk_space / viewingAccount.plan.max_disk_space) * 100) }}%</small>
                  <ProgressBar :value="(viewingAccount.used_disk_space / viewingAccount.plan.max_disk_space) * 100" />
                </div>
              </div>
            </div>
          </div>
        </div>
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
        <span>Tem certeza que deseja excluir a conta <b>{{ accountToDelete?.username }}</b>?</span>
      </div>
      <div class="p-mt-3">
        <small class="p-text-secondary">
          Esta ação não pode ser desfeita. Todos os hotéis criados por este revendedor serão mantidos.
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
          @click="deleteAccount"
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
import Password from 'primevue/password'
import Dropdown from 'primevue/dropdown'
import Badge from 'primevue/badge'
import ProgressBar from 'primevue/progressbar'
import Toast from 'primevue/toast'

import { resellerService } from '@/services/resellerService'
import type { ResellerAccount, ResellerPlan } from '@/types'

const toast = useToast()

// Estado
const loading = ref(false)
const saving = ref(false)
const deleting = ref(false)
const showCreateDialog = ref(false)
const showViewDialog = ref(false)
const showDeleteDialog = ref(false)
const editingAccount = ref<ResellerAccount | null>(null)
const viewingAccount = ref<ResellerAccount | null>(null)
const accountToDelete = ref<ResellerAccount | null>(null)

// Dados
const accounts = ref<ResellerAccount[]>([])
const plans = ref<ResellerPlan[]>([])
const totalAccounts = ref(0)
const currentPage = ref(0)

// Formulário
const accountForm = reactive({
  username: '',
  email: '',
  password: '',
  plan_id: null as number | null,
  is_active: true
})

const errors = reactive<Record<string, string[]>>({})

// Opções
const statusOptions = [
  { label: 'Ativo', value: true },
  { label: 'Inativo', value: false }
]

// Métodos
const loadAccounts = async (page = 0) => {
  loading.value = true
  try {
    const result = await resellerService.getAccounts(page + 1, 10)
    accounts.value = result.accounts
    totalAccounts.value = result.total
  } catch (error) {
    console.error('Erro ao carregar contas:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar contas de revendedor',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const loadPlans = async () => {
  try {
    plans.value = await resellerService.getPlans()
  } catch (error) {
    console.error('Erro ao carregar planos:', error)
  }
}

const onPage = (event: any) => {
  currentPage.value = event.page
  loadAccounts(event.page)
}

const viewAccount = (account: ResellerAccount) => {
  viewingAccount.value = account
  showViewDialog.value = true
}

const editAccount = (account: ResellerAccount) => {
  editingAccount.value = account
  accountForm.username = account.username
  accountForm.email = account.email
  accountForm.plan_id = account.plan_id
  accountForm.is_active = account.is_active
  errors.value = {}
  showCreateDialog.value = true
}

const hideDialog = () => {
  showCreateDialog.value = false
  showViewDialog.value = false
  resetForm()
}

const resetForm = () => {
  accountForm.username = ''
  accountForm.email = ''
  accountForm.password = ''
  accountForm.plan_id = null
  accountForm.is_active = true
  errors.value = {}
  editingAccount.value = null
  viewingAccount.value = null
}

const saveAccount = async () => {
  saving.value = true
  errors.value = {}

  try {
    if (editingAccount.value) {
      await resellerService.updateAccount(editingAccount.value.id, {
        email: accountForm.email,
        plan_id: accountForm.plan_id!,
        is_active: accountForm.is_active
      })

      toast.add({
        severity: 'success',
        summary: 'Sucesso',
        detail: 'Conta atualizada com sucesso',
        life: 3000
      })
    } else {
      await resellerService.createAccount({
        username: accountForm.username,
        email: accountForm.email,
        password: accountForm.password,
        plan_id: accountForm.plan_id!
      })

      toast.add({
        severity: 'success',
        summary: 'Sucesso',
        detail: 'Conta de revendedor criada com sucesso',
        life: 3000
      })
    }

    hideDialog()
    await loadAccounts()
  } catch (error: any) {
    console.error('Erro ao salvar conta:', error)

    if (error.response?.data?.errors) {
      errors.value = error.response.data.errors
    } else {
      toast.add({
        severity: 'error',
        summary: 'Erro',
        detail: error.response?.data?.message || 'Erro ao salvar conta',
        life: 3000
      })
    }
  } finally {
    saving.value = false
  }
}

const confirmDeleteAccount = (account: ResellerAccount) => {
  accountToDelete.value = account
  showDeleteDialog.value = true
}

const deleteAccount = async () => {
  if (!accountToDelete.value) return

  deleting.value = true
  try {
    await resellerService.deleteAccount(accountToDelete.value.id)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Conta excluída com sucesso',
      life: 3000
    })

    showDeleteDialog.value = false
    await loadAccounts()
  } catch (error: any) {
    console.error('Erro ao excluir conta:', error)

    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: error.response?.data?.message || 'Erro ao excluir conta',
      life: 3000
    })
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
  await Promise.all([
    loadAccounts(),
    loadPlans()
  ])
})
</script>

<style scoped>
.p-field {
  margin-bottom: 1.5rem;
}

.usage-info {
  font-size: 0.875rem;
  line-height: 1.2;
}

.account-details h6 {
  margin-bottom: 1rem;
  color: #495057;
}

.account-details p {
  margin-bottom: 0.5rem;
}

.progress-bars > div {
  margin-bottom: 1rem;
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
