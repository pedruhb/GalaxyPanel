<template>
  <div class="row row-sm">
    <div class="col-lg-12 mt-xl-4">
      <div class="card custom-card overflow-hidden">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Hotéis hospedados</h6>
            <p class="text-muted card-sub-title">Veja abaixo os hotéis hospedados no servidor.</p>
          </div>

          <!-- Filters and Actions -->
          <div class="d-flex justify-content-between align-items-center mb-4">
            <div class="d-flex gap-2">
              <Button
                label="Criar Hotel"
                icon="pi pi-plus"
                @click="$router.push('/hotels/create')"
                class="p-button-sm"
              />
              <Button
                label="Atualizar"
                icon="pi pi-refresh"
                @click="loadHotels"
                :loading="loading"
                class="p-button-secondary p-button-sm"
              />
            </div>
            <div class="d-flex gap-2">
              <InputText
                v-model="searchTerm"
                placeholder="Buscar hotéis..."
                class="p-inputtext-sm"
                style="width: 250px"
              />
              <Dropdown
                v-model="statusFilter"
                :options="statusOptions"
                option-label="label"
                option-value="value"
                placeholder="Filtrar por status"
                class="p-dropdown-sm"
                style="width: 150px"
              />
            </div>
          </div>

          <!-- Hotels Table -->
          <DataTable
            :value="filteredHotels"
            :loading="loading"
            paginator
            :rows="10"
            :rows-per-page-options="[10, 25, 50]"
            table-style="min-width: 50rem"
            class="p-datatable-sm"
          >
            <Column field="id" header="ID" style="width: 80px"></Column>
            <Column field="hotel_nome" header="Nome do Hotel"></Column>
            <Column field="usuario" header="Usuário"></Column>
            <Column field="hotel_url" header="URL"></Column>
            <Column field="cliente_email" header="Email"></Column>
            <Column header="Dono" style="width: 120px">
              <template #body="slotProps">
                <div class="owner-info" v-if="slotProps.data.owner">
                  <Badge
                    :value="slotProps.data.owner.type === 'admin' ? 'Admin' : 'Revendedor'"
                    :severity="slotProps.data.owner.type === 'admin' ? 'info' : 'warning'"
                    class="owner-badge"
                  />
                  <div class="owner-name">{{ slotProps.data.owner.name }}</div>
                </div>
                <div v-else class="owner-info">
                  <Badge value="Admin" severity="info" class="owner-badge" />
                  <div class="owner-name">Administrador</div>
                </div>
              </template>
            </Column>
            <Column header="Status">
              <template #body="slotProps">
                <Badge
                  :value="getStatusLabel(slotProps.data.bloqueado)"
                  :severity="getStatusSeverity(slotProps.data.bloqueado)"
                />
              </template>
            </Column>
            <Column field="data_criacao" header="Data de Criação">
              <template #body="slotProps">
                {{ formatDate(slotProps.data.data_criacao) }}
              </template>
            </Column>
            <Column header="Ações" style="width: 280px">
              <template #body="slotProps">
                <div class="d-flex gap-1 flex-wrap">
                  <Button
                    v-if="slotProps.data.bloqueado === 'nao'"
                    label="Suspender"
                    icon="pi pi-ban"
                    class="p-button-danger p-button-sm"
                    @click="suspendHotel(slotProps.data)"
                  />
                  <Button
                    v-else
                    label="Ativar"
                    icon="pi pi-check"
                    class="p-button-success p-button-sm"
                    @click="activateHotel(slotProps.data)"
                  />
                  <Button
                    label="Editar"
                    icon="pi pi-pencil"
                    class="p-button-warning p-button-sm"
                    @click="editHotel(slotProps.data)"
                  />
                  <Button
                    label="Login"
                    icon="pi pi-sign-in"
                    class="p-button-info p-button-sm"
                    @click="impersonateUser(slotProps.data)"
                    v-tooltip="'Fazer login como este usuário'"
                  />
                  <Button
                    label="Excluir"
                    icon="pi pi-trash"
                    class="p-button-danger p-button-sm"
                    @click="deleteHotel(slotProps.data)"
                  />
                </div>
              </template>
            </Column>
          </DataTable>
        </div>
      </div>
    </div>
  </div>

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
import ConfirmDialog from 'primevue/confirmdialog'
import { auditService } from '@/services/auditService'

// Types
interface Owner {
  type: 'admin' | 'reseller'
  id: number
  name: string
  account_id?: number
}

interface Hotel {
  id: number
  hotel_nome: string
  usuario: string
  hotel_url: string
  cliente_email: string
  bloqueado: 'sim' | 'nao'
  data_criacao: string
  plano: string
  porta_tcp: string
  porta_mus: string
  porta_nitro: string
  owner?: Owner
}

// Composables
const confirm = useConfirm()
const toast = useToast()

// Reactive data
const loading = ref(false)
const searchTerm = ref('')
const statusFilter = ref('')
const hotels = ref<Hotel[]>([])

// Computed
const filteredHotels = computed(() => {
  let filtered = hotels.value

  if (searchTerm.value) {
    filtered = filtered.filter(hotel =>
      hotel.hotel_nome.toLowerCase().includes(searchTerm.value.toLowerCase()) ||
      hotel.usuario.toLowerCase().includes(searchTerm.value.toLowerCase()) ||
      hotel.hotel_url.toLowerCase().includes(searchTerm.value.toLowerCase())
    )
  }

  if (statusFilter.value !== '') {
    filtered = filtered.filter(hotel => hotel.bloqueado === statusFilter.value)
  }

  return filtered
})

