<template>
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12 col-md-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Criar Hotel</h6>
            <p class="text-muted card-sub-title">Preencha os dados abaixo para criar um hotel.</p>
          </div>

          <form @submit.prevent="createHotel" class="mt-4">
            <div class="row">
              <!-- Basic Information -->
              <div class="col-md-6">
                <div class="form-group">
                  <label for="hotelName" class="form-label">Nome do Hotel *</label>
                  <InputText
                    id="hotelName"
                    v-model="form.hotel_nome"
                    :class="{ 'p-invalid': errors.hotel_nome }"
                    class="w-full"
                    placeholder="Ex: Meu Hotel"
                  />
                  <small v-if="errors.hotel_nome" class="p-error">{{ errors.hotel_nome }}</small>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <label for="username" class="form-label">Usuário *</label>
                  <InputText
                    id="username"
                    v-model="form.usuario"
                    :class="{ 'p-invalid': errors.usuario }"
                    class="w-full"
                    placeholder="Ex: meuhotel"
                  />
                  <small v-if="errors.usuario" class="p-error">{{ errors.usuario }}</small>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <label for="email" class="form-label">Email do Cliente *</label>
                  <InputText
                    id="email"
                    v-model="form.cliente_email"
                    :class="{ 'p-invalid': errors.cliente_email }"
                    class="w-full"
                    type="email"
                    placeholder="cliente@email.com"
                  />
                  <small v-if="errors.cliente_email" class="p-error">{{ errors.cliente_email }}</small>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <label for="domain" class="form-label">Domínio *</label>
                  <InputText
                    id="domain"
                    v-model="form.hotel_url"
                    :class="{ 'p-invalid': errors.hotel_url }"
                    class="w-full"
                    placeholder="meuhotel.com"
                  />
                  <small v-if="errors.hotel_url" class="p-error">{{ errors.hotel_url }}</small>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <label for="password" class="form-label">Senha *</label>
                  <Password
                    id="password"
                    v-model="form.senha"
                    :class="{ 'p-invalid': errors.senha }"
                    class="w-full"
                    placeholder="Digite a senha"
                    :feedback="false"
                    toggle-mask
                  />
                  <small v-if="errors.senha" class="p-error">{{ errors.senha }}</small>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <label for="plan" class="form-label">Plano *</label>
                  <Dropdown
                    id="plan"
                    v-model="form.plano"
                    :options="plans"
                    option-label="nome"
                    option-value="id"
                    :class="{ 'p-invalid': errors.plano }"
                    class="w-full"
                    placeholder="Selecione um plano"
                  />
                  <small v-if="errors.plano" class="p-error">{{ errors.plano }}</small>
                </div>
              </div>

              <!-- CMS Selection -->
              <div class="col-md-6">
                <div class="form-group">
                  <label for="cms" class="form-label">CMS</label>
                  <Dropdown
                    id="cms"
                    v-model="form.cms"
                    :options="cmsOptions"
                    option-label="nome"
                    option-value="id"
                    class="w-full"
                    placeholder="Selecione uma CMS"
                  />
                </div>
              </div>
            </div>

            <!-- Submit Buttons -->
            <div class="d-flex justify-content-end gap-2 mt-4">
              <Button
                label="Cancelar"
                icon="pi pi-times"
                class="p-button-secondary"
                @click="$router.push('/hotels/list')"
              />
              <Button
                label="Criar Hotel"
                icon="pi pi-plus"
                type="submit"
                :loading="loading"
                class="p-button-primary"
              />
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Dropdown from 'primevue/dropdown'
import Button from 'primevue/button'

// Types
interface HotelForm {
  hotel_nome: string
  usuario: string
  cliente_email: string
  hotel_url: string
  senha: string
  plano: string
  cms: string
}

interface Plan {
  id: string
  nome: string
  vesta_nome: string
}

interface CMS {
  id: string
  nome: string
  tipo: string
}

// Composables
const router = useRouter()
const toast = useToast()

// Reactive data
const loading = ref(false)
const form = reactive<HotelForm>({
  hotel_nome: '',
  usuario: '',
  cliente_email: '',
  hotel_url: '',
  senha: '',
  plano: '',
  cms: '2' // Cosmic CMS por padrão
})

const errors = reactive<Record<string, string>>({})
const plans = ref<Plan[]>([])
const cmsOptions = ref<CMS[]>([
  { id: '1', nome: 'BrainCMS', tipo: 'brain' },
  { id: '2', nome: 'Cosmic CMS', tipo: 'cosmic' }
])

// Methods
const loadPlans = async () => {
  try {
    // TODO: Load plans from API
    plans.value = [
      { id: '1', nome: 'HabboI', vesta_nome: 'HabboI' }
    ]
  } catch (error) {
    console.error('Erro ao carregar planos:', error)
  }
}

const validateForm = (): boolean => {
  errors.hotel_nome = ''
  errors.usuario = ''
  errors.cliente_email = ''
  errors.hotel_url = ''
  errors.senha = ''
  errors.plano = ''

  let isValid = true

  if (!form.hotel_nome.trim()) {
    errors.hotel_nome = 'Nome do hotel é obrigatório'
    isValid = false
  }

  if (!form.usuario.trim()) {
    errors.usuario = 'Usuário é obrigatório'
    isValid = false
  } else if (!/^[a-zA-Z0-9_]+$/.test(form.usuario)) {
    errors.usuario = 'Usuário deve conter apenas letras, números e underscore'
    isValid = false
  }

  if (!form.cliente_email.trim()) {
    errors.cliente_email = 'Email é obrigatório'
    isValid = false
  } else if (!/\S+@\S+\.\S+/.test(form.cliente_email)) {
    errors.cliente_email = 'Email inválido'
    isValid = false
  }

  if (!form.hotel_url.trim()) {
    errors.hotel_url = 'Domínio é obrigatório'
    isValid = false
  } else {
    // Remove protocol and www
    const cleanDomain = form.hotel_url.replace(/^https?:\/\//, '').replace(/^www\./, '')
    form.hotel_url = cleanDomain
  }

  if (!form.senha.trim()) {
    errors.senha = 'Senha é obrigatória'
    isValid = false
  } else if (form.senha.length < 6) {
    errors.senha = 'Senha deve ter pelo menos 6 caracteres'
    isValid = false
  }

  if (!form.plano) {
    errors.plano = 'Plano é obrigatório'
    isValid = false
  }

  return isValid
}

const createHotel = async () => {
  if (!validateForm()) {
    return
  }

  loading.value = true

  try {
    // TODO: Call API to create hotel
    console.log('Criando hotel:', form)

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000))

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: `Hotel "${form.hotel_nome}" criado com sucesso!`,
      life: 5000
    })

    router.push('/hotels/list')
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao criar hotel. Tente novamente.',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadPlans()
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

.form-group {
  margin-bottom: 1.5rem;
}

.form-label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #495057;
}

.w-full {
  width: 100%;
}

.p-error {
  color: #dc3545;
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

.d-flex {
  display: flex;
}

.justify-content-end {
  justify-content: flex-end;
}

.gap-2 {
  gap: 0.5rem;
}

.mt-4 {
  margin-top: 1.5rem;
}
</style>
