<template>
  <!-- Gestão de Banco de Dados - Tema Galaxy -->
  <div class="dashboard-galaxy">
    <!-- Modal de Sucesso/Erro/Confirmação -->
    <GalaxyModal
      :is-open="modal.isOpen"
      :title="modal.title"
      :message="modal.message"
      :type="modal.type"
      :show-cancel="modal.showCancel"
      @close="closeModal"
      @confirm="handleModalConfirm"
      @cancel="closeModal"
    />
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-database mr-2"></i>
        Gestão de Banco de Dados
      </h1>
      <p class="dashboard-subtitle">Gerencie os releases de banco de dados disponíveis para instalação</p>
          </div>


    <!-- Card de Bancos de Dados -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-database"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Bancos Disponíveis</h3>
            <p class="action-description">Gerencie os releases de banco de dados disponíveis para instalação</p>
          </div>
          <button @click="showUploadModal = true" class="btn-galaxy-primary">
            <i class="fas fa-plus"></i>
            Adicionar Banco
          </button>
        </div>
        <div class="action-content">

          <!-- Tabela de Bancos -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy">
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
              <tr v-for="db in databases" :key="db.id">
                <td>
                  <div class="table-content">
                    <div class="db-icon">
                        <i class="fas fa-database"></i>
                      </div>
                      <div>
                      <strong class="table-text">{{ db.nome }}</strong>
                        <br>
                      <small class="table-text-muted">{{ db.descricao }}</small>
                      </div>
                    </div>
                  </td>
                <td><span class="table-text">{{ db.versao }}</span></td>
                <td><span class="table-text">{{ formatFileSize(db.tamanho) }}</span></td>
                <td><span class="table-text-date">{{ formatDate(db.data_upload) }}</span></td>
                <td>
                    <span :class="getStatusBadgeClass(db.status)">
                      {{ db.status === 'ativo' ? 'Ativo' : 'Inativo' }}
                    </span>
                  </td>
                <td>
                  <div class="action-buttons">
                    <button
                      class="btn btn-sm btn-primary"
                      @click="downloadDB(db.id)"
                      title="Download"
                    >
                      <i class="fas fa-download"></i>
                      Download
                    </button>
                    <button
                      @click="editDB(db)"
                      class="btn btn-sm btn-warning"
                      title="Editar"
                    >
                      <i class="fas fa-edit"></i>
                      Editar
                    </button>
                    <button
                      class="btn btn-sm btn-secondary"
                      @click="toggleStatus(db.id)"
                      :title="db.status === 'ativo' ? 'Desativar' : 'Ativar'"
                    >
                      <i :class="db.status === 'ativo' ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                      {{ db.status === 'ativo' ? 'Desativar' : 'Ativar' }}
                    </button>
                    <button
                      @click="deleteDB(db.id)"
                      class="btn btn-sm btn-danger"
                      title="Excluir"
                    >
                      <i class="fas fa-trash"></i>
                      Excluir
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="databases.length === 0">
                <td colspan="6" class="text-center empty-state">
                  <i class="fas fa-inbox"></i>
                  <p>Nenhum banco de dados cadastrado ainda</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>

    <!-- Modal de upload de DB -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showUploadModal" class="cms-modal-overlay" @click="closeUploadModal">
      <div class="cms-modal" @click.stop>
        <div class="cms-modal-header">
          <h3 class="cms-modal-title">
            <i class="fas fa-database mr-2"></i>
            Adicionar Novo Banco
          </h3>
          <button class="cms-modal-close" @click="closeUploadModal">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="cms-modal-body">
          <form @submit.prevent="handleUploadDB">
            <div class="form-grid">
                <div class="form-group">
                <label class="form-label">
                  <i class="fas fa-database"></i> Nome do Banco
                </label>
                  <input
                    type="text"
                  class="form-input"
                    v-model="dbForm.nome"
                  placeholder="Ex: MySQL 8.0"
                    required
                  >
                </div>

                <div class="form-group">
                <label class="form-label">
                  <i class="fas fa-code-branch"></i> Versão
                </label>
                  <input
                    type="text"
                  class="form-input"
                    v-model="dbForm.versao"
                  placeholder="Ex: 8.0.32"
                    required
                  >
                </div>

              <div class="form-group form-group-full">
                <label class="form-label">
                  <i class="fas fa-file-alt"></i> Descrição
                </label>
                  <textarea
                  class="form-input"
                    v-model="dbForm.descricao"
                    rows="3"
                    placeholder="Descrição do banco de dados..."
                    required
                  ></textarea>
              </div>

              <!-- File Upload Melhorado -->
              <div class="form-group form-group-full">
                <label class="form-label">
                  <i class="fas fa-file-code"></i> Arquivo SQL
                </label>
                <div
                  class="file-upload-area"
                  :class="{ 'drag-over': isDragOver }"
                  @dragover.prevent="handleDragOver"
                  @dragleave.prevent="handleDragLeave"
                  @drop.prevent="handleDrop"
                  @click="() => fileInput?.click()"
                >
                  <div class="file-upload-content">
                    <i class="fas fa-file-code file-upload-icon"></i>
                    <div v-if="!dbForm.arquivo">
                      <p class="file-upload-text">
                        <strong>Clique aqui</strong> ou arraste um arquivo SQL
                      </p>
                      <p class="file-upload-hint">Apenas arquivos .sql são aceitos</p>
                    </div>
                    <div v-else class="file-upload-success">
                      <i class="fas fa-check-circle"></i>
                      <p><strong>{{ dbForm.arquivo.name }}</strong></p>
                      <p class="file-size">{{ formatFileSize(dbForm.arquivo.size) }}</p>
                      <button type="button" class="file-remove" @click.stop="removeFile">
                        <i class="fas fa-times"></i>
                      </button>
                </div>
              </div>
                  <input
                    ref="fileInput"
                    type="file"
                    @change="handleFileSelect"
                    accept=".sql"
                    style="display: none"
                  >
                </div>
              </div>
            </div>

            <div class="form-actions">
              <button type="button" @click="closeUploadModal" class="btn-secondary">
                <i class="fas fa-times"></i> Cancelar
              </button>
              <button type="submit" :disabled="uploading" class="btn-primary">
                <i class="fas fa-spinner fa-spin" v-if="uploading"></i>
                <i class="fas fa-upload" v-else></i>
                {{ uploading ? 'Salvando...' : (dbForm.id ? 'Salvar Alterações' : 'Enviar Banco') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import axios from 'axios'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

interface Database {
  id: number
  nome: string
  name: string
  versao: string
  version: string
  descricao: string
  description: string
  tamanho: number
  size: number
  data_upload: number
  status: 'ativo' | 'inativo'
  is_active: boolean
  filename?: string
}

const databases = ref<Database[]>([])
const showUploadModal = ref(false)
const uploading = ref(false)
const isDragOver = ref(false)
// Toast notifications
const { success, error } = useToast()
const fileInput = ref<HTMLInputElement | null>(null)

// API base URL
const API_BASE = '/database'

const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false,
  onConfirm: null as (() => void) | null
})