const statusOptions = [
  { label: 'Todos', value: '' },
  { label: 'Ativo', value: 'nao' },
  { label: 'Suspenso', value: 'sim' }
]

// Methods
const loadHotels = async () => {
  loading.value = true
  try {
    // TODO: Load hotels from API
    // For now, using mock data
    hotels.value = [
      {
        id: 1,
        hotel_nome: 'Sandbox',
        usuario: 'sandbox',
        hotel_url: 'sandbox.test',
        cliente_email: 'sandbox@gmail.com',
        bloqueado: 'nao',
        data_criacao: '1665752381',
        plano: '1',
        porta_tcp: '3500',
        porta_mus: '3501',
        porta_nitro: '3502'
      },
      {
        id: 2,
        hotel_nome: 'Teste',
        usuario: 'teste',
        hotel_url: 'teste.test',
        cliente_email: 'teste@gmail.com',
        bloqueado: 'sim',
        data_criacao: '1665752551',
        plano: '1',
        porta_tcp: '3503',
        porta_mus: '3504',
        porta_nitro: '3505'
      }
    ]
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar hotéis',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const getStatusLabel = (bloqueado: string) => {
  return bloqueado === 'sim' ? 'Suspenso' : 'Ativo'
}

const getStatusSeverity = (bloqueado: string) => {
  return bloqueado === 'sim' ? 'danger' : 'success'
}

const formatDate = (timestamp: string) => {
  const date = new Date(parseInt(timestamp) * 1000)
  return date.toLocaleDateString('pt-BR')
}

const suspendHotel = (hotel: Hotel) => {
  confirm.require({
    message: `Tem certeza que deseja suspender o hotel "${hotel.hotel_nome}"?`,
    header: 'Confirmar Suspensão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Sim, suspender',
    rejectLabel: 'Cancelar',
    accept: async () => {
      try {
        // TODO: Call API to suspend hotel
        hotel.bloqueado = 'sim'
        toast.add({
          severity: 'success',
          summary: 'Sucesso',
          detail: `Hotel "${hotel.hotel_nome}" foi suspenso`,
          life: 3000
        })
      } catch (error) {
        toast.add({
          severity: 'error',
          summary: 'Erro',
          detail: 'Erro ao suspender hotel',
          life: 3000
        })
      }
    }
  })
}

const activateHotel = (hotel: Hotel) => {
  confirm.require({
    message: `Tem certeza que deseja ativar o hotel "${hotel.hotel_nome}"?`,
    header: 'Confirmar Ativação',
    icon: 'pi pi-check-circle',
    acceptLabel: 'Sim, ativar',
    rejectLabel: 'Cancelar',
    accept: async () => {
      try {
        // TODO: Call API to activate hotel
        hotel.bloqueado = 'nao'
        toast.add({
          severity: 'success',
          summary: 'Sucesso',
          detail: `Hotel "${hotel.hotel_nome}" foi ativado`,
          life: 3000
        })
      } catch (error) {
        toast.add({
          severity: 'error',
          summary: 'Erro',
          detail: 'Erro ao ativar hotel',
          life: 3000
        })
      }
    }
  })
}

const editHotel = (hotel: Hotel) => {
  // TODO: Navigate to edit page
  console.log('Edit hotel:', hotel)
}

const deleteHotel = (hotel: Hotel) => {
  confirm.require({
    message: `Tem certeza que deseja excluir permanentemente o hotel "${hotel.hotel_nome}"? Esta ação não pode ser desfeita.`,
    header: 'Confirmar Exclusão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Sim, excluir',
    rejectLabel: 'Cancelar',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        // TODO: Call API to delete hotel
        const index = hotels.value.findIndex(h => h.id === hotel.id)
        if (index > -1) {
          hotels.value.splice(index, 1)
        }
        toast.add({
          severity: 'success',
          summary: 'Sucesso',
          detail: `Hotel "${hotel.hotel_nome}" foi excluído`,
          life: 3000
        })
      } catch (error) {
        toast.add({
          severity: 'error',
          summary: 'Erro',
          detail: 'Erro ao excluir hotel',
          life: 3000
        })
      }
    }
  })
}

// Impersonate user (login as user)
const impersonateUser = async (hotel: Hotel) => {
  try {
    const result = await confirm.require({
      message: `Deseja fazer login como o usuário "${hotel.usuario}" do hotel "${hotel.hotel_nome}"?`,
      header: 'Confirmação de Personificação',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sim, fazer login',
      rejectLabel: 'Cancelar',
      accept: async () => {
        try {
          const response = await auditService.startImpersonationViaServer(hotel.id)

          if (response.success) {
            toast.add({
              severity: 'success',
              summary: 'Personificação iniciada',
              detail: `Login realizado como usuário do hotel "${hotel.hotel_nome}"`,
              life: 5000
            })

            // Store impersonation session
            localStorage.setItem('impersonation_session', JSON.stringify({
              token: response.data.impersonation_token,
              target_user: response.data.target_user,
              expires_at: response.data.session.expires_at
            }))

            // Reload page to apply impersonation
            setTimeout(() => {
              window.location.reload()
            }, 2000)
          }
        } catch (error) {
          toast.add({
            severity: 'error',
            summary: 'Erro',
            detail: 'Erro ao iniciar personificação',
            life: 3000
          })
        }
      }
    })
  } catch (error) {
    console.error('Erro na confirmação de personificação:', error)
  }
}

onMounted(() => {
  loadHotels()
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

.owner-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.owner-badge {
  font-size: 10px;
  padding: 2px 6px;
}

.owner-name {
  font-size: 11px;
  color: #666;
  text-align: center;
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.flex-wrap {
  flex-wrap: wrap;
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
</style>
