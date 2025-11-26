<template>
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
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-puzzle-piece mr-2"></i>
        Gerenciamento de Plugins
      </h1>
      <p class="dashboard-subtitle">Adicione ou remova plugins do emulador</p>
    </div>

    <!-- Card de Plugins -->
    <div class="galaxy-card">
      <div class="card-glow"></div>
      <div class="card-header">
        <div>
          <h3 class="card-title">
            <i class="fas fa-puzzle-piece mr-2"></i>
            Plugins Instalados
          </h3>
          <p class="card-subtitle">Gerencie os plugins do seu emulador</p>
        </div>
        <button class="galaxy-btn galaxy-btn-primary galaxy-btn-small" @click="showUploadModal = true">
          <i class="fas fa-plus mr-2"></i>
          Adicionar Plugin
        </button>
      </div>
      <div class="card-body">
        <div class="table-responsive">
          <table class="table-galaxy">
            <thead>
              <tr>
                <th>Arquivo</th>
                <th>Tamanho</th>
                <th>Modificação</th>
                <th>Status Antivírus</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="plugin in plugins" :key="plugin.id">
                <td><strong class="table-text">{{ plugin.nome }}</strong></td>
                <td><span class="table-text">{{ formatBytes(plugin.tamanho) }}</span></td>
                <td><span class="table-text-date">{{ formatDate(plugin.modificacao) }}</span></td>
                <td>
                  <span class="status-badge" :class="plugin.antivirusStatus === 'clean' ? 'status-success' : plugin.antivirusStatus === 'scanning' ? 'status-warning' : 'status-danger'">
                    <i :class="plugin.antivirusStatus === 'clean' ? 'fas fa-shield-check' : plugin.antivirusStatus === 'scanning' ? 'fas fa-spinner fa-spin' : 'fas fa-shield-alt'"></i>
                    {{ getAntivirusStatusText(plugin.antivirusStatus) }}
                  </span>
                </td>
                <td>
                  <div class="table-actions">
                    <button 
                      class="btn-action btn-danger" 
                      title="Remover"
                      @click="confirmRemove(plugin)"
                    >
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="plugins.length === 0">
                <td colspan="5" class="text-center empty-state">
                  <i class="fas fa-inbox"></i>
                  <p>Nenhum plugin instalado</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Modal de Upload -->
    <div v-if="showUploadModal" class="plugin-modal-overlay" @click="closeUploadModal">
      <div class="plugin-modal" @click.stop>
        <div class="plugin-modal-header">
          <h3 class="plugin-modal-title">
            <i class="fas fa-upload mr-2"></i>
            Adicionar Plugin
          </h3>
          <button class="modal-close" @click="closeUploadModal">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="plugin-modal-body">
          <form @submit.prevent="handleUpload" enctype="multipart/form-data">
            <div class="form-group">
              <label class="form-label">
                <i class="fas fa-file-archive"></i>
                Arquivo Plugin (.jar)
              </label>
              <div class="file-upload-wrapper">
                <input
                  ref="fileInput"
                  type="file"
                  accept=".jar"
                  @change="handleFileSelect"
                  class="file-input"
                  required
                >
                <div 
                  class="file-upload-area"
                  :class="{ 'drag-over': isDragOver, 'has-file': selectedFile }"
                  @dragover.prevent="isDragOver = true"
                  @dragleave.prevent="isDragOver = false"
                  @drop.prevent="handleDrop"
                  @click="triggerFileInput"
                >
                  <div v-if="!selectedFile" class="file-upload-placeholder">
                    <i class="fas fa-cloud-upload-alt"></i>
                    <p>Arraste o arquivo .jar aqui ou clique para selecionar</p>
                    <span class="file-upload-hint">Apenas arquivos .jar são aceitos</span>
                  </div>
                  <div v-else class="file-upload-selected">
                    <i class="fas fa-file-archive"></i>
                    <div class="file-info">
                      <p class="file-name">{{ selectedFile.name }}</p>
                      <p class="file-size">{{ formatBytes(selectedFile.size) }}</p>
                    </div>
                    <button type="button" class="file-remove" @click.stop="removeFile">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                </div>
                <div v-if="uploadError" class="error-message">
                  <i class="fas fa-exclamation-circle"></i>
                  {{ uploadError }}
                </div>
              </div>
            </div>

            <div v-if="isScanning" class="scanning-status">
              <i class="fas fa-spinner fa-spin"></i>
              <span>Verificando arquivo com antivírus...</span>
            </div>

            <div class="modal-actions">
              <button type="button" class="galaxy-btn galaxy-btn-secondary" @click="closeUploadModal">
                Cancelar
              </button>
              <button 
                type="submit" 
                class="galaxy-btn galaxy-btn-primary"
                :disabled="!selectedFile || isUploading || isScanning"
              >
                <i v-if="isUploading" class="fas fa-spinner fa-spin"></i>
                <i v-else class="fas fa-upload"></i>
                {{ isUploading ? 'Enviando...' : 'Enviar Plugin' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'

interface Plugin {
  id: number
  nome: string
  tamanho: number
  modificacao: number
  antivirusStatus: 'clean' | 'scanning' | 'infected' | 'pending'
}

const plugins = ref<Plugin[]>([])
const showUploadModal = ref(false)
const selectedFile = ref<File | null>(null)
const isDragOver = ref(false)
const isUploading = ref(false)
const isScanning = ref(false)
const uploadError = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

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

const handleModalConfirm = () => {
  if (modal.value.onConfirm) {
    modal.value.onConfirm()
  }
  closeModal()
}

const closeModal = () => {
  modal.value.isOpen = false
}

const loadPlugins = async () => {
  try {
    // Simulação - será substituído pela API real
    // const response = await axios.get('/api/emulator/plugins')
    
    // Dados simulados
    plugins.value = [
      {
        id: 1,
        nome: 'custom_commands.jar',
        tamanho: 245760,
        modificacao: Date.now() / 1000 - 86400,
        antivirusStatus: 'clean'
      },
      {
        id: 2,
        nome: 'room_effects.jar',
        tamanho: 189440,
        modificacao: Date.now() / 1000 - 172800,
        antivirusStatus: 'clean'
      },
      {
        id: 3,
        nome: 'new_plugin.jar',
        tamanho: 156672,
        modificacao: Date.now() / 1000 - 3600,
        antivirusStatus: 'scanning'
      }
    ]
  } catch (error) {
    console.error('Erro ao carregar plugins:', error)
  }
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 KB'
  const k = 1024
  const sizes = ['KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp * 1000)
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getAntivirusStatusText = (status: Plugin['antivirusStatus']) => {
  const texts = {
    clean: 'Limpo',
    scanning: 'Verificando...',
    infected: 'Infectado',
    pending: 'Pendente'
  }
  return texts[status]
}

const triggerFileInput = () => {
  fileInput.value?.click()
}

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files && target.files[0]) {
    validateAndSetFile(target.files[0])
  }
}

const handleDrop = (event: DragEvent) => {
  isDragOver.value = false
  if (event.dataTransfer?.files && event.dataTransfer.files[0]) {
    validateAndSetFile(event.dataTransfer.files[0])
  }
}

const validateAndSetFile = (file: File) => {
  uploadError.value = ''
  
  // Validar extensão
  if (!file.name.toLowerCase().endsWith('.jar')) {
    uploadError.value = 'Apenas arquivos .jar são aceitos'
    return
  }
  
  // Validar tamanho (máximo 10MB)
  if (file.size > 10 * 1024 * 1024) {
    uploadError.value = 'O arquivo deve ter no máximo 10MB'
    return
  }
  
  selectedFile.value = file
}

const removeFile = () => {
  selectedFile.value = null
  uploadError.value = ''
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const handleUpload = async () => {
  if (!selectedFile.value) return
  
  isUploading.value = true
  isScanning.value = true
  uploadError.value = ''
  
  try {
    // Simular verificação de antivírus
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // Simular upload
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Adicionar à lista
    plugins.value.unshift({
      id: Date.now(),
      nome: selectedFile.value.name,
      tamanho: selectedFile.value.size,
      modificacao: Date.now() / 1000,
      antivirusStatus: 'clean'
    })
    
    closeUploadModal()
  } catch (error: any) {
    uploadError.value = error.response?.data?.message || 'Erro ao enviar plugin. Tente novamente.'
  } finally {
    isUploading.value = false
    isScanning.value = false
  }
}

const confirmRemove = (plugin: Plugin) => {
  showModal(
    'Confirmar Remoção',
    `Tem certeza que deseja remover o plugin "${plugin.nome}"?`,
    'confirm',
    true,
    () => {
      removePlugin(plugin.id)
    }
  )
}

const removePlugin = async (id: number) => {
  try {
    // Simulação - será substituído pela API real
    // await axios.delete(`/api/emulator/plugins/${id}`)
    
    plugins.value = plugins.value.filter(p => p.id !== id)
    showModal('Sucesso!', 'Plugin removido com sucesso!', 'success')
  } catch (error: any) {
    showModal('Erro', 'Erro ao remover plugin: ' + (error.response?.data?.message || 'Erro desconhecido'), 'error')
  }
}

const closeUploadModal = () => {
  showUploadModal.value = false
  removeFile()
  isScanning.value = false
  uploadError.value = ''
}

onMounted(() => {
  loadPlugins()
})
</script>

<style scoped>
/* Page Galaxy */
.page-galaxy {
  width: 100%;
  padding: 20px;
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

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
  gap: 16px;
  flex-wrap: wrap;
}

.card-title {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
}

.card-subtitle {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  margin: 0;
}

.galaxy-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.galaxy-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.galaxy-btn:not(:disabled):hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
}

.galaxy-btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.galaxy-btn-small {
  padding: 8px 16px;
  font-size: 13px;
}

/* Table */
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

.table-text {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
}

.table-text-date {
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
}

.status-badge {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-success {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
  border: 1px solid rgba(34, 197, 94, 0.3);
}

.status-warning {
  background: rgba(245, 158, 11, 0.2);
  color: #f59e0b;
  border: 1px solid rgba(245, 158, 11, 0.3);
}

.status-danger {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.table-actions {
  display: flex;
  gap: 8px;
}

.btn-action {
  padding: 6px 12px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn-danger {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.btn-danger:hover {
  background: rgba(239, 68, 68, 0.3);
  transform: translateY(-1px);
}

.text-center {
  text-align: center;
}

.empty-state {
  padding: 40px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  display: block;
  color: rgba(168, 85, 247, 0.5);
}

.empty-state p {
  margin: 0;
  font-size: 14px;
}

/* Modal */
.plugin-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.plugin-modal {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(49, 46, 129, 0.95) 100%);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  position: relative;
}

.plugin-modal::-webkit-scrollbar {
  width: 8px;
}

.plugin-modal::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 10px;
}

.plugin-modal::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 10px;
}

.plugin-modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.plugin-modal-title {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0;
  display: flex;
  align-items: center;
}

.modal-close {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 20px;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.3s ease;
}

.modal-close:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.plugin-modal-body {
  padding: 24px;
}

.form-group {
  margin-bottom: 24px;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: white;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 12px;
}

.file-input {
  display: none;
}

.file-upload-wrapper {
  width: 100%;
}

.file-upload-area {
  border: 2px dashed rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: rgba(168, 85, 247, 0.05);
}

.file-upload-area:hover {
  border-color: rgba(168, 85, 247, 0.5);
  background: rgba(168, 85, 247, 0.1);
}

.file-upload-area.drag-over {
  border-color: #a855f7;
  background: rgba(168, 85, 247, 0.15);
}

.file-upload-placeholder {
  color: rgba(255, 255, 255, 0.7);
}

.file-upload-placeholder i {
  font-size: 48px;
  margin-bottom: 16px;
  display: block;
  color: rgba(168, 85, 247, 0.5);
}

.file-upload-placeholder p {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
}

.file-upload-hint {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.file-upload-selected {
  display: flex;
  align-items: center;
  gap: 16px;
  color: white;
  padding: 16px;
  background: rgba(168, 85, 247, 0.1);
  border-radius: 8px;
}

.file-upload-selected i {
  font-size: 32px;
  color: #a855f7;
}

.file-info {
  flex: 1;
  text-align: left;
}

.file-name {
  margin: 0 0 4px 0;
  font-weight: 600;
  font-size: 14px;
}

.file-size {
  margin: 0;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.file-remove {
  background: rgba(239, 68, 68, 0.2);
  border: none;
  color: #ef4444;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.file-remove:hover {
  background: rgba(239, 68, 68, 0.3);
}

.error-message {
  margin-top: 12px;
  padding: 12px;
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.5);
  border-radius: 8px;
  color: #fca5a5;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.scanning-status {
  padding: 16px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 8px;
  color: #f59e0b;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}

.galaxy-btn-secondary {
  background: rgba(168, 85, 247, 0.2);
  color: #a855f7;
  border: 1px solid rgba(168, 85, 247, 0.3);
}

/* Responsividade */
@media (max-width: 768px) {
  .card-header {
    flex-direction: column;
  }

  .plugin-modal {
    max-width: 100%;
    margin: 0;
  }
}
</style>