const showModal = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' | 'confirm' = 'info', showCancel = false, onConfirm: (() => void) | null = null) => {
  modal.value = {
    isOpen: true,
    title,
    message,
    type,
    showCancel,
    onConfirm
  }
}

const closeModal = () => {
  modal.value.isOpen = false
  modal.value.onConfirm = null
}

const handleModalConfirm = () => {
  if (modal.value.onConfirm) {
    modal.value.onConfirm()
  }
  closeModal()
}

const dbForm = reactive({
  id: undefined as number | undefined,
  nome: '',
  versao: '',
  descricao: '',
  arquivo: null as File | null
})

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleDateString('pt-BR')
}

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    dbForm.arquivo = file
  }
}

// Drag & Drop handlers
const handleDragOver = (event: DragEvent) => {
  isDragOver.value = true
}

const handleDragLeave = (event: DragEvent) => {
  isDragOver.value = false
}

const handleDrop = (event: DragEvent) => {
  isDragOver.value = false
  const files = event.dataTransfer?.files
  if (files && files.length > 0) {
    const file = files[0]
    if (file.name.endsWith('.sql')) {
      dbForm.arquivo = file
    } else {
      showModal('Atenção', 'Apenas arquivos SQL são aceitos.', 'warning')
    }
  }
}

// File management
const removeFile = () => {
  dbForm.arquivo = null
}

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const closeUploadModal = () => {
  showUploadModal.value = false
  isDragOver.value = false
  // Reset form
  dbForm.id = undefined
  dbForm.nome = ''
  dbForm.versao = ''
  dbForm.descricao = ''
  dbForm.arquivo = null
}

const getStatusBadgeClass = (status: string) => {
  return status === 'ativo'
    ? 'badge badge-success'
    : 'badge badge-danger'
}

