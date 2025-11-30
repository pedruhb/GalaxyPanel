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

    <!-- Modal de Criar Emblema -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showCreateModal" class="modal-overlay" @click.self="closeCreateModal">
          <div class="modal-container">
            <div class="modal-card" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">
            <i class="fas fa-plus-circle"></i>
            Novo Emblema
          </h3>
          <button @click="closeCreateModal" class="btn-close">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <form @submit.prevent="submitCreateBadge" class="modal-body">
          <div class="form-row">
            <div class="form-group">
              <label for="badgeCode" class="form-label">Código do Emblema *</label>
              <input
                id="badgeCode"
                v-model="createForm.code"
                type="text"
                class="form-input"
                placeholder="Ex: BADGE001"
                required
              >
              <small class="form-hint">
                Código único do emblema (será prefixado com seu usuário)
              </small>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="badgeName" class="form-label">Nome do Emblema *</label>
              <input
                id="badgeName"
                v-model="createForm.name"
                type="text"
                class="form-input"
                placeholder="Nome do emblema"
                required
              >
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="badgeDescription" class="form-label">Descrição</label>
              <textarea
                id="badgeDescription"
                v-model="createForm.description"
                class="form-textarea"
                placeholder="Descrição opcional do emblema"
                rows="3"
              ></textarea>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="badgeFile" class="form-label">Arquivo do Emblema (.gif) *</label>
              <div class="file-upload-area" @click="$refs.badgeFileInput.click()" @dragover.prevent @drop.prevent>
              <input
                ref="badgeFileInput"
                id="badgeFile"
                name="badgeFile"
                type="file"
                accept=".gif"
                @change="handleFileSelect"
                class="file-input"
              >
                <div v-if="!selectedFile" class="file-upload-placeholder">
                  <i class="fas fa-cloud-upload-alt"></i>
                  <p>Clique para selecionar ou arraste um arquivo .gif</p>
                  <small>Máximo: 60x60 pixels</small>
                </div>
                <div v-else class="file-upload-preview">
                  <div class="file-preview">
                    <img v-if="previewUrl" :src="previewUrl" alt="Preview" class="badge-preview">
                    <div class="file-info">
                      <i class="fas fa-file-image"></i>
                      <span>{{ selectedFile.name }}</span>
                      <small>{{ formatBytes(selectedFile.size) }}</small>
                    </div>
                  </div>
                  <button @click.stop="clearFile" class="btn-clear-file">
                    <i class="fas fa-times"></i>
                  </button>
                </div>
              </div>
              <small class="form-hint">
                Arquivo GIF do emblema (obrigatório, máximo 60x60 pixels)
              </small>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" @click="closeCreateModal" class="btn-secondary">
              <i class="fas fa-times"></i> Cancelar
            </button>
            <button type="submit" :disabled="isSubmitting" class="btn-primary">
              <i class="fas fa-spinner fa-spin" v-if="isSubmitting"></i>
              <i class="fas fa-save" v-else></i>
              Criar Emblema
            </button>
          </div>
        </form>
      </div>
    </div>
    </div>
    </Transition>
    </Teleport>

    <!-- Modal de Editar Emblema -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showEditModal" class="modal-overlay" @click.self="closeEditModal">
          <div class="modal-container">
            <div class="modal-card" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">
            <i class="fas fa-edit"></i>
            Editar Emblema
          </h3>
          <button @click="closeEditModal" class="btn-close">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <form @submit.prevent="submitEditBadge" class="modal-body">
          <div class="form-row">
            <div class="form-group">
              <label for="editBadgeCode" class="form-label">Código do Emblema</label>
              <input
                id="editBadgeCode"
                v-model="editForm.code"
                type="text"
                class="form-input"
                disabled
              >
              <small class="form-hint">
                Código não pode ser alterado
              </small>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="editBadgeName" class="form-label">Nome do Emblema *</label>
              <input
                id="editBadgeName"
                v-model="editForm.name"
                type="text"
                class="form-input"
                placeholder="Nome do emblema"
                required
              >
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="editBadgeDescription" class="form-label">Descrição</label>
              <textarea
                id="editBadgeDescription"
                v-model="editForm.description"
                class="form-textarea"
                placeholder="Descrição opcional do emblema"
                rows="3"
              ></textarea>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" @click="closeEditModal" class="btn-secondary">
              <i class="fas fa-times"></i> Cancelar
            </button>
            <button type="submit" :disabled="isSubmitting" class="btn-primary">
              <i class="fas fa-spinner fa-spin" v-if="isSubmitting"></i>
              <i class="fas fa-save" v-else></i>
              Salvar Alterações
            </button>
          </div>
        </form>
      </div>
    </div>
    </div>
    </Transition>
    </Teleport>
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-shield-alt mr-2"></i>
        Gestão de Emblemas
      </h1>
      <p class="dashboard-subtitle">Gerencie os emblemas do seu hotel</p>
    </div>

    <!-- Card de Emblemas -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-shield-alt"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Emblemas Hospedados</h3>
            <p class="action-description">Gerencie os emblemas do seu hotel</p>
          </div>
          <button @click="openCreateModal" class="btn-galaxy-primary">
            <i class="fas fa-plus"></i>
            Novo Emblema
          </button>
        </div>
        <div class="action-content">

          <!-- Filtros -->
          <div class="filters-section">
            <div class="search-input-wrapper">
              <input
                v-model="searchQuery"
                type="text"
                class="search-input"
                placeholder="Buscar por código, nome ou descrição..."
                @input="filterBadges"
              >
              <i class="fas fa-search search-icon"></i>
            </div>
          </div>

          <!-- Tabela de Emblemas -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy">
                <thead class="table-header-sticky">
                  <tr>
                    <th>Imagem</th>
                    <th>Código</th>
                    <th>Nome</th>
                    <th>Descrição</th>
                    <th>Data</th>
                    <th>Ações</th>
                  </tr>
                </thead>
              <tbody>
                <tr v-if="filteredBadges.length === 0 && !isLoading" class="empty-row">
                  <td colspan="6" class="empty-state">
                    <i class="fas fa-shield-alt"></i>
                    <p>{{ searchQuery ? 'Nenhum emblema encontrado' : 'Nenhum emblema hospedado' }}</p>
                  </td>
                </tr>
                <tr v-for="badge in filteredBadges" :key="badge.id" class="badge-row">
                  <td>
                    <div class="badge-image-container">
                      <img :src="getBadgeImageUrl(badge.code)" :alt="badge.name" class="badge-image"
                           @error="handleImageError">
                    </div>
                  </td>
                  <td>
                    <span class="badge-code">{{ badge.code }}</span>
                  </td>
                  <td>
                    <span class="badge-name">{{ badge.name }}</span>
                  </td>
                  <td class="badge-description">{{ badge.description || '-' }}</td>
                  <td>
                    <span class="badge-date">
                      <i class="fas fa-calendar"></i>
                      {{ formatDate(badge.created_at || badge.data || Date.now()) }}
                    </span>
                  </td>
                  <td>
                    <div class="action-buttons">
                      <button @click="editBadge(badge)" class="btn btn-sm btn-warning" title="Editar">
                        <i class="fas fa-edit"></i>
                        Editar
                      </button>
                      <button @click="confirmDelete(badge)" class="btn btn-sm btn-danger" title="Excluir">
                        <i class="fas fa-trash"></i>
                        Excluir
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

