<template>
  <!-- Row -->
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12 col-md-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Gestão de Banco de Dados</h6>
            <p class="text-muted card-sub-title">Gerencie os releases de banco de dados disponíveis para instalação.</p>
          </div>

          <!-- Botão adicionar -->
          <div class="mb-4">
            <button class="btn ripple btn-main-primary" @click="showUploadModal = true">
              <i class="fas fa-upload mr-2"></i>
              Adicionar Novo Banco
            </button>
          </div>

          <!-- Alertas -->
          <div v-if="successMessage" class="alert alert-solid-success mg-b-0" role="alert">
            <button aria-label="Close" class="close" data-dismiss="alert" type="button" @click="successMessage = ''">
              <span aria-hidden="true">&times;</span>
            </button>
            <strong>Sucesso!</strong> {{ successMessage }}
          </div>

          <!-- Lista de bancos -->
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
                <tr v-for="db in databases" :key="db.id" :class="{ 'table-primary': db.is_default }">
                  <td class="text-primary">
                    <div class="d-flex align-items-center">
                      <div class="db-icon mr-3">
                        <i class="fas fa-database"></i>
                      </div>
                      <div>
                        <strong>{{ db.nome }}</strong>
                        <br>
                        <small class="text-muted">{{ db.descricao }}</small>
                        <span v-if="db.is_default" class="badge badge-primary ml-2">Padrão</span>
                      </div>
                    </div>
                  </td>
                  <td class="text-primary">{{ db.versao }}</td>
                  <td class="text-primary">{{ db.tamanho }}</td>
                  <td class="text-primary">{{ formatDate(db.data_upload) }}</td>
                  <td class="text-primary">
                    <span :class="getStatusBadgeClass(db.status)">
                      {{ db.status === 'ativo' ? 'Ativo' : 'Inativo' }}
                    </span>
                  </td>
                  <td class="text-primary">
                    <button @click="downloadDB(db.id)" class="btn-action mr-2">
                      <i class="fas fa-download"></i> Download
                    </button>
                    <button v-if="!db.is_default" @click="setAsDefault(db.id)" class="btn-action mr-2">
                      <i class="fas fa-star"></i> Tornar Padrão
                    </button>
                    <button @click="toggleStatus(db.id)" class="btn-action mr-2">
                      <i :class="db.status === 'ativo' ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                      {{ db.status === 'ativo' ? 'Desativar' : 'Ativar' }}
                    </button>
                    <button @click="deleteDB(db.id)" class="btn-action btn-danger">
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

  <!-- Modal de upload -->
  <div class="modal fade" :class="{ 'show d-block': showUploadModal }" tabindex="-1" role="dialog">
    <div class="modal-dialog modal-lg" role="document">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">Adicionar Novo Banco de Dados</h5>
          <button type="button" class="close" @click="closeModal">
            <span>&times;</span>
          </button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleUploadDB">
            <div class="row">
              <div class="col-md-6">
                <div class="form-group">
                  <label>Nome do Banco</label>
                  <input
                    type="text"
                    class="form-control"
                    v-model="dbForm.nome"
                    placeholder="Ex: Release Arcturus"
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
                    v-model="dbForm.versao"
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
                    v-model="dbForm.descricao"
                    rows="3"
                    placeholder="Descrição do banco de dados..."
                    required
                  ></textarea>
                </div>
              </div>
              <div class="col-md-12">
                <div class="form-group">
                  <label>Arquivo SQL</label>
                  <input
                    type="file"
                    class="form-control"
                    @change="handleFileSelect"
                    accept=".sql,.zip"
                    required
                  >
                  <small class="text-muted">Selecione um arquivo SQL ou ZIP contendo o banco</small>
                </div>
              </div>
            </div>

            <div class="form-group text-right">
              <button type="button" class="btn btn-secondary mr-2" @click="closeModal">Cancelar</button>
              <button class="btn ripple btn-main-primary" :disabled="uploading" type="submit">
                <span v-if="uploading" class="spinner-border spinner-border-sm mr-2" role="status"></span>
                {{ uploading ? 'Enviando...' : 'Enviar Banco' }}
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

interface Database {
  id: number
  nome: string
  versao: string
  descricao: string
  tamanho: string
  data_upload: number
  status: 'ativo' | 'inativo'
  is_default: boolean
}

const databases = ref<Database[]>([])
const showUploadModal = ref(false)
const uploading = ref(false)
const successMessage = ref('')
const errorMessage = ref('')

const dbForm = reactive({
  nome: '',
  versao: '',
  descricao: '',
  arquivo: null as File | null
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
    dbForm.arquivo = file
  }
}

const closeModal = () => {
  showUploadModal.value = false
  dbForm.nome = ''
  dbForm.versao = ''
  dbForm.descricao = ''
  dbForm.arquivo = null
}

const handleUploadDB = async () => {
  if (uploading.value) return

  uploading.value = true
  successMessage.value = ''

  try {
    // Simulação do upload
    await new Promise(resolve => setTimeout(resolve, 1500))

    const newDB: Database = {
      id: Date.now(),
      nome: dbForm.nome,
      versao: dbForm.versao,
      descricao: dbForm.descricao,
      tamanho: dbForm.arquivo ? (dbForm.arquivo.size / 1024 / 1024).toFixed(2) + ' MB' : '0 MB',
      data_upload: Date.now(),
      status: 'ativo',
      is_default: false
    }

    databases.value.unshift(newDB)
    successMessage.value = 'Banco de dados enviado com sucesso!'
    closeModal()
  } catch (error) {
    errorMessage.value = 'Erro ao enviar banco de dados.'
  } finally {
    uploading.value = false
  }
}

const downloadDB = async (dbId: number) => {
  console.log('Download DB:', dbId)
}

const setAsDefault = async (dbId: number) => {
  databases.value.forEach(db => {
    db.is_default = db.id === dbId
  })
  successMessage.value = 'Banco definido como padrão!'
}

const toggleStatus = async (dbId: number) => {
  const db = databases.value.find(d => d.id === dbId)
  if (db) {
    db.status = db.status === 'ativo' ? 'inativo' : 'ativo'
  }
}

const deleteDB = async (dbId: number) => {
  if (!confirm('Tem certeza que deseja excluir este banco?')) {
    return
  }
  databases.value = databases.value.filter(d => d.id !== dbId)
  successMessage.value = 'Banco excluído com sucesso!'
}

const loadDatabases = async () => {
  databases.value = [
    {
      id: 1,
      nome: 'Arcturus Release 2.0',
      versao: '2.0.1',
      descricao: 'Release completa do Arcturus com todas as tabelas',
      tamanho: '5.2 MB',
      data_upload: Date.now() - 86400000,
      status: 'ativo',
      is_default: true
    },
    {
      id: 2,
      nome: 'PlusEMU Release',
      versao: '1.4.0',
      descricao: 'Release compatível com PlusEMU',
      tamanho: '3.8 MB',
      data_upload: Date.now() - 172800000,
      status: 'ativo',
      is_default: false
    }
  ]
}

onMounted(() => {
  loadDatabases()
})
</script>

<style scoped>
.table-primary {
  background-color: rgba(98, 89, 202, 0.05);
}

.db-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.badge-primary {
  background-color: #6259ca;
  color: white;
}

.badge-success {
  background-color: #10b981;
  color: white;
}

.badge-secondary {
  background-color: #64748b;
  color: white;
}
</style>