const editDB = (db: Database) => {
  console.log('🔧 DB: Iniciando edição de DB:', db.id, db.name || db.nome)
  // Preencher formulário com dados do DB
  dbForm.id = db.id
  dbForm.nome = db.name || db.nome || ''
  dbForm.versao = db.version || db.versao || ''
  dbForm.descricao = db.description || db.descricao || ''
  dbForm.arquivo = null // Arquivo não é pré-carregado na edição

  // Abrir modal de upload (que será usado para edição)
  showUploadModal.value = true
}

const handleUploadDB = async () => {
  if (uploading.value) return

  uploading.value = true

  try {
    console.log('📤 DB: Iniciando upload/edição', {
      id: dbForm.id,
      nome: dbForm.nome,
      versao: dbForm.versao,
      descricao: dbForm.descricao,
      hasArquivo: !!dbForm.arquivo
    })

    // Validações
    if (!dbForm.nome || !dbForm.versao || !dbForm.descricao) {
      throw new Error('Todos os campos obrigatórios devem ser preenchidos.')
    }

    // Arquivo é obrigatório apenas na criação
    if (!dbForm.id && !dbForm.arquivo) {
      throw new Error('Arquivo SQL é obrigatório para criar um novo banco.')
    }

    let response
    if (dbForm.id) {
      // Edição - usar JSON se não houver arquivo, FormData se houver
      if (dbForm.arquivo) {
        console.log('📤 DB: Editando com arquivo (FormData)')
        const formData = new FormData()
        formData.append('name', dbForm.nome)
        formData.append('version', dbForm.versao)
        formData.append('description', dbForm.descricao)
        formData.append('arquivo', dbForm.arquivo)
        
        console.log('📤 DB: FormData criado:', {
          name: dbForm.nome,
          version: dbForm.versao,
          description: dbForm.descricao,
          arquivo: dbForm.arquivo.name
        })
        
        response = await axios.put(`/admin/database/${dbForm.id}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        })
      } else {
        // Edição sem arquivo - usar JSON
        console.log('📤 DB: Editando sem arquivo (JSON)')
        const payload = {
          name: dbForm.nome,
          version: dbForm.versao,
          description: dbForm.descricao
        }
        console.log('📤 DB: Payload JSON:', payload)
        
        response = await axios.put(`/admin/database/${dbForm.id}`, payload, {
          headers: {
            'Content-Type': 'application/json'
          }
        })
      }
    } else {
      // Criação - sempre usar FormData (arquivo obrigatório)
      const formData = new FormData()
      formData.append('name', dbForm.nome)
      formData.append('version', dbForm.versao)
      formData.append('description', dbForm.descricao)
      formData.append('arquivo', dbForm.arquivo)
      
      response = await axios.post('/admin/database', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
    }

    if (response.data.success) {
      // Recarregar lista
      await loadDatabases()
      success(dbForm.id ? 'Banco de dados atualizado com sucesso!' : 'Banco de dados enviado com sucesso!')
      closeUploadModal()
    } else {
      throw new Error(response.data.message || 'Erro na operação')
    }
  } catch (err: any) {
    error(err.response?.data?.message || err.message || 'Erro ao processar banco de dados.')
  } finally {
    uploading.value = false
  }
}

const downloadDB = async (dbId: number) => {
  try {
    const response = await axios.get(`/admin/database/${dbId}/download`, {
      responseType: 'blob'
    })

    // Criar blob e download
    const blob = new Blob([response.data])
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `database_${dbId}.sql`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)

    success('Download iniciado com sucesso!')
  } catch (err) {
    error('Erro ao fazer download do arquivo.')
  }
}

const toggleStatus = async (dbId: number) => {
  try {
    const db = databases.value.find(d => d.id === dbId)
    if (!db) {
      error('Banco de dados não encontrado.')
      return
    }

    const newStatus = db.status === 'ativo' ? 'inativo' : 'ativo'

    const response = await axios.put(`/admin/database/${dbId}`, {
      status: newStatus === 'ativo' ? 'active' : 'inactive'
    })

    if (response.data.success) {
      // Atualizar localmente
      db.status = newStatus
      success(`Banco ${newStatus === 'ativo' ? 'ativado' : 'desativado'} com sucesso!`)
    } else {
      throw new Error(response.data.message || 'Erro ao alterar status')
    }
  } catch (err: any) {
    console.error('Erro ao alterar status do banco de dados:', err)
    error(err.response?.data?.message || err.message || 'Erro ao alterar status do banco de dados.')
  }
}

const deleteDB = async (dbId: number) => {
  showModal(
    'Confirmar Exclusão',
    'Tem certeza que deseja excluir este banco de dados? Esta ação não pode ser desfeita.',
    'confirm',
    true,
    () => {
      performDeleteDB(dbId)
    }
  )
}

const performDeleteDB = async (dbId: number) => {
  try {
    const response = await axios.delete(`/admin/database/${dbId}`)

    if (response.data.success) {
      // Remover da lista
      databases.value = databases.value.filter(d => d.id !== dbId)
      success('Banco de dados excluído com sucesso!')
    } else {
      throw new Error(response.data.message || 'Erro ao excluir')
    }
  } catch (err: any) {
    console.error('Erro ao excluir banco de dados:', err)
    error('Erro ao excluir banco de dados.')
  }
}

const loadDatabases = async () => {
  try {
    const response = await axios.get('/admin/database')

    if (response.data.success) {
      databases.value = response.data.data.map((db: any) => ({
        id: db.id,
        nome: db.name || db.nome || db.nome_arquivo || '',
        name: db.name || '',
        versao: db.version || db.versao || '',
        version: db.version || db.versao || '',
        descricao: db.description || db.descricao || '',
        description: db.description || db.descricao || '',
        tamanho: Number(db.size || db.tamanho || 0),
        size: Number(db.size || db.tamanho || 0),
        data_upload: new Date(db.upload_date || db.created_at || db.data_upload).getTime(),
        status: (db.status === 'active' || db.status === 1 || db.status === true) ? 'ativo' : 'inativo',
        is_active: db.status === 'active' || db.status === 1 || db.status === true,
        filename: db.filename || db.nome_arquivo
      }))
    } else {
      databases.value = []
    }
  } catch (err) {
    console.error('Erro ao carregar bancos de dados:', err)
    error('Erro ao carregar lista de bancos de dados.')
    databases.value = []
  }
}

onMounted(() => {
  loadDatabases()
})
</script>

<style scoped>
.page-galaxy {
  width: 100%;
  padding: 20px;
}

.page-header {
  text-align: left;
  margin-bottom: 30px;
}

.page-title {
  color: white;
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
  text-shadow: 0 2px 20px rgba(168, 85, 247, 0.5);
  display: flex;
  align-items: center;
}

.page-subtitle {
  color: rgba(255, 255, 255, 0.7);
  font-size: 16px;
  margin: 0;
}

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
}

/* Galaxy Card */
.galaxy-card {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.8) 0%, rgba(49, 46, 129, 0.8) 100%);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  position: relative;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.2);
}

.galaxy-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 40px rgba(168, 85, 247, 0.4);
  border-color: rgba(168, 85, 247, 0.5);
}

.card-glow {
  position: absolute;
  top: -50%;
  right: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(168, 85, 247, 0.1) 0%, transparent 70%);
  pointer-events: none;
  animation: pulse 3s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.1); }
}

.card-body {
  position: relative;
  z-index: 1;
}

/* Galaxy Buttons */
.galaxy-btn {
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 140px;
  justify-content: center;
}

.galaxy-btn-primary {
  background: linear-gradient(45deg, #667eea, #764ba2);
  color: white;
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
}

.galaxy-btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 25px rgba(102, 126, 234, 0.6);
}

/* Alert Cards */
.alert-card {
  border-left: 4px solid;
}

.alert-success {
  border-left-color: #22c55e;
}

.alert-success .card-glow {
  background: radial-gradient(circle, rgba(34, 197, 94, 0.2) 0%, transparent 70%);
}

.alert-error {
  border-left-color: #ef4444;
}

.alert-error .card-glow {
  background: radial-gradient(circle, rgba(239, 68, 68, 0.2) 0%, transparent 70%);
}

.alert-content {
  display: flex;
  align-items: center;
  gap: 12px;
}

.alert-icon {
  font-size: 20px;
  flex-shrink: 0;
}

.alert-close {
  margin-left: auto;
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.3s ease;
}

.alert-close:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

/* Table Styles */
.table-responsive {
  width: 100%;
  overflow-x: auto;
}

.table-galaxy {
  width: 100%;
  border-collapse: collapse;
  color: white;
}

.table-galaxy thead {
  background: rgba(168, 85, 247, 0.1);
}

.table-galaxy th {
  padding: 16px;
  text-align: left;
  font-weight: 600;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 2px solid rgba(168, 85, 247, 0.3);
}

.table-galaxy tbody tr {
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  transition: all 0.2s ease;
}

.table-galaxy tbody tr:hover {
  background: rgba(168, 85, 247, 0.1);
}

.table-galaxy td {
  padding: 16px;
}

.table-content {
  display: flex;
  align-items: center;
  gap: 12px;
}

.db-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 16px;
  flex-shrink: 0;
}

.table-text {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
}

.table-text-muted {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
}

.table-text-date {
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
}


.badge {
  display: inline-block;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  border-radius: 8px;
}

.badge-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
}

.badge-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

.table-actions {
  display: flex;
  gap: 8px;
}

.btn-action {
  padding: 8px 12px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
}

/* Empty State */
.text-center {
  text-align: center;
}

.empty-state {
  padding: 60px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state i {
  font-size: 64px;
  margin-bottom: 20px;
  display: block;
  color: rgba(168, 85, 247, 0.5);
}

.empty-state p {
  margin: 0;
  font-size: 16px;
}

/* Responsividade */
@media (max-width: 768px) {
  .page-galaxy {
    padding: 15px;
  }

  .page-title {
    font-size: 28px;
  }

  .table-responsive {
    font-size: 14px;
  }

  .table-galaxy th,
  .table-galaxy td {
    padding: 12px 8px;
  }

  .table-content {
    flex-direction: column;
    text-align: center;
    gap: 8px;
  }

  .db-icon {
    width: 32px;
    height: 32px;
    font-size: 14px;
  }

  .table-actions {
    flex-direction: column;
    gap: 4px;
  }

  .btn-action {
    width: 32px;
    height: 32px;
  }
}

/* ===== ESTILOS DO PADRÃO DE FORMULÁRIOS ===== */

/* Alertas */
.alert {
  padding: 12px 16px;
  margin-bottom: 16px;
  border: 1px solid transparent;
  border-radius: 8px;
  position: relative;
  color: white;
}

.alert-success {
  color: #155724;
  background: rgba(40, 167, 69, 0.1);
  border-color: rgba(40, 167, 69, 0.2);
}

.alert-danger {
  color: #721c24;
  background: rgba(220, 53, 69, 0.1);
  border-color: rgba(220, 53, 69, 0.2);
}

.close {
  position: absolute;
  top: 8px;
  right: 8px;
  color: inherit;
  font-size: 20px;
  cursor: pointer;
  opacity: 0.7;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
}

.close:hover {
  opacity: 1;
}

/* Formulários */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-input {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 12px 14px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
}

.form-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

/* Textarea */
.form-input[rows] {
  resize: vertical;
  min-height: 80px;
}

/* File input */
.form-input[type="file"] {
  padding: 8px 14px;
}

/* Form Actions */
.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

/* Botões */
.btn-secondary,
.btn-primary {
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

.btn-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
  color: white;
  border: 1px solid rgba(168, 85, 247, 0.5);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.action-buttons {
  display: flex;
  gap: 8px;
}

.action-buttons .btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}



/* Spinner */
.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Responsividade dos formulários */
@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column;
  }

  .btn {
    width: 100%;
    justify-content: center;
  }
}

/* ===== FORMULÁRIO NO MODAL ===== */

/* Formulários */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group-full {
  grid-column: 1 / -1;
}

.form-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-input {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 12px 14px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
}

.form-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

/* Textarea */
.form-input[rows] {
  resize: vertical;
  min-height: 80px;
}

/* File input */
.form-input[type="file"] {
  padding: 8px 14px;
}

/* ===== FILE UPLOAD MELHORADO ===== */

.file-upload-area {
  border: 2px dashed rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: rgba(20, 20, 40, 0.5);
  position: relative;
  overflow: hidden;
}

.file-upload-area:hover {
  border-color: rgba(168, 85, 247, 0.6);
  background: rgba(20, 20, 40, 0.7);
}

.file-upload-area.drag-over {
  border-color: rgba(168, 85, 247, 0.8);
  background: rgba(168, 85, 247, 0.1);
  transform: scale(1.02);
}

.file-upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.file-upload-icon {
  font-size: 48px;
  color: rgba(168, 85, 247, 0.6);
  margin-bottom: 8px;
}

.file-upload-text {
  color: white;
  font-size: 16px;
  font-weight: 500;
  margin: 0;
}

.file-upload-hint {
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  margin: 4px 0 0;
}

.file-upload-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.file-upload-success i {
  font-size: 32px;
  color: #22c55e;
}

.file-upload-success strong {
  color: white;
  font-size: 16px;
}

.file-size {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
}

.file-remove {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ef4444;
  cursor: pointer;
  transition: all 0.3s ease;
}

.file-remove:hover {
  background: rgba(239, 68, 68, 0.3);
  transform: scale(1.1);
}

/* ===== FORM ACTIONS ===== */

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

/* Botões removidos - usando estilos globais */
.action-buttons {
  display: flex;
  gap: 8px;
}

.action-buttons .btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}



/* Spinner */
.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Text muted */
.text-muted {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
}

/* ===== MODAL COM BLUR E ANIMAÇÃO ===== */
.cms-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  padding: 20px;
}

.cms-modal {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(49, 46, 129, 0.95) 100%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  max-width: 900px;
  width: 100%;
  max-height: 80vh;
  overflow-y: auto;
  color: white;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.cms-modal::-webkit-scrollbar {
  width: 8px;
}

.cms-modal::-webkit-scrollbar-track {
  background: rgba(20, 20, 40, 0.5);
  border-radius: 4px;
}

.cms-modal::-webkit-scrollbar-thumb {
  background: linear-gradient(135deg, #667eea, #764ba2);
  border-radius: 4px;
  border: 1px solid rgba(168, 85, 247, 0.3);
}

.cms-modal::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(135deg, #5a67d8, #6b46c1);
  box-shadow: 0 0 8px rgba(168, 85, 247, 0.5);
}

.cms-modal {
  scrollbar-width: thin;
  scrollbar-color: #667eea rgba(20, 20, 40, 0.5);
}

.cms-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 30px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.cms-modal-title {
  font-size: 24px;
  margin: 0;
  display: flex;
  align-items: center;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5);
  gap: 8px;
}

.cms-modal-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 20px;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.3s;
}

.cms-modal-close:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.cms-modal-body {
  padding: 30px;
}

/* Modal Animations */
.modal-enter-active {
  transition: opacity 0.3s ease;
}

.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .cms-modal {
  animation: modalSlideIn 0.3s ease;
}

.modal-leave-active .cms-modal {
  animation: modalSlideOut 0.2s ease;
}

@keyframes modalSlideIn {
  from {
    transform: translateY(-50px) scale(0.9);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

@keyframes modalSlideOut {
  from {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
  to {
    transform: translateY(-50px) scale(0.9);
    opacity: 0;
  }
}

/* ===== CARD HEADER ===== */
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 24px 0 24px;
  margin-bottom: 24px;
}

.card-title {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0;
  display: flex;
  align-items: center;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5);
}

.galaxy-btn-small {
  padding: 8px 16px;
  font-size: 13px;
  min-width: auto;
}

/* ===== RESPONSIVIDADE DO MODAL ===== */

@media (max-width: 768px) {
  .cms-modal-overlay {
    padding: 10px;
  }

  .cms-modal {
    max-width: 95%;
    max-height: 85vh;
  }

  .cms-modal-header {
    padding: 20px;
  }

  .cms-modal-title {
    font-size: 20px;
  }

  .cms-modal-body {
    padding: 20px;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
    padding: 20px 20px 0 20px;
  }

  .card-title {
    font-size: 18px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column;
  }

  .btn {
    width: 100%;
    justify-content: center;
  }

  .file-upload-area {
    padding: 30px 15px;
  }

  .file-upload-icon {
    font-size: 36px;
  }
}

@media (max-width: 480px) {
  .cms-modal {
    max-height: 90vh;
  }

  .cms-modal-header {
    padding: 16px;
  }

  .cms-modal-body {
    padding: 16px;
  }

  .cms-modal-title {
    font-size: 18px;
  }

  .card-header {
    padding: 16px 16px 0 16px;
  }
}

.dashboard-header {
  margin-top: 0;
  margin-bottom: 30px;
}

.dashboard-title {
  color: white;
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
  text-shadow: 0 2px 20px rgba(168, 85, 247, 0.5);
  display: flex;
  align-items: center;
}

.dashboard-subtitle {
  color: rgba(255, 255, 255, 0.7);
  font-size: 16px;
  margin: 0;
}

/* Action Cards */
.action-card {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  margin-bottom: 32px;
  transition: all 0.3s ease;
}

.action-card:hover {
  border-color: rgba(168, 85, 247, 0.5);
  box-shadow: 0 8px 32px rgba(168, 85, 247, 0.1);
}

.action-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.action-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
}

.action-info {
  flex: 1;
}

.action-title {
  color: white;
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 4px 0;
}

.action-description {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin: 0;
}

.action-content {
  border-top: 1px solid rgba(168, 85, 247, 0.2);
  padding-top: 20px;
}
</style>
