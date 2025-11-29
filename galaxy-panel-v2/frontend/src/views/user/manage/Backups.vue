<template>
  <div class="dashboard-galaxy">
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-shield-alt mr-2"></i>
        Gestão de Backups
      </h1>
      <p class="dashboard-subtitle">Visualize e baixe backups do seu servidor</p>
    </div>

    <!-- Status de Backup -->
    <div class="backup-status-grid mb-4">
      <div class="status-card">
        <div class="status-icon">
          <i class="fas fa-clock"></i>
        </div>
        <div class="status-info">
          <h3 class="status-title">Último Backup</h3>
          <p class="status-value">{{ lastBackupTime }}</p>
          <span class="status-label">Backup automático diário</span>
        </div>
      </div>

      <div class="status-card">
        <div class="status-icon">
          <i class="fas fa-database"></i>
        </div>
        <div class="status-info">
          <h3 class="status-title">Total de Backups</h3>
          <p class="status-value">{{ totalBackups }}</p>
          <span class="status-label">Arquivos disponíveis</span>
        </div>
      </div>

      <div class="status-card">
        <div class="status-icon">
          <i class="fas fa-hdd"></i>
        </div>
        <div class="status-info">
          <h3 class="status-title">Espaço Usado</h3>
          <p class="status-value">{{ formatBytes(totalBackupSize) }}</p>
          <span class="status-label">Tamanho total dos backups</span>
        </div>
      </div>

      <div class="status-card">
        <div class="status-icon">
          <i class="fas fa-check-circle"></i>
        </div>
        <div class="status-info">
          <h3 class="status-title">Status</h3>
          <p class="status-value status-success">Ativo</p>
          <span class="status-label">Sistema funcionando</span>
        </div>
      </div>
    </div>

    <!-- Filtros e Ações -->
    <div class="backup-controls mb-4">
      <div class="backup-filters">
        <div class="filter-group">
          <label class="filter-label">
            <i class="fas fa-search"></i> Buscar
          </label>
          <input
            type="text"
            class="filter-input"
            v-model="searchQuery"
            placeholder="Nome do arquivo..."
          >
        </div>

        <div class="filter-group">
          <label class="filter-label">
            <i class="fas fa-filter"></i> Tipo
          </label>
          <select class="filter-input" v-model="typeFilter">
            <option value="">Todos os tipos</option>
            <option value="full">Backup Completo</option>
            <option value="database">Apenas Banco</option>
            <option value="files">Apenas Arquivos</option>
          </select>
        </div>

        <div class="filter-group">
          <label class="filter-label">
            <i class="fas fa-calendar"></i> Período
          </label>
          <select class="filter-input" v-model="periodFilter">
            <option value="">Todos os períodos</option>
            <option value="today">Hoje</option>
            <option value="week">Última semana</option>
            <option value="month">Último mês</option>
            <option value="older">Mais antigos</option>
          </select>
        </div>
      </div>

      <div class="backup-actions">
        <button @click="refreshBackups" class="btn btn-secondary btn-sm">
          <i class="fas fa-sync-alt"></i>
          Atualizar
        </button>
        <button @click="createBackup" :disabled="creatingBackup" class="btn btn-primary btn-sm">
          <i v-if="creatingBackup" class="fas fa-spinner fa-spin"></i>
          <i v-else class="fas fa-plus"></i>
          Criar Backup
        </button>
      </div>
    </div>

    <!-- Lista de Backups -->
    <div class="backup-list">
      <div v-if="filteredBackups.length === 0" class="no-backups">
        <div class="no-backups-icon">
          <i class="fas fa-archive"></i>
        </div>
        <h3>Nenhum backup encontrado</h3>
        <p>Não foram encontrados backups com os filtros aplicados.</p>
        <button @click="clearFilters" class="btn btn-secondary">
          <i class="fas fa-times"></i>
          Limpar Filtros
        </button>
      </div>

      <div v-else class="backup-items">
        <div
          v-for="backup in paginatedBackups"
          :key="backup.id"
          class="backup-item"
          :class="{ 'selected': selectedBackup === backup.id }"
        >
          <div class="backup-info">
            <div class="backup-icon">
              <i :class="getBackupIcon(backup.type)"></i>
            </div>
            <div class="backup-details">
              <div class="backup-name">{{ backup.name }}</div>
              <div class="backup-meta">
                <span class="backup-type">{{ getBackupTypeLabel(backup.type) }}</span>
                <span class="backup-size">{{ formatBytes(backup.size) }}</span>
                <span class="backup-date">{{ formatDate(backup.createdAt) }}</span>
              </div>
            </div>
          </div>

          <div class="backup-status">
            <span class="status-badge" :class="`status-${backup.status}`">
              {{ getBackupStatusLabel(backup.status) }}
            </span>
          </div>

          <div class="backup-actions">
            <button
              @click="downloadBackup(backup)"
              :disabled="backup.status !== 'completed'"
              class="btn btn-sm btn-primary"
              title="Download"
            >
              <i class="fas fa-download"></i>
            </button>
            <button
              @click="restoreBackup(backup)"
              :disabled="backup.status !== 'completed'"
              class="btn btn-sm btn-warning"
              title="Restaurar"
            >
              <i class="fas fa-undo"></i>
            </button>
            <button
              @click="deleteBackup(backup)"
              class="btn btn-sm btn-danger"
              title="Excluir"
            >
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Paginação -->
    <div v-if="filteredBackups.length > itemsPerPage" class="backup-pagination">
      <button
        @click="currentPage--"
        :disabled="currentPage === 1"
        class="pagination-btn"
      >
        <i class="fas fa-chevron-left"></i>
      </button>

      <span class="pagination-info">
        Página {{ currentPage }} de {{ totalPages }} ({{ filteredBackups.length }} backups)
      </span>

      <button
        @click="currentPage++"
        :disabled="currentPage === totalPages"
        class="pagination-btn"
      >
        <i class="fas fa-chevron-right"></i>
      </button>
    </div>

    <!-- Modal de Confirmação -->
    <div v-if="confirmModal.isOpen" class="custom-modal-overlay" @click="closeConfirmModal">
      <div class="custom-modal" @click.stop>
        <div class="custom-modal-header">
          <div class="modal-icon" :class="getConfirmIconClass(confirmModal.type)">
            <i :class="getConfirmIcon(confirmModal.type)"></i>
          </div>
          <h3 class="custom-modal-title">{{ confirmModal.title }}</h3>
          <button @click="closeConfirmModal" class="custom-modal-close">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="custom-modal-body">
          <p class="modal-description">{{ confirmModal.message }}</p>
        </div>
        <div class="custom-modal-footer">
          <button v-if="confirmModal.showCancel" type="button" @click="closeConfirmModal" class="btn-secondary">
            Cancelar
          </button>
          <button @click="handleConfirmAction" class="btn-primary">
            Confirmar
          </button>
        </div>
      </div>
    </div>

    <!-- Modal de Criação de Backup -->
    <div v-if="createModal.isOpen" class="custom-modal-overlay" @click="closeCreateModal">
      <div class="custom-modal" @click.stop>
        <div class="custom-modal-header">
          <div class="modal-icon">
            <i class="fas fa-plus"></i>
          </div>
          <h3 class="custom-modal-title">Criar Novo Backup</h3>
          <button @click="closeCreateModal" class="custom-modal-close">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="custom-modal-body">
          <form @submit.prevent="confirmCreateBackup" class="create-backup-form">
            <div class="form-group">
              <label class="form-label">Tipo de Backup</label>
              <select class="form-input" v-model="backupForm.type" required>
                <option value="full">Backup Completo (Arquivos + Banco)</option>
                <option value="database">Apenas Banco de Dados</option>
                <option value="files">Apenas Arquivos</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Nome do Backup (opcional)</label>
              <input
                type="text"
                class="form-input"
                v-model="backupForm.name"
                placeholder="backup-manual-2024-01-15"
              >
            </div>

            <div class="backup-notice">
              <i class="fas fa-info-circle"></i>
              <div>
                <strong>Atenção:</strong> Backups podem levar alguns minutos para serem criados dependendo do tamanho dos dados.
              </div>
            </div>
          </form>
        </div>
        <div class="custom-modal-footer">
          <button type="button" @click="closeCreateModal" class="btn-secondary">
            Cancelar
          </button>
          <button @click="confirmCreateBackup" :disabled="creatingBackup" class="btn-primary">
            <i v-if="creatingBackup" class="fas fa-spinner fa-spin"></i>
            <i v-else class="fas fa-play"></i>
            Iniciar Backup
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

