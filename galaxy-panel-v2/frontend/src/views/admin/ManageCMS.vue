<template>
  <!-- Row -->
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12 col-md-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Gestão de CMS</h6>
            <p class="text-muted card-sub-title">Gerencie as CMS disponíveis para instalação nos servidores.</p>
          </div>

          <!-- Botão adicionar -->
          <div class="mb-4">
            <button class="btn ripple btn-main-primary" @click="showUploadModal = true">
              <i class="fas fa-upload mr-2"></i>
              Adicionar Nova CMS
            </button>
          </div>

          <!-- Alertas -->
          <div v-if="successMessage" class="alert alert-solid-success mg-b-0" role="alert">
            <button aria-label="Close" class="close" data-dismiss="alert" type="button" @click="successMessage = ''">
              <span aria-hidden="true">&times;</span>
            </button>
            <strong>Sucesso!</strong> {{ successMessage }}
          </div>

          <div v-if="errorMessage" class="alert alert-solid-danger mg-b-0" role="alert">
            <button aria-label="Close" class="close" data-dismiss="alert" type="button" @click="errorMessage = ''">
              <span aria-hidden="true">&times;</span>
            </button>
            <strong>Erro!</strong> {{ errorMessage }}
          </div>

          <!-- Lista de CMS -->
          <div class="table-responsive">
            <table class="table" id="example1">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Versão</th>
                  <th>Tamanho</th>
                  <th>Data Upload</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="cms in cmsList" :key="cms.id">
                  <td class="text-primary">
                    <div class="d-flex align-items-center">
                      <div class="cms-icon mr-3">
                        <i class="fas fa-cube"></i>
                      </div>
                      <div>
                        <strong>{{ cms.nome }}</strong>
                        <br>
                        <small class="text-muted">{{ cms.descricao }}</small>
                      </div>
                    </div>
                  </td>
                  <td class="text-primary">{{ cms.versao }}</td>
                  <td class="text-primary">{{ cms.tamanho }}</td>
                  <td class="text-primary">{{ formatDate(cms.data_upload) }}</td>
                  <td class="text-primary">
                    <span :class="getStatusBadgeClass(cms.status)">
                      {{ cms.status === 'ativo' ? 'Ativo' : 'Inativo' }}
                    </span>
                  </td>
                  <td class="text-primary">
                    <button @click="downloadCMS(cms.id)" class="btn-action mr-2">
                      <i class="fas fa-download"></i> Download
                    </button>
                    <button @click="toggleStatus(cms.id)" class="btn-action mr-2">
                      <i :class="cms.status === 'ativo' ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                      {{ cms.status === 'ativo' ? 'Desativar' : 'Ativar' }}
                    </button>
                    <button @click="deleteCMS(cms.id)" class="btn-action btn-danger">
                      <i class="fas fa-trash"></i> Excluir
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal de upload de CMS -->
  <div class="modal fade" :class="{ 'show d-block': showUploadModal }" tabindex="-1" role="dialog">
    <div class="modal-dialog modal-xl" role="document">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">Adicionar Nova CMS</h5>
          <button type="button" class="close" @click="closeModal">
            <span>&times;</span>
          </button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleUploadCMS">
            <div class="row">
              <div class="col-md-6">
                <div class="form-group">
                  <label>Nome da CMS</label>
                  <input
                    type="text"
                    class="form-control"
                    v-model="cmsForm.nome"
                    placeholder="Ex: Cosmic CMS"
                    required
                  >
                </div>
              </div>
              <div class="col-md-6">
                <div class="form-group">
                  <label>Versão</label>
                  <input
                    type="text"
                    class="form-control"
                    v-model="cmsForm.versao"
                    placeholder="Ex: 2.0.1"
                    required
                  >
                </div>
              </div>
              <div class="col-md-12">
                <div class="form-group">
                  <label>Descrição</label>
                  <textarea
                    class="form-control"
                    v-model="cmsForm.descricao"
                    rows="3"
                    placeholder="Descrição da CMS..."
                    required
                  ></textarea>
                </div>
              </div>
              <div class="col-md-12">
                <div class="form-group">
                  <label>Arquivo Compactado (ZIP)</label>
                  <input
                    type="file"
                    class="form-control"
                    @change="handleFileSelect"
                    accept=".zip"
                    required
                  >
                  <small class="text-muted">Selecione um arquivo ZIP contendo a CMS</small>
                </div>
              </div>
              <div class="col-md-12">
                <div class="form-group">
                  <label>Path do Arquivo de Configuração</label>
                  <input
                    type="text"
                    class="form-control"
                    v-model="cmsForm.config_path"
                    placeholder="Ex: config.php"
                    required
                  >
                  <small class="text-muted">Caminho relativo dentro do ZIP para o arquivo de configuração</small>
                </div>
              </div>
              <div class="col-md-12">
                <div class="form-group">
                  <label>Conteúdo do Arquivo de Configuração</label>
                  <textarea
                    class="form-control"
                    v-model="cmsForm.config_content"
                    rows="10"
                    placeholder="Cole aqui o conteúdo do arquivo de configuração com as variáveis..."
                    required
                  ></textarea>
                  <small class="text-muted">
                    Use variáveis como {hotel_nome}, {hotel_url}, {db_host}, {db_name}, {db_user}, {db_pass}
                  </small>
                </div>
              </div>
              <div class="col-md-12">
                <div class="form-group">
                  <label>Prints/Screenshots (máx. 10)</label>
                  <input
                    type="file"
                    class="form-control"
                    @change="handleScreenshotsSelect"
                    accept="image/*"
                    multiple
                  >
                  <small class="text-muted">Selecione até 10 imagens para demonstração</small>
                </div>
              </div>
            </div>

            <div class="form-group text-right">
              <button type="button" class="btn btn-secondary mr-2" @click="closeModal">Cancelar</button>
              <button class="btn ripple btn-main-primary" :disabled="uploading" type="submit">
                <span v-if="uploading" class="spinner-border spinner-border-sm mr-2" role="status"></span>
                {{ uploading ? 'Enviando...' : 'Enviar CMS' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>

  <!-- Backdrop do modal -->
  <div v-if="showUploadModal" class="modal-backdrop fade show" @click="closeModal"></div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'

interface CMS {
  id: number
  nome: string
  versao: string
  descricao: string
  tamanho: string
  data_upload: number
  status: 'ativo' | 'inativo'
  config_path: string
  screenshots: string[]
}

const cmsList = ref<CMS[]>([])
const showUploadModal = ref(false)
const uploading = ref(false)
const successMessage = ref('')
const errorMessage = ref('')

const cmsForm = reactive({
  nome: '',
  versao: '',
  descricao: '',
  arquivo: null as File | null,
  config_path: '',
  config_content: '',
  screenshots: [] as File[]
})

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleDateString('pt-BR')
}

const getStatusBadgeClass = (status: string) => {
  return status === 'ativo'
    ? 'badge badge-success'
    : 'badge badge-secondary'
}

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    cmsForm.arquivo = file
  }
}

const handleScreenshotsSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files || [])
  cmsForm.screenshots = files.slice(0, 10) // Máximo 10 arquivos
}

const closeModal = () => {
  showUploadModal.value = false
  // Reset form
  cmsForm.nome = ''
  cmsForm.versao = ''
  cmsForm.descricao = ''
  cmsForm.arquivo = null
  cmsForm.config_path = ''
  cmsForm.config_content = ''
  cmsForm.screenshots = []
}

const handleUploadCMS = async () => {
  if (uploading.value) return

  uploading.value = true
  successMessage.value = ''
  errorMessage.value = ''

  try {
    // Validações
    if (!cmsForm.nome || !cmsForm.versao || !cmsForm.descricao || !cmsForm.arquivo || !cmsForm.config_path || !cmsForm.config_content) {
      throw new Error('Todos os campos obrigatórios devem ser preenchidos.')
    }

    // Simulação do upload - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 2000))

    // Adicionar à lista
    const newCMS: CMS = {
      id: Date.now(),
      nome: cmsForm.nome,
      versao: cmsForm.versao,
      descricao: cmsForm.descricao,
      tamanho: cmsForm.arquivo ? (cmsForm.arquivo.size / 1024 / 1024).toFixed(2) + ' MB' : '0 MB',
      data_upload: Date.now(),
      status: 'ativo',
      config_path: cmsForm.config_path,
      screenshots: []
    }

    cmsList.value.unshift(newCMS)
    successMessage.value = 'CMS enviada com sucesso!'
    closeModal()
  } catch (error: any) {
    errorMessage.value = error.message || 'Erro ao enviar CMS.'
  } finally {
    uploading.value = false
  }
}

const downloadCMS = async (cmsId: number) => {
  // Simulação de download
  console.log('Download CMS:', cmsId)
  // Aqui seria implementado o download real
}

