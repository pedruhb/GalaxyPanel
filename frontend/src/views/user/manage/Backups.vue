<template>
  <div class="dashboard-galaxy">
    <!-- Galaxy Modal -->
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
        <i class="fas fa-shield-alt mr-2"></i>
        Gestão de Backups
      </h1>
      <p class="dashboard-subtitle">Gerencie os backups do seu servidor</p>
    </div>

    <!-- Card de Backups -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-archive"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Backups Disponíveis</h3>
            <p class="action-description">Gerencie os backups do seu servidor</p>
          </div>
        </div>
        <div class="action-content">

          <!-- Filtros -->
          <div class="filters-section">
            <div class="search-input-wrapper">
              <input
                v-model="searchQuery"
                type="text"
                class="search-input"
                placeholder="Buscar por nome, tipo ou data..."
                @input="filterBackups"
              >
              <i class="fas fa-search search-icon"></i>
            </div>
          </div>

          <!-- Tabela de Backups -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy">
                <thead class="table-header-sticky">
                  <tr>
                    <th>Tipo</th>
                    <th>Nome</th>
                    <th>Tamanho</th>
                    <th>Data</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
              <tbody>
                <tr v-if="filteredBackups.length === 0" class="empty-row">
                  <td colspan="6" class="empty-state">
                    <i class="fas fa-archive"></i>
                    <p>{{ searchQuery ? 'Nenhum backup encontrado' : 'Nenhum backup disponível' }}</p>
                  </td>
                </tr>
                <tr v-for="backup in paginatedBackups" :key="backup.id" class="backup-row">
                  <td>
                    <div class="backup-type-cell">
                      <i :class="getBackupIcon(backup.type)" class="backup-type-icon"></i>
                      <span>{{ getBackupTypeLabel(backup.type) }}</span>
                    </div>
                  </td>
                  <td>
                    <span class="backup-name">{{ backup.name }}</span>
                  </td>
              <td>
                <span class="backup-size">{{ formatBytes(backup.size) }}</span>
              </td>
              <td>
                <span class="backup-date">
                  <i class="fas fa-calendar"></i>
                  {{ formatDate(backup.createdAt.getTime()) }}
                </span>
              </td>
                  <td>
                    <span class="status-badge" :class="`status-${backup.status}`">
                      {{ getBackupStatusLabel(backup.status) }}
                    </span>
                  </td>
                  <td>
                    <div class="action-buttons">
                      <button @click="downloadBackup(backup)" :disabled="backup.status !== 'completed'" class="btn btn-sm btn-primary" title="Download">
                        <i class="fas fa-download"></i>
                        Download
                      </button>
                      <button @click="restoreBackup(backup)" :disabled="backup.status !== 'completed'" class="btn btn-sm btn-warning" title="Restaurar">
                        <i class="fas fa-undo"></i>
                        Restaurar
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from 'vue'
import { Transition } from 'vue'
import axios from 'axios'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

interface Backup {
  id: number
  name: string
  type: 'full' | 'database' | 'files'
  size: number
  status: 'completed' | 'processing' | 'failed'
  createdAt: Date
}

const backups = ref<Backup[]>([])
const filteredBackups = ref<Backup[]>([])
const searchQuery = ref('')
const currentPage = ref(1)
const itemsPerPage = ref(10)

// Toast notifications
const { success, error } = useToast()

// File upload (não usado em backups, mas mantido da estrutura)
const selectedFile = ref<File | null>(null)
const previewUrl = ref<string | null>(null)


// Modal state
const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false,
  onConfirm: null as (() => void) | null
})

// Computed para backups filtrados
const filteredBackupsComputed = computed(() => {
  if (!searchQuery.value.trim()) {
    return backups.value
  }

  const query = searchQuery.value.toLowerCase().trim()
  return backups.value.filter(backup =>
    backup.name.toLowerCase().includes(query) ||
    backup.type.toLowerCase().includes(query) ||
    getBackupTypeLabel(backup.type).toLowerCase().includes(query)
  )
})

const paginatedBackups = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredBackups.value.slice(start, end)
})