const { success, error, warning } = useToast()

// Backup data
const lastBackupTime = ref('2 horas atrás')
const totalBackups = ref(24)
const totalBackupSize = ref(5.2 * 1024 * 1024 * 1024) // 5.2GB

// Filters
const searchQuery = ref('')
const typeFilter = ref('')
const periodFilter = ref('')

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(10)
const selectedBackup = ref<number | null>(null)

// Loading states
const creatingBackup = ref(false)
const downloadingBackup = ref(false)

// Mock backup data
const backups = ref([
  {
    id: 1,
    name: 'backup-diario-2024-01-15',
    type: 'full',
    size: 2.1 * 1024 * 1024 * 1024, // 2.1GB
    status: 'completed',
    createdAt: new Date('2024-01-15T02:00:00'),
    downloadUrl: '#'
  },
  {
    id: 2,
    name: 'backup-diario-2024-01-14',
    type: 'full',
    size: 2.0 * 1024 * 1024 * 1024, // 2.0GB
    status: 'completed',
    createdAt: new Date('2024-01-14T02:00:00'),
    downloadUrl: '#'
  },
  {
    id: 3,
    name: 'backup-manual-database',
    type: 'database',
    size: 256 * 1024 * 1024, // 256MB
    status: 'completed',
    createdAt: new Date('2024-01-13T15:30:00'),
    downloadUrl: '#'
  },
  {
    id: 4,
    name: 'backup-diario-2024-01-13',
    type: 'full',
    size: 1.9 * 1024 * 1024 * 1024, // 1.9GB
    status: 'completed',
    createdAt: new Date('2024-01-13T02:00:00'),
    downloadUrl: '#'
  },
  {
    id: 5,
    name: 'backup-semanal-2024-01-07',
    type: 'full',
    size: 3.2 * 1024 * 1024 * 1024, // 3.2GB
    status: 'completed',
    createdAt: new Date('2024-01-07T02:00:00'),
    downloadUrl: '#'
  }
])