interface Badge {
  id: number
  code: string
  name: string
  description?: string
  created_at?: string
  data?: number
}


const badges = ref<Badge[]>([])
const filteredBadges = ref<Badge[]>([])
const searchQuery = ref('')
const isLoading = ref(false)
const isSubmitting = ref(false)
const isDeleting = ref(false)
const badgeToDelete = ref<Badge | null>(null)

// Toast notifications
const { success, error } = useToast()

// File upload
const selectedFile = ref<File | null>(null)
const previewUrl = ref<string | null>(null)

const showCreateModal = ref(false)
const showEditModal = ref(false)

const createForm = ref({
  code: '',
  name: '',
  description: ''
})

const editForm = ref({
  code: '',
  name: '',
  description: ''
})

const editingBadge = ref<Badge | null>(null)

// Modal state
const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false,
  onConfirm: null as (() => void) | null
})


// Computed para badges filtrados
const filteredBadgesComputed = computed(() => {
  if (!searchQuery.value.trim()) {
    return badges.value
  }

  const query = searchQuery.value.toLowerCase().trim()
  return badges.value.filter(badge =>
    badge.code.toLowerCase().includes(query) ||
    badge.name.toLowerCase().includes(query) ||
    (badge.description && badge.description.toLowerCase().includes(query))
  )
})

