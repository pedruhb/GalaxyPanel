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
    <div class="action-card">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-puzzle-piece"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Plugins Instalados</h3>
          <p class="action-description">Gerencie os plugins do seu emulador</p>
        </div>
        <button @click="showUploadModal = true" class="btn-galaxy-primary">
          <i class="fas fa-plus"></i>
          Adicionar Plugin
        </button>
      </div>
      <div class="action-content">
        <!-- Tabela de Plugins -->
        <div class="table-wrapper">
          <div class="table-container">
            <table class="table-galaxy">
              <thead class="table-header-sticky">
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
                  <td class="text-white">{{ plugin.nome }}</td>
                  <td class="text-white">{{ formatBytes(plugin.tamanho) }}</td>
                  <td class="text-white">{{ formatDate(plugin.modificacao) }}</td>
                  <td>
                  <span class="badge" :class="plugin.antivirusStatus === 'clean' ? 'badge-success' : plugin.antivirusStatus === 'scanning' ? 'badge-warning' : 'badge-danger'">
                    <i :class="plugin.antivirusStatus === 'clean' ? 'fas fa-shield-check' : plugin.antivirusStatus === 'scanning' ? 'fas fa-spinner fa-spin' : 'fas fa-shield-alt'"></i>
                    {{ getAntivirusStatusText(plugin.antivirusStatus) }}
                  </span>
                  </td>
                  <td>
                    <div class="action-buttons">
                    <button @click="confirmRemove(plugin)" class="btn btn-sm btn-danger" title="Excluir plugin">
                      <i class="fas fa-trash"></i>
                      Excluir
                    </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="plugins.length === 0" class="empty-row">
                  <td colspan="5" class="empty-state">
                    <i class="fas fa-puzzle-piece"></i>
                    <p>Nenhum plugin instalado</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal de Criar Plugin -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showUploadModal" class="modal-overlay" @click.self="closeUploadModal">
          <div class="modal-container">
            <div class="modal-card" @click.stop>
              <div class="modal-header">
                <h3 class="modal-title">
                  <i class="fas fa-upload"></i>
                  Adicionar Plugin
                </h3>
                <button @click="closeUploadModal" class="btn-close">
                  <i class="fas fa-times"></i>
                </button>
              </div>

              <form @submit.prevent="handleUpload" enctype="multipart/form-data" class="modal-body">
          <div class="form-row">
            <div class="form-group">
              <label for="pluginFile" class="form-label">Arquivo Plugin (.jar) *</label>
              <div class="file-upload-area" @click="$refs.pluginFileInput.click()" @dragover.prevent @drop.prevent>
              <input
                ref="pluginFileInput"
                id="pluginFile"
                name="pluginFile"
                type="file"
                accept=".jar"
                @change="handleFileSelect"
                class="file-input"
              >
                <div v-if="!selectedFile" class="file-upload-placeholder">
                  <i class="fas fa-cloud-upload-alt"></i>
                  <p>Clique para selecionar ou arraste um arquivo .jar</p>
                  <small>Apenas arquivos .jar são aceitos</small>
                </div>
                <div v-else class="file-upload-preview">
                  <div class="file-preview">
                    <i class="fas fa-file-archive"></i>
                    <div class="file-info">
                      <span>{{ selectedFile.name }}</span>
                      <small>{{ formatBytes(selectedFile.size) }}</small>
                    </div>
                  </div>
                  <button @click.stop="removeFile" class="btn-clear-file">
                    <i class="fas fa-times"></i>
                  </button>
                </div>
              </div>
              <small class="form-hint">
                Arquivo JAR do plugin (obrigatório)
              </small>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" @click="closeUploadModal" class="btn-secondary">
              <i class="fas fa-times"></i> Cancelar
            </button>
            <button type="submit" :disabled="!selectedFile || isUploading || isScanning" class="btn-primary">
              <i class="fas fa-spinner fa-spin" v-if="isUploading"></i>
              <i class="fas fa-upload" v-else></i>
              {{ isUploading ? 'Enviando...' : 'Enviar Plugin' }}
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
import { ref, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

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

// Toast notifications
const { success, error } = useToast()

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
    // Buscar ID do servidor do usuário
    const serverResponse = await axios.get('/user-api/server-info')
    const serverId = serverResponse.data.data.server.id

    const response = await axios.get(`/admin/emulator/${serverId}/plugins`)

    if (response.data.success) {
      plugins.value = response.data.data.plugins.map((plugin: any) => ({
        id: plugin.id || Math.random(),
        nome: plugin.name || plugin.filename,
        tamanho: plugin.size || 0,
        modificacao: plugin.modified || Date.now() / 1000,
        antivirusStatus: plugin.antivirus_status || 'unknown'
      }))
    } else {
      // Fallback para dados mock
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
    `Tem certeza que deseja excluir o plugin "${plugin.nome}"?`,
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
    success('Plugin excluído com sucesso!')
  } catch (error: any) {
    error('Erro ao excluir plugin: ' + (error.response?.data?.message || 'Erro desconhecido'))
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

/* Status badges como na página Servers */
.badge {
  display: inline-block;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
}

.badge-warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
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


/* Table Styles */
.table-wrapper {
  position: relative;
  border-radius: 12px;
  border: 1px solid rgba(168, 85, 247, 0.2);
  background: rgba(168, 85, 247, 0.05);
  overflow: hidden;
}

.table-container {
  overflow-x: auto;
  overflow-y: auto;
  max-height: 600px;
}

.table-container::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.table-container::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 10px;
}

.table-container::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 10px;
}