// Computed properties
const filteredBackups = computed(() => {
  let filtered = backups.value

  // Search filter
  if (searchQuery.value) {
    filtered = filtered.filter(backup =>
      backup.name.toLowerCase().includes(searchQuery.value.toLowerCase())
    )
  }

  // Type filter
  if (typeFilter.value) {
    filtered = filtered.filter(backup => backup.type === typeFilter.value)
  }

  // Period filter
  if (periodFilter.value) {
    const now = new Date()
    filtered = filtered.filter(backup => {
      const diffTime = now.getTime() - backup.createdAt.getTime()
      const diffDays = diffTime / (1000 * 60 * 60 * 24)

      switch (periodFilter.value) {
        case 'today':
          return diffDays < 1
        case 'week':
          return diffDays <= 7
        case 'month':
          return diffDays <= 30
        case 'older':
          return diffDays > 30
        default:
          return true
      }
    })
  }

  return filtered
})

const paginatedBackups = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredBackups.value.slice(start, end)
})

const totalPages = computed(() => Math.ceil(filteredBackups.value.length / itemsPerPage.value))

// Modal states
const confirmModal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'confirm' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: true,
  action: '' as string,
  backup: null as any
})

const createModal = ref({
  isOpen: false
})

const backupForm = ref({
  type: 'full',
  name: ''
})