// Carregar backups hospedados pelo usuário
const loadBackups = async () => {
  try {
    const response = await axios.get('/user-api/backups')

    if (response.data.success) {
      backups.value = response.data.data.backups.map((backup: any) => ({
        id: backup.id,
        name: backup.name || `backup-${backup.type}-${backup.created_at?.split('T')[0] || 'unknown'}`,
        type: backup.type || 'full',
        size: backup.size || 0,
        status: backup.status || 'completed',
        createdAt: new Date(backup.created_at || Date.now())
      }))
    } else {
      // Fallback para dados mock em caso de erro
      backups.value = []
    }
      {
        id: 2,
        name: 'backup-database-2024-01-14',
        type: 'database',
        size: 500 * 1024 * 1024, // 500MB
        status: 'completed',
        createdAt: new Date(Date.now() - 2 * 86400000) // 2 dias atrás
      },
      {
        id: 3,
        name: 'backup-files-2024-01-13',
        type: 'files',
        size: 1.8 * 1024 * 1024 * 1024, // 1.8GB
        status: 'completed',
        createdAt: new Date(Date.now() - 3 * 86400000) // 3 dias atrás
      },
      {
        id: 4,
        name: 'backup-full-2024-01-12',
        type: 'full',
        size: 2.3 * 1024 * 1024 * 1024, // 2.3GB
        status: 'processing',
        createdAt: new Date(Date.now() - 4 * 86400000) // 4 dias atrás
      },
      {
        id: 5,
        name: 'backup-database-2024-01-11',
        type: 'database',
        size: 450 * 1024 * 1024, // 450MB
        status: 'failed',
        createdAt: new Date(Date.now() - 5 * 86400000) // 5 dias atrás
      }
    ]
    filteredBackups.value = [...backups.value]

    // const response = await axios.get('/api/backups/user/my-backups')
    // backups.value = response.data.data || []
    // filteredBackups.value = [...backups.value]
  } catch (error) {
    console.error('Erro ao carregar backups:', error)
    // Dados simulados como fallback
    backups.value = []
    filteredBackups.value = []
  }
}

// Filtrar backups
const filterBackups = () => {
  filteredBackups.value = filteredBackupsComputed.value
  currentPage.value = 1
}

// Utility functions
const getBackupIcon = (type: string) => {
  switch (type) {
    case 'full':
      return 'fas fa-server'
    case 'database':
      return 'fas fa-database'
    case 'files':
      return 'fas fa-folder'
    default:
      return 'fas fa-archive'
  }
}

const getBackupTypeLabel = (type: string) => {
  switch (type) {
    case 'full':
      return 'Completo'
    case 'database':
      return 'Banco'
    case 'files':
      return 'Arquivos'
    default:
      return type
  }
}

const getBackupStatusLabel = (status: string) => {
  switch (status) {
    case 'completed':
      return 'Concluído'
    case 'processing':
      return 'Processando'
    case 'failed':
      return 'Falhou'
    default:
      return status
  }
}