const toggleStatus = async (cmsId: number) => {
  const cms = cmsList.value.find(c => c.id === cmsId)
  if (cms) {
    cms.status = cms.status === 'ativo' ? 'inativo' : 'ativo'
    successMessage.value = `CMS ${cms.status === 'ativo' ? 'ativada' : 'desativada'} com sucesso!`
  }
}

const deleteCMS = async (cmsId: number) => {
  if (!confirm('Tem certeza que deseja excluir esta CMS? Esta ação não pode ser desfeita.')) {
    return
  }

  try {
    cmsList.value = cmsList.value.filter(c => c.id !== cmsId)
    successMessage.value = 'CMS excluída com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao excluir CMS.'
  }
}

const loadCMS = async () => {
  try {
    // Dados simulados - será substituído pela API real
    cmsList.value = [
      {
        id: 1,
        nome: 'Cosmic CMS',
        versao: '2.1.0',
        descricao: 'CMS completa para hotéis Habbo com interface moderna',
        tamanho: '45.2 MB',
        data_upload: Date.now() - 86400000,
        status: 'ativo',
        config_path: 'config.php',
        screenshots: []
      },
      {
        id: 2,
        nome: 'Galaxy CMS',
        versao: '1.8.5',
        descricao: 'CMS leve e otimizada para performance',
        tamanho: '32.8 MB',
        data_upload: Date.now() - 172800000,
        status: 'ativo',
        config_path: 'application/config.php',
        screenshots: []
      }
    ]
  } catch (error) {
    errorMessage.value = 'Erro ao carregar lista de CMS.'
  }
}

onMounted(() => {
  loadCMS()
})
</script>

<style scoped>
.main-content-label {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 0.25rem;
}

.card-sub-title {
  font-size: 13px;
  color: #64748b;
  margin-bottom: 1rem;
}

.text-primary {
  color: #6259ca !important;
}

.btn-action {
  background-color: transparent !important;
  border: none;
  padding: 4px 8px;
  color: #9b92ff;
  cursor: pointer;
  font-size: 12px;
  border-radius: 4px;
  transition: all 0.3s ease;
}

.btn-action:hover {
  background: rgba(155, 146, 255, 0.1);
  color: #6259ca;
}

.btn-danger {
  color: #dc2626 !important;
}

.btn-danger:hover {
  color: #b91c1c !important;
  background: rgba(220, 38, 38, 0.1) !important;
}

.cms-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.alert-solid-success {
  background: #d1fae5;
  color: #065f46;
  border: none;
}

.alert-solid-danger {
  background: #fee2e2;
  color: #dc2626;
  border: none;
}

.close {
  background: none;
  border: none;
  font-size: 1.25rem;
  line-height: 1;
  color: inherit;
  opacity: 0.8;
  cursor: pointer;
}

.close:hover {
  opacity: 1;
}

/* Modal styles */
.modal {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1055;
  width: 100%;
  height: 100%;
  overflow: hidden;
  outline: 0;
  display: none;
}

.modal.show {
  display: block;
}

.modal-dialog {
  position: relative;
  width: auto;
  margin: 0.5rem;
  pointer-events: none;
}

.modal-xl {
  max-width: 1140px;
}

.modal-content {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  pointer-events: auto;
  background-color: #fff;
  background-clip: padding-box;
  border: 1px solid rgba(0,0,0,.2);
  border-radius: 0.3rem;
  outline: 0;
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 1rem;
  border-bottom: 1px solid #dee2e6;
  border-top-left-radius: calc(0.3rem - 1px);
  border-top-right-radius: calc(0.3rem - 1px);
}

.modal-title {
  margin-bottom: 0;
  line-height: 1.5;
}

.modal-body {
  position: relative;
  flex: 1 1 auto;
  padding: 1rem;
}

.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1050;
  width: 100vw;
  height: 100vh;
  background-color: #000;
}

.badge {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1;
  text-align: center;
  white-space: nowrap;
  vertical-align: baseline;
  border-radius: 0.25rem;
}

.badge-success {
  background-color: #10b981;
  color: white;
}

.badge-secondary {
  background-color: #64748b;
  color: white;
}

.text-right {
  text-align: right;
}

.mr-2 {
  margin-right: 0.5rem;
}

.mr-3 {
  margin-right: 0.75rem;
}

.d-flex {
  display: flex;
}

.align-items-center {
  align-items: center;
}

.spinner-border-sm {
  width: 1rem;
  height: 1rem;
}

.text-muted {
  color: #6c757d;
}
</style>