// Utility functions
const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const formatDate = (date: Date) => {
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getBackupIcon = (type: string) => {
  switch (type) {
    case 'full':
      return 'fas fa-archive'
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
      return 'Banco de Dados'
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
    case 'running':
      return 'Executando'
    case 'failed':
      return 'Falhou'
    default:
      return status
  }
}

// Actions
const refreshBackups = async () => {
  try {
    // Simulação - será substituído pela API real
    success('Lista de backups atualizada!')
    currentPage.value = 1
  } catch (err) {
    error('Erro ao atualizar backups')
  }
}

const createBackup = () => {
  createModal.value.isOpen = true
}

const confirmCreateBackup = async () => {
  creatingBackup.value = true

  try {
    // Simulação - será substituído pela API real do HestiaCP
    await new Promise(resolve => setTimeout(resolve, 2000))

    const newBackup = {
      id: Date.now(),
      name: backupForm.value.name || `backup-manual-${new Date().toISOString().split('T')[0]}`,
      type: backupForm.value.type,
      size: 0, // Será atualizado quando concluído
      status: 'running',
      createdAt: new Date(),
      downloadUrl: '#'
    }

    backups.value.unshift(newBackup)

    success('Backup iniciado! Você será notificado quando concluído.')
    closeCreateModal()

    // Simular conclusão após alguns segundos
    setTimeout(() => {
      const backup = backups.value.find(b => b.id === newBackup.id)
      if (backup) {
        backup.status = 'completed'
        backup.size = Math.random() * 1024 * 1024 * 1024 // Random size
        success(`Backup "${backup.name}" concluído com sucesso!`)
      }
    }, 5000)

  } catch (err) {
    error('Erro ao criar backup')
    console.error('Erro ao criar backup:', err)
  } finally {
    creatingBackup.value = false
  }
}

const downloadBackup = async (backup: any) => {
  if (backup.status !== 'completed') return

  downloadingBackup.value = true

  try {
    // Simulação - será substituído pelo download real
    success(`Download do backup "${backup.name}" iniciado!`)

    // Simular download
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Aqui seria feito o download real do arquivo
    // window.open(backup.downloadUrl, '_blank')

  } catch (err) {
    error('Erro ao fazer download do backup')
  } finally {
    downloadingBackup.value = false
  }
}

const restoreBackup = (backup: any) => {
  confirmModal.value = {
    isOpen: true,
    title: 'Restaurar Backup',
    message: `Tem certeza que deseja restaurar o backup "${backup.name}"? Esta ação irá sobrescrever os dados atuais e pode causar perda de dados recentes.`,
    type: 'warning',
    showCancel: true,
    action: 'restore',
    backup
  }
}

const deleteBackup = (backup: any) => {
  confirmModal.value = {
    isOpen: true,
    title: 'Excluir Backup',
    message: `Tem certeza que deseja excluir o backup "${backup.name}"? Esta ação não pode ser desfeita.`,
    type: 'danger',
    showCancel: true,
    action: 'delete',
    backup
  }
}

const clearFilters = () => {
  searchQuery.value = ''
  typeFilter.value = ''
  periodFilter.value = ''
  currentPage.value = 1
}

// Modal handlers
const closeConfirmModal = () => {
  confirmModal.value.isOpen = false
  confirmModal.value.action = ''
  confirmModal.value.backup = null
}

const handleConfirmAction = async () => {
  const action = confirmModal.value.action
  const backup = confirmModal.value.backup

  if (!backup) return

  try {
    if (action === 'restore') {
      // Simulação - será substituído pela API real
      warning(`Restauração do backup "${backup.name}" iniciada. Isso pode levar alguns minutos.`)
    } else if (action === 'delete') {
      // Remove from list
      const index = backups.value.findIndex(b => b.id === backup.id)
      if (index !== -1) {
        backups.value.splice(index, 1)
        success(`Backup "${backup.name}" excluído com sucesso!`)
      }
    }
  } catch (err) {
    error(`Erro ao ${action === 'restore' ? 'restaurar' : 'excluir'} backup`)
  }

  closeConfirmModal()
}

const closeCreateModal = () => {
  createModal.value.isOpen = false
  backupForm.value = {
    type: 'full',
    name: ''
  }
}

// Watchers
const resetPaginationOnFilter = () => {
  currentPage.value = 1
}

// Load initial data
const loadBackups = async () => {
  try {
    // Simulação - será substituído pela API real do HestiaCP
    console.log('Carregando lista de backups...')
  } catch (err) {
    console.error('Erro ao carregar backups:', err)
  }
}

// Helper functions for confirm modal
const getConfirmIcon = (type: string) => {
  switch (type) {
    case 'error':
      return 'fas fa-exclamation-triangle'
    case 'warning':
      return 'fas fa-exclamation-circle'
    case 'success':
      return 'fas fa-check-circle'
    case 'info':
    default:
      return 'fas fa-info-circle'
  }
}

const getConfirmIconClass = (type: string) => {
  switch (type) {
    case 'error':
      return 'icon-error'
    case 'warning':
      return 'icon-warning'
    case 'success':
      return 'icon-success'
    case 'info':
    default:
      return 'icon-info'
  }
}

onMounted(() => {
  loadBackups()
})
</script>

<style scoped>
/* Header */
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

/* Status Grid */
.backup-status-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.status-card {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.3s ease;
}

.status-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 40px rgba(168, 85, 247, 0.4);
  border-color: rgba(168, 85, 247, 0.5);
}