// Carregar emblemas hospedados pelo usuário
const loadBadges = async () => {
  try {
    isLoading.value = true

    const response = await axios.get('/user-api/badges')

    if (response.data.success) {
      badges.value = response.data.data.map((badge: any) => ({
        id: badge.id,
        code: badge.code,
        name: badge.name || badge.code,
        description: badge.description || '',
        created_at: badge.created_at || new Date().toISOString()
      }))
      filteredBadges.value = [...badges.value]
    } else {
      // Fallback para dados mock em caso de erro
      badges.value = [
        {
          id: 1,
          code: 'TEST_BADGE001',
          name: 'Emblema de Teste',
          description: 'Emblema para testes',
          created_at: new Date().toISOString()
        },
        {
          id: 2,
          code: 'TEST_BADGE002',
          name: 'Emblema Premium',
          description: 'Emblema especial para usuários premium',
          created_at: new Date(Date.now() - 86400000).toISOString()
        },
        {
          id: 3,
          code: 'TEST_BADGE003',
          name: 'Emblema VIP',
          description: '',
          created_at: new Date(Date.now() - 172800000).toISOString()
        }
      ]
      filteredBadges.value = [...badges.value]
    }
  } catch (error) {
    console.error('Erro ao carregar emblemas:', error)
    // Fallback para dados mock em caso de erro
    badges.value = []
    filteredBadges.value = []
  } finally {
    isLoading.value = false
  }
}

// Filtrar emblemas
const filterBadges = () => {
  filteredBadges.value = filteredBadgesComputed.value
}

// Gerar placeholder SVG para emblemas
const getBadgePlaceholder = () => {
  return `data:image/svg+xml;base64,${btoa(`
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="6" fill="rgba(168, 85, 247, 0.08)"/>
      <rect x="2" y="2" width="28" height="28" rx="4" stroke="rgba(168, 85, 247, 0.2)" stroke-width="1" fill="none"/>
      <circle cx="16" cy="13" r="4" fill="rgba(168, 85, 247, 0.3)"/>
      <path d="M10 22h12l-3-4-3 3-3-2z" fill="rgba(168, 85, 247, 0.3)"/>
      <text x="16" y="28" text-anchor="middle" fill="rgba(168, 85, 247, 0.5)" font-family="Arial, sans-serif" font-size="6" font-weight="bold">?</text>
    </svg>
  `)}`
}

// Obter URL da imagem do emblema
const getBadgeImageUrl = (code: string) => {
  // Simulação - será substituído pela URL real
  // Por enquanto, retorna o placeholder já que as imagens não existem
  return getBadgePlaceholder()
}