// Formatar data
const formatDate = (timestamp: string | number) => {
  const date = new Date(typeof timestamp === 'string' ? parseInt(timestamp) * 1000 : timestamp)
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = String(date.getFullYear()).slice(-2)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day}/${month}/${year} ${hours}:${minutes}`
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// Modal functions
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

// Action functions



const downloadBackup = async (backup: Backup) => {
  if (backup.status !== 'completed') return

  try {
    // Simulação - será substituído pela API real do HestiaCP
    await new Promise(resolve => setTimeout(resolve, 500))

    success(`Download do backup "${backup.name}" iniciado!`)
  } catch (error) {
    console.error('Erro ao baixar backup:', error)
    showModal('Erro', 'Erro ao baixar backup', 'error')
  }
}

const restoreBackup = async (backup: Backup) => {
  if (backup.status !== 'completed') return

  showModal(
    'Confirmar Restauração',
    `Tem certeza que deseja restaurar o backup "${backup.name}"? Esta ação irá substituir os dados atuais.`,
    'confirm',
    true,
    executeRestore
  )
}

const executeRestore = async () => {
  try {
    // Simulação - será substituído pela API real do HestiaCP
    await new Promise(resolve => setTimeout(resolve, 1000))

    success('Backup restaurado com sucesso!')
  } catch (error) {
    console.error('Erro ao restaurar backup:', error)
    showModal('Erro', 'Erro ao restaurar backup', 'error')
  }
}



onMounted(() => {
  loadBackups()
})
</script>

<style scoped>
/* Page Galaxy */
.page-galaxy {
  width: 100%;
  padding: 20px;
  box-sizing: border-box;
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

/* Card Wrapper */
.card-wrapper {
  padding: 20px;
  margin: 0 -20px;
  box-sizing: border-box;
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
  border-radius: 20px;
  overflow: hidden;
}

@keyframes pulse {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.1); }
}

.card-body {
  position: relative;
  z-index: 1;
}

.card-header-galaxy {
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title-galaxy {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-galaxy-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
  border: 1px solid rgba(168, 85, 247, 0.5);
  color: white;
  padding: 10px 20px;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-galaxy-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
}

/* Filters */
.filters-section {
  margin-bottom: 24px;
}

.search-input-wrapper {
  position: relative;
  width: 100%;
}

.search-input {
  width: 100%;
  padding: 14px 16px 14px 45px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: #ffffff;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
  box-sizing: border-box;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.search-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.search-icon {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  pointer-events: none;
}

/* Table Wrapper */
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
  padding: 16px;
  text-align: left;
  color: white;
  font-weight: 600;
  font-size: 14px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.table-galaxy tbody tr {
  transition: all 0.2s ease;
}

.table-galaxy td {
  padding: 16px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  vertical-align: middle;
}

.table-galaxy tbody tr:hover {
  background: rgba(168, 85, 247, 0.15);
}

.table-galaxy tbody tr:last-child td {
  border-bottom: none;
}

.backup-type-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.backup-type-icon {
  color: rgba(168, 85, 247, 0.8);
  font-size: 16px;
}

.backup-name {
  font-weight: 600;
}

.backup-size {
  font-family: monospace;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.backup-date {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
}

.backup-date i {
  color: rgba(168, 85, 247, 0.7);
  font-size: 11px;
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

.backup-row {
  transition: all 0.2s ease;
}

.backup-row:hover {
  background: rgba(168, 85, 247, 0.08);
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

/* Responsividade */
@media (max-width: 768px) {
  .card-header-galaxy {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .modal-container {
    width: 95%;
    margin: 20px;
  }

  .form-actions {
    flex-direction: column;
  }

  .table-galaxy th,
  .table-galaxy td {
    padding: 12px 8px;
  }

  .backup-description {
    max-width: 150px;
  }

  .action-buttons {
    flex-direction: column;
    gap: 4px;
  }

  .btn-action {
    padding: 6px 10px;
    font-size: 11px;
  }
}

/* File Upload Styles */
.file-upload-area {
  border: 2px dashed rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: rgba(30, 27, 75, 0.3);
}

.file-upload-area:hover {
  border-color: rgba(168, 85, 247, 0.6);
  background: rgba(30, 27, 75, 0.5);
}

.file-input {
  display: none;
}

.file-upload-placeholder {
  color: rgba(255, 255, 255, 0.6);
}

.file-upload-placeholder i {
  font-size: 32px;
  margin-bottom: 10px;
  display: block;
  color: rgba(168, 85, 247, 0.6);
}

.file-upload-placeholder p {
  margin: 5px 0 10px 0;
  font-weight: 500;
}

.file-upload-placeholder small {
  color: rgba(255, 255, 255, 0.4);
  font-size: 12px;
}

.file-upload-preview {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.file-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.badge-preview {
  width: 40px;
  height: 40px;
  object-fit: contain;
  border-radius: 4px;
  border: 1px solid rgba(168, 85, 247, 0.3);
}

.file-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.file-info i {
  color: rgba(168, 85, 247, 0.8);
  font-size: 18px;
}

.file-info span {
  font-weight: 500;
  color: white;
  font-size: 14px;
}

.file-info small {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
}

.btn-clear-file {
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #fca5a5;
  padding: 6px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-clear-file:hover {
  background: rgba(239, 68, 68, 0.3);
  color: white;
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

/* Backup Notice */
.backup-notice {
  background: rgba(168, 85, 247, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 20px;
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.backup-notice i {
  color: rgba(168, 85, 247, 0.8);
  font-size: 16px;
  margin-top: 2px;
}

.backup-notice div {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  line-height: 1.4;
}

.backup-notice strong {
  color: rgba(168, 85, 247, 0.9);
}
</style>