.status-icon {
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

.status-info {
  flex: 1;
}

.status-title {
  color: white;
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 4px 0;
}

.status-value {
  color: #a855f7;
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 2px 0;
}

.status-success {
  color: #22c55e !important;
}

.status-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
}

/* Controls */
.backup-controls {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  margin-bottom: 24px;
}

.backup-filters {
  display: flex;
  gap: 16px;
  flex: 1;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 180px;
}

.filter-label {
  display: flex;
  align-items: center;
  gap: 6px;
  color: white;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.filter-input {
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  outline: none;
  transition: all 0.3s ease;
}

.filter-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
}

.backup-actions {
  display: flex;
  gap: 8px;
}

/* Backup List */
.backup-list {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  overflow: hidden;
  min-height: 400px;
}

.no-backups {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
  color: rgba(255, 255, 255, 0.8);
}

.no-backups-icon {
  font-size: 48px;
  color: rgba(168, 85, 247, 0.4);
  margin-bottom: 16px;
}

.no-backups h3 {
  color: white;
  font-size: 20px;
  margin-bottom: 8px;
}

.no-backups p {
  margin-bottom: 20px;
}

.backup-items {
  padding: 0;
}

.backup-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 24px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  transition: all 0.3s ease;
}

.backup-item:hover {
  background: rgba(255, 255, 255, 0.03);
}

.backup-item:last-child {
  border-bottom: none;
}

.backup-item.selected {
  background: rgba(168, 85, 247, 0.1);
  border-left: 3px solid #a855f7;
}

.backup-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.backup-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.backup-details {
  flex: 1;
}

.backup-name {
  color: white;
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 4px;
}

.backup-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.backup-type {
  background: rgba(168, 85, 247, 0.2);
  color: #a855f7;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.backup-status {
  display: flex;
  align-items: center;
}