// Tratamento de erro de imagem
const handleImageError = (event: Event) => {
  const img = event.target as HTMLImageElement
  // Placeholder SVG inline para quando a imagem não carrega
  img.src = `data:image/svg+xml;base64,${btoa(`
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="6" fill="rgba(168, 85, 247, 0.1)"/>
      <rect x="4" y="4" width="24" height="24" rx="3" stroke="rgba(168, 85, 247, 0.3)" stroke-width="1" fill="none"/>
      <circle cx="16" cy="14" r="3" fill="rgba(168, 85, 247, 0.4)"/>
      <path d="M12 20h8l-2-3-2 2-2-1z" fill="rgba(168, 85, 247, 0.4)"/>
      <circle cx="22" cy="8" r="1.5" fill="rgba(239, 68, 68, 0.6)"/>
      <path d="M19 6l3 3" stroke="rgba(239, 68, 68, 0.6)" stroke-width="1" stroke-linecap="round"/>
    </svg>
  `)}`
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
const openCreateModal = () => {
  createForm.value = {
    code: '',
    name: '',
    description: ''
  }
  showCreateModal.value = true
}

const closeCreateModal = () => {
  showCreateModal.value = false
  createForm.value = {
    code: '',
    name: '',
    description: ''
  }
}

const submitCreateBadge = async () => {
  if (!createForm.value.code.trim() || !createForm.value.name.trim()) {
    error('Código e nome são obrigatórios')
    return
  }

  if (!selectedFile.value) {
    error('Selecione um arquivo GIF para o emblema')
    return
  }

  try {
    isSubmitting.value = true

    // Simulação - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Simular criação
    const newBadge = {
      id: Math.max(...badges.value.map(b => b.id), 0) + 1,
      code: createForm.value.code.toUpperCase(),
      name: createForm.value.name,
      description: createForm.value.description || '',
      created_at: new Date().toISOString()
    }
    badges.value.unshift(newBadge)
    filteredBadges.value = [...badges.value]

    closeCreateModal()
    success('Emblema criado com sucesso!')
  } catch (error) {
    console.error('Erro ao criar emblema:', error)
    error('Erro ao criar emblema')
  } finally {
    isSubmitting.value = false
  }
}

const editBadge = (badge: Badge) => {
  editingBadge.value = badge
  editForm.value = {
    code: badge.code,
    name: badge.name,
    description: badge.description || ''
  }
  showEditModal.value = true
}

const closeEditModal = () => {
  showEditModal.value = false
  editingBadge.value = null
  editForm.value = {
    code: '',
    name: '',
    description: ''
  }
}

const submitEditBadge = async () => {
  if (!editingBadge.value) return

  if (!editForm.value.name.trim()) {
    error('Nome é obrigatório')
    return
  }

  try {
    isSubmitting.value = true

    // Simulação - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Simular edição
    const index = badges.value.findIndex(b => b.id === editingBadge.value?.id)
    if (index > -1) {
      badges.value[index] = {
        ...badges.value[index],
        name: editForm.value.name,
        description: editForm.value.description
      }
      filteredBadges.value = [...badges.value]
    }

    closeEditModal()
    showModal('Sucesso', 'Emblema atualizado com sucesso!', 'success')
  } catch (error) {
    console.error('Erro ao editar emblema:', error)
    showModal('Erro', 'Erro ao editar emblema', 'error')
  } finally {
    isSubmitting.value = false
  }
}

const confirmDelete = (badge: Badge) => {
  badgeToDelete.value = badge
  showModal(
    'Confirmar Exclusão',
    `Tem certeza que deseja excluir o emblema "${badge.name}"? Esta ação não pode ser desfeita.`,
    'confirm',
    true,
    executeDelete
  )
}

const executeDelete = async () => {
  if (!badgeToDelete.value) return

  try {
    isDeleting.value = true

    // Simulação - será substituído pela API real
    await new Promise(resolve => setTimeout(resolve, 500))

    // Simular exclusão
    const index = badges.value.findIndex(b => b.id === badgeToDelete.value?.id)
    if (index > -1) {
      badges.value.splice(index, 1)
      filteredBadges.value = [...badges.value]
    }

    badgeToDelete.value = null
    success('Emblema excluído com sucesso!')
  } catch (error) {
    console.error('Erro ao excluir emblema:', error)
    error('Erro ao excluir emblema')
  } finally {
    isDeleting.value = false
  }
}

// File upload functions
const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    validateAndSetFile(file)
  }
}

const validateAndSetFile = (file: File) => {
  // Verificar se é GIF
  if (!file.type.includes('gif')) {
    error('Apenas arquivos GIF são permitidos')
    return
  }

  // Verificar tamanho do arquivo (max 1MB)
  if (file.size > 1024 * 1024) {
    error('Arquivo muito grande. Máximo 1MB')
    return
  }

  // Criar preview
  const reader = new FileReader()
  reader.onload = (e) => {
    const img = new Image()
    img.onload = () => {
      // Verificar dimensões (max 60x60)
      if (img.width > 60 || img.height > 60) {
        error('Imagem muito grande. Máximo 60x60 pixels')
        return
      }
      previewUrl.value = e.target?.result as string
      selectedFile.value = file
    }
    img.src = e.target?.result as string
  }
  reader.readAsDataURL(file)
}

const clearFile = () => {
  selectedFile.value = null
  previewUrl.value = null
  const input = document.getElementById('badgeFile') as HTMLInputElement
  if (input) input.value = ''
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

onMounted(() => {
  loadBadges()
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

.badge-image-container {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid rgba(168, 85, 247, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(168, 85, 247, 0.05);
}

.badge-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 5px;
}

.badge-code {
  font-family: monospace;
  font-weight: 600;
  color: rgba(168, 85, 247, 0.9);
}

.badge-name {
  font-weight: 600;
}

.badge-description {
  max-width: 200px;
  word-wrap: break-word;
  word-break: break-word;
  line-height: 1.4;
}

.badge-date {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
}

.badge-date i {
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

  .badge-description {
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
</style>
