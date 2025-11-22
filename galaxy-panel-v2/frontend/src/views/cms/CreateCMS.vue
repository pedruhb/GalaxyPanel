<template>
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12 col-md-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">{{ isEditing ? 'Editar CMS' : 'Adicionar CMS' }}</h6>
            <p class="text-muted card-sub-title">
              {{ isEditing ? 'Edite as informações da CMS.' : 'Preencha os dados para adicionar uma nova CMS.' }}
            </p>
          </div>

          <form @submit.prevent="saveCMS" class="mt-4">
            <div class="row">
              <!-- Basic Information -->
              <div class="col-md-6">
                <div class="form-group">
                  <label for="nome" class="form-label">Nome da CMS *</label>
                  <InputText
                    id="nome"
                    v-model="form.nome"
                    :class="{ 'p-invalid': errors.nome }"
                    class="w-full"
                    placeholder="Ex: Cosmic CMS"
                  />
                  <small v-if="errors.nome" class="p-error">{{ errors.nome }}</small>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <label for="tipo" class="form-label">Tipo *</label>
                  <Dropdown
                    id="tipo"
                    v-model="form.tipo"
                    :options="typeOptions"
                    option-label="label"
                    option-value="value"
                    :class="{ 'p-invalid': errors.tipo }"
                    class="w-full"
                    placeholder="Selecione o tipo"
                  />
                  <small v-if="errors.tipo" class="p-error">{{ errors.tipo }}</small>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <label for="nomeArquivo" class="form-label">Nome do Arquivo *</label>
                  <InputText
                    id="nomeArquivo"
                    v-model="form.nome_arquivo"
                    :class="{ 'p-invalid': errors.nome_arquivo }"
                    class="w-full"
                    placeholder="Ex: cosmic.zip"
                  />
                  <small v-if="errors.nome_arquivo" class="p-error">{{ errors.nome_arquivo }}</small>
                </div>
              </div>

              <div class="col-md-6">
                <div class="form-group">
                  <label for="planoMinimo" class="form-label">Plano Mínimo *</label>
                  <InputText
                    id="planoMinimo"
                    v-model="form.plano_minimo"
                    :class="{ 'p-invalid': errors.plano_minimo }"
                    class="w-full"
                    placeholder="Ex: 1"
                  />
                  <small v-if="errors.plano_minimo" class="p-error">{{ errors.plano_minimo }}</small>
                </div>
              </div>

              <!-- File Upload -->
              <div class="col-md-12">
                <div class="form-group">
                  <label for="arquivo" class="form-label">Arquivo da CMS (ZIP) *</label>
                  <FileUpload
                    ref="fileUploadRef"
                    name="arquivo"
                    :customUpload="true"
                    @uploader="onFileSelect"
                    :fileLimit="1"
                    accept=".zip,application/zip"
                    :maxFileSize="100000000"
                    class="w-full"
                    :class="{ 'p-invalid': errors.arquivo_path }"
                  >
                    <template #empty>
                      <p>Arraste e solte o arquivo ZIP aqui ou clique para selecionar.</p>
                    </template>
                  </FileUpload>
                  <small v-if="errors.arquivo_path" class="p-error">{{ errors.arquivo_path }}</small>
                  <small class="text-muted">Tamanho máximo: 100MB. Apenas arquivos ZIP são aceitos.</small>
                </div>
              </div>

              <!-- Screenshots -->
              <div class="col-md-12">
                <div class="form-group">
                  <label class="form-label">Screenshots (URLs das imagens)</label>
                  <div class="row">
                    <div class="col-md-4">
                      <InputText
                        v-model="form.print1"
                        placeholder="URL da imagem 1"
                        class="w-full"
                      />
                    </div>
                    <div class="col-md-4">
                      <InputText
                        v-model="form.print2"
                        placeholder="URL da imagem 2"
                        class="w-full"
                      />
                    </div>
                    <div class="col-md-4">
                      <InputText
                        v-model="form.print3"
                        placeholder="URL da imagem 3"
                        class="w-full"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Configuration -->
              <div class="col-md-12">
                <div class="form-group">
                  <label for="configPath" class="form-label">Path do Arquivo de Configuração *</label>
                  <InputText
                    id="configPath"
                    v-model="form.config_path"
                    :class="{ 'p-invalid': errors.config_path }"
                    class="w-full"
                    placeholder="Ex: config.php"
                  />
                  <small v-if="errors.config_path" class="p-error">{{ errors.config_path }}</small>
                </div>
              </div>

              <div class="col-md-12">
                <div class="form-group">
                  <label for="configContent" class="form-label">Conteúdo da Configuração *</label>
                  <Textarea
                    id="configContent"
                    v-model="form.config_content"
                    :class="{ 'p-invalid': errors.config_content }"
                    class="w-full font-monospace"
                    rows="15"
                    placeholder="Cole aqui o conteúdo do arquivo de configuração. Use variáveis como {{nomeHotel}}, {{urlHotel}}, {{usuarioHotel}}, {{senhaHotel}}"
                  />
                  <small v-if="errors.config_content" class="p-error">{{ errors.config_content }}</small>
                  <small class="text-muted">
                    Variáveis disponíveis: {{nomeHotel}}, {{urlHotel}}, {{usuarioHotel}}, {{senhaHotel}}, {{portaTCP}}, {{portaMUS}}, {{portaNitro}}
                  </small>
                </div>
              </div>
            </div>

            <!-- Submit Buttons -->
            <div class="d-flex justify-content-end gap-2 mt-4">
              <Button
                label="Cancelar"
                icon="pi pi-times"
                class="p-button-secondary"
                @click="$router.push('/cms/list')"
              />
              <Button
                :label="isEditing ? 'Atualizar CMS' : 'Criar CMS'"
                icon="pi pi-save"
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
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Dropdown from 'primevue/dropdown'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'