.status-badge {
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.status-completed {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
}

.status-running {
  background: rgba(245, 158, 11, 0.2);
  color: #f59e0b;
}

.status-failed {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.backup-actions {
  display: flex;
  gap: 4px;
}

/* Pagination */
.backup-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
  padding: 16px 0;
}

.pagination-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: rgba(30, 27, 75, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  transition: all 0.3s ease;
}

.pagination-btn:hover:not(:disabled) {
  background: rgba(168, 85, 247, 0.2);
  color: white;
  border-color: rgba(168, 85, 247, 0.5);
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-info {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  font-weight: 500;
}

/* Forms */
.create-backup-form {
  max-width: none;
}

.form-group {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  color: white;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 8px;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  outline: none;
  transition: all 0.3s ease;
}

.form-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.backup-notice {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 8px;
  margin-bottom: 20px;
}

.backup-notice i {
  color: #f59e0b;
  font-size: 16px;
  margin-top: 2px;
  flex-shrink: 0;
}

.backup-notice div {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  line-height: 1.4;
}

.backup-notice strong {
  color: #f59e0b;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

/* Botões */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border: none;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
  color: white;
  border: 1px solid rgba(168, 85, 247, 0.5);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(168, 85, 247, 0.4);
}

.btn-warning {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.8) 0%, rgba(217, 119, 6, 0.8) 100%);
  color: white;
  border: 1px solid rgba(245, 158, 11, 0.5);
}

.btn-warning:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.4);
}

.btn-danger {
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.8) 0%, rgba(220, 38, 38, 0.8) 100%);
  color: white;
  border: 1px solid rgba(239, 68, 68, 0.5);
}

.btn-danger:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4);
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

.btn-sm {
  padding: 6px 10px;
  font-size: 11px;
}

/* Responsividade */
@media (max-width: 1024px) {
  .backup-controls {
    flex-direction: column;
    gap: 20px;
  }

  .backup-filters {
    flex-wrap: wrap;
  }

  .filter-group {
    min-width: 140px;
  }
}

@media (max-width: 768px) {
  .dashboard-title {
    font-size: 28px;
  }

  .backup-status-grid {
    grid-template-columns: 1fr;
  }

  .backup-controls {
    padding: 20px;
  }

  .backup-filters {
    flex-direction: column;
    gap: 12px;
  }

  .filter-group {
    min-width: auto;
  }

  .backup-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding: 16px;
  }

  .backup-meta {
    flex-wrap: wrap;
    gap: 8px;
  }

  .backup-actions {
    align-self: flex-end;
  }

  .backup-pagination {
    flex-direction: column;
    gap: 8px;
  }

  .pagination-info {
    order: -1;
  }
}

/* Custom Modals */
.custom-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: modalSlideIn 0.3s ease;
}

.custom-modal {
  background: rgba(30, 27, 75, 0.95);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  max-width: 500px;
  width: 90%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.custom-modal-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.modal-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  flex-shrink: 0;
}

.icon-success { background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); }
.icon-error { background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); }
.icon-warning { background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); }
.icon-info { background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); }

.custom-modal-title {
  color: white;
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  flex: 1;
}

.custom-modal-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  padding: 8px;
  border-radius: 6px;
  transition: all 0.3s ease;
}

.custom-modal-close:hover {
  color: white;
  background: rgba(255, 255, 255, 0.1);
}

.custom-modal-body {
  padding: 24px;
}

.modal-description {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  line-height: 1.5;
  margin-bottom: 20px;
}

.custom-modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding: 24px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
  background: rgba(0, 0, 0, 0.1);
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@media (max-width: 480px) {
  .backup-list {
    border-radius: 12px;
  }

  .backup-item {
    padding: 12px;
  }

  .backup-meta {
    font-size: 11px;
  }

  .custom-modal {
    width: 95%;
    max-width: none;
  }

  .custom-modal-header,
  .custom-modal-body,
  .custom-modal-footer {
    padding: 20px;
  }

  .custom-modal-footer {
    flex-direction: column;
  }
}
</style>