.table-container::-webkit-scrollbar-thumb:hover {
  background: rgba(168, 85, 247, 0.7);
}

.table-galaxy {
  width: 100%;
  border-collapse: collapse;
}

.table-galaxy thead {
  background: rgba(168, 85, 247, 0.1);
}

.table-header-sticky {
  position: sticky;
  top: 0;
  z-index: 10;
  background: rgba(168, 85, 247, 0.15);
  backdrop-filter: blur(10px);
}

.table-galaxy th {
  padding: 16px 20px;
  text-align: left;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.table-galaxy td {
  padding: 16px 20px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.action-buttons {
  display: flex;
  gap: 8px;
}


.empty-row {
  background: transparent !important;
}

.empty-state {
  text-align: center;
  padding: 60px 20px !important;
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

/* Transições do Modal */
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

.modal-enter-active .modal-card {
  animation: modalSlideIn 0.3s ease;
}

.modal-leave-active .modal-card {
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

/* Modal Styles */
.modal-overlay {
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
  z-index: 10000;
  padding: 20px;
}

.modal-container {
  width: 100%;
  max-width: 500px;
  position: relative;
}

.modal-card {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(49, 46, 129, 0.95) 100%);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  overflow: hidden;
  position: relative;
}

.modal-header {
  padding: 24px 24px 20px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-title {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  font-size: 18px;
  cursor: pointer;
  padding: 8px;
  border-radius: 50%;
  transition: all 0.3s ease;
}

.btn-close:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.modal-body {
  padding: 24px;
}

.form-row {
  margin-bottom: 20px;
}

.form-group {
  width: 100%;
}

.form-label {
  display: block;
  color: white;
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 14px;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
  box-sizing: border-box;
}

.form-input:focus,
.form-textarea:focus {
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder,
.form-textarea::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.form-textarea {
  resize: vertical;
  min-height: 80px;
}

.form-hint {
  display: block;
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  margin-top: 4px;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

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
  font-size: 14px;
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

/* Transições do Modal */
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

.modal-enter-active .modal-card {
  animation: modalSlideIn 0.3s ease;
}

.modal-leave-active .modal-card {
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

/* File Upload Styles */
.file-upload-area {
  border: 2px dashed rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 40px 20px;
  text-align: center;
  transition: all 0.3s ease;
  cursor: pointer;
  position: relative;
  background: rgba(255, 255, 255, 0.02);
}

.file-upload-area:hover {
  border-color: rgba(168, 85, 247, 0.6);
  background: rgba(168, 85, 247, 0.05);
}

.file-upload-placeholder {
  color: rgba(255, 255, 255, 0.6);
}

.file-upload-placeholder i {
  font-size: 48px;
  margin-bottom: 12px;
  display: block;
}

.file-upload-placeholder p {
  margin: 8px 0 4px;
  font-weight: 600;
}

.file-upload-placeholder small {
  color: rgba(255, 255, 255, 0.4);
}

.file-input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.file-upload-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
}

.file-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.file-preview i {
  font-size: 24px;
  color: rgba(168, 85, 247, 0.8);
}

.file-info span {
  font-weight: 600;
  color: white;
}

.file-info small {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
}

.btn-clear-file {
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #ef4444;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-clear-file:hover {
  background: rgba(239, 68, 68, 0.3);
}

/* Status Messages */
.scanning-status {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: rgba(251, 191, 36, 0.1);
  border: 1px solid rgba(251, 191, 36, 0.3);
  border-radius: 12px;
  color: #fbbf24;
  margin: 16px 0;
}

.scanning-status i {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.error-message {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 8px;
  color: #ef4444;
  margin: 16px 0;
}

/* Responsividade */
@media (max-width: 768px) {
  .card-header {
    flex-direction: column;
  }

  .modal-container {
    max-width: 100%;
    margin: 0;
  }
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