// Types
interface CMSForm {
  nome: string
  tipo: 'cosmic' | 'brain'
  nome_arquivo: string
  plano_minimo: string
  arquivo_path: string
  print1?: string
  print2?: string
  print3?: string
  config_path: string
  config_content: string
}

// Composables
const route = useRoute()
const router = useRouter()
const toast = useToast()

// Refs
const fileUploadRef = ref()

// Reactive data
const loading = ref(false)
const isEditing = ref(false)
const selectedFile = ref<File | null>(null)
const form = reactive<CMSForm>({
  nome: '',
  tipo: 'cosmic',
  nome_arquivo: '',
  plano_minimo: '1',
  arquivo_path: '',
  print1: '',
  print2: '',
  print3: '',
  config_path: 'config.php',
  config_content: '<?php\n\n// Configuração da CMS\n\n$hotelName = "{{nomeHotel}}";\n$hotelUrl = "{{urlHotel}}";\n$username = "{{usuarioHotel}}";\n$password = "{{senhaHotel}}";\n\n?>'
})

const errors = reactive<Record<string, string>>({})
const typeOptions = [
  { label: 'Cosmic', value: 'cosmic' },
  { label: 'Brain', value: 'brain' }
]

// Methods
const validateForm = (): boolean => {
  errors.nome = ''
  errors.tipo = ''
  errors.nome_arquivo = ''
  errors.plano_minimo = ''
  errors.arquivo_path = ''
  errors.config_path = ''
  errors.config_content = ''

  let isValid = true

  if (!form.nome.trim()) {
    errors.nome = 'Nome da CMS é obrigatório'
    isValid = false
  }

  if (!form.tipo) {
    errors.tipo = 'Tipo é obrigatório'
    isValid = false
  }

  if (!form.nome_arquivo.trim()) {
    errors.nome_arquivo = 'Nome do arquivo é obrigatório'
    isValid = false
  }

  if (!form.plano_minimo.trim()) {
    errors.plano_minimo = 'Plano mínimo é obrigatório'
    isValid = false
  }

  if (!isEditing.value && !selectedFile.value) {
    errors.arquivo_path = 'Arquivo da CMS é obrigatório'
    isValid = false
  }

  if (!form.config_path.trim()) {
    errors.config_path = 'Path do arquivo de configuração é obrigatório'
    isValid = false
  }

  if (!form.config_content.trim()) {
    errors.config_content = 'Conteúdo da configuração é obrigatório'
    isValid = false
  }

  return isValid
}

const onFileSelect = (event: any) => {
  selectedFile.value = event.files[0]
  form.arquivo_path = event.files[0].name
}

const saveCMS = async () => {
  if (!validateForm()) {
    return
  }

  loading.value = true

  try {
    const formData = new FormData()

    // Basic fields
    formData.append('nome', form.nome)
    formData.append('tipo', form.tipo)
    formData.append('nome_arquivo', form.nome_arquivo)
    formData.append('plano_minimo', form.plano_minimo)
    formData.append('config_path', form.config_path)
    formData.append('config_content', form.config_content)

    // Optional screenshots
    if (form.print1) formData.append('print1', form.print1)
    if (form.print2) formData.append('print2', form.print2)
    if (form.print3) formData.append('print3', form.print3)

    // File
    if (selectedFile.value) {
      formData.append('arquivo', selectedFile.value)
    }

    // TODO: Call API to save CMS
    console.log('Saving CMS:', form)

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000))

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: `CMS "${form.nome}" ${isEditing.value ? 'atualizada' : 'criada'} com sucesso!`,
      life: 3000
    })

    router.push('/cms/list')
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao salvar CMS. Tente novamente.',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const loadCMS = async (id: string) => {
  try {
    // TODO: Load CMS data from API
    console.log('Loading CMS:', id)
    // For now, just set editing mode
    isEditing.value = true
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar CMS',
      life: 3000
    })
  }
}

onMounted(() => {
  const cmsId = route.params.id as string
  if (cmsId) {
    loadCMS(cmsId)
  }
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

.text-muted {
  color: #6c757d;
  font-size: 0.875rem;
}

.font-monospace {
  font-family: 'Courier New', monospace;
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
