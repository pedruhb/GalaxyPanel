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
        <i class="fas fa-redo mr-2"></i>
        Reinstalar CMS
      </h1>
      <p class="dashboard-subtitle">Reinstale o CMS do seu servidor</p>
    </div>

    <!-- Card de Reinstalação -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-download"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Selecionar CMS</h3>
            <p class="action-description">Escolha qual CMS deseja reinstalar</p>
          </div>
        </div>
        <div class="action-content">

        <form @submit.prevent="handleReinstall">
            <!-- Seleção de CMS -->
            <div class="form-section">
              <label class="form-label">
                <i class="fas fa-list"></i>
                CMS Disponíveis
              </label>
              <div class="custom-select-wrapper">
                <div
                  class="custom-select"
                  data-select="cms"
                  @click="toggleSelect('cms')"
                  :class="{ 'open': selectOpen.cms }"
                >
                  <div class="custom-select-value">
                    <span v-if="!selectedCMS" class="placeholder">Selecione uma CMS...</span>
                    <span v-else class="selected-value">
                      {{ selectedCMSData?.nome }}{{ selectedCMSData?.disabled ? ` - Plano mínimo: ${selectedCMSData.plano_minimo}` : '' }}
                    </span>
                  </div>
                  <div class="custom-select-arrow">
                    <i class="fas fa-chevron-down" :class="{ 'rotated': selectOpen.cms }"></i>
                  </div>
                </div>
                <div class="custom-select-dropdown" v-show="selectOpen.cms">
                  <div
                    class="custom-select-option"
                    v-for="cms in availableCMS"
                    :key="cms.id"
                    @click="selectOption('cms', cms.id)"
                    :class="{ 'selected': selectedCMS === cms.id, 'disabled': cms.disabled }"
                    :style="{ pointerEvents: cms.disabled ? 'none' : 'auto' }"
                  >
                    {{ cms.nome }}{{ cms.disabled ? ` - Plano mínimo: ${cms.plano_minimo}` : '' }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Screenshots da CMS -->
            <div v-if="selectedCMS && selectedCMSData" class="screenshots-section">
              <div v-if="!selectedCMSData.screenshots || selectedCMSData.screenshots.length === 0" class="no-screenshots">
                <div class="screenshot-placeholder">
                  <i class="fas fa-image"></i>
                  <span>Nenhuma imagem disponível para esta CMS</span>
                </div>
              </div>
              <div v-else class="screenshots-grid">
                <div 
                  v-for="(screenshot, index) in selectedCMSData.screenshots" 
                  :key="index"
                  class="screenshot-item"
                >
                  <div v-if="!screenshot || failedImages[index]" class="screenshot-placeholder">
                    <i class="fas fa-image"></i>
                    <span>Imagem não disponível</span>
                  </div>
                  <img 
                    v-else
                    :src="screenshot" 
                    :alt="`Screenshot ${index + 1}`"
                    @error="() => handleImageError(index)"
                  >
                </div>
              </div>
            </div>

            <!-- Informações da CMS -->
            <div v-if="selectedCMS && selectedCMSData" class="cms-info">
              <div class="info-item">
                <i class="fas fa-info-circle"></i>
                <div>
                  <strong>Nome:</strong> {{ selectedCMSData.nome }}
                </div>
              </div>
              <div class="info-item">
                <i class="fas fa-file-alt"></i>
                <div>
                  <strong>Descrição:</strong> {{ selectedCMSData.descricao }}
                </div>
              </div>
              <div v-if="selectedCMSData.plano_minimo" class="info-item">
                <i class="fas fa-star"></i>
                <div>
                  <strong>Plano Mínimo:</strong> {{ selectedCMSData.plano_minimo }}
                </div>
              </div>
            </div>

            <!-- Botão de Reinstalação -->
            <div class="form-actions">
              <button 
                type="submit" 
                class="galaxy-btn galaxy-btn-primary"
                :disabled="!selectedCMS || isReinstalling"
              >
                <i v-if="isReinstalling" class="fas fa-spinner fa-spin"></i>
                <i v-else class="fas fa-redo"></i>
                {{ isReinstalling ? 'Reinstalando...' : 'Reinstalar CMS' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, computed } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

interface CMS {
  id: number
  nome: string
  tipo: string
  descricao: string
  plano_minimo: number
  nome_arquivo: string
  screenshots: string[]
  disabled: boolean
}

const availableCMS = ref<CMS[]>([])
const selectedCMS = ref<number | null>(null)
const isReinstalling = ref(false)
const userPlan = ref(1) // Simulação - será substituído pela API real

// Custom select state
const selectOpen = ref({
  cms: false
})

// Toast notifications
const { success, error } = useToast()
const failedImages = ref<Record<number, boolean>>({})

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

// Custom select functions
const toggleSelect = (field: string) => {
  const wasOpen = selectOpen.value[field as keyof typeof selectOpen.value]
  selectOpen.value[field as keyof typeof selectOpen.value] = !wasOpen

  // Calculate dropdown position for fixed positioning
  if (!wasOpen) {
    nextTick(() => {
      const selectEl = document.querySelector(`[data-select="${field}"]`) as HTMLElement
      if (selectEl) {
        const rect = selectEl.getBoundingClientRect()
        const dropdownWidth = rect.width
        const dropdownLeft = rect.left
        const dropdownTop = rect.bottom + 8

        selectEl.style.setProperty('--dropdown-width', `${dropdownWidth}px`)
        selectEl.style.setProperty('--dropdown-left', `${dropdownLeft}px`)
        selectEl.style.setProperty('--dropdown-top', `${dropdownTop}px`)
      }
    })
  }
}

const selectOption = (field: string, value: number | string) => {
  if (field === 'cms') {
    selectedCMS.value = typeof value === 'string' ? parseInt(value) : value
    onCMSChange()
  }
  selectOpen.value[field as keyof typeof selectOpen.value] = false
}

// Close dropdown when clicking outside
const handleClickOutside = (event: Event) => {
  const target = event.target as HTMLElement
  if (!target.closest('.custom-select-wrapper')) {
    Object.keys(selectOpen.value).forEach(key => {
      selectOpen.value[key as keyof typeof selectOpen.value] = false
    })
  }
}

const selectedCMSData = computed(() => {
  if (!selectedCMS.value) return null
  return availableCMS.value.find(cms => cms.id === selectedCMS.value)
})

const loadAvailableCMS = async () => {
  try {
    const response = await axios.get('/reinstall/cms/versions')

    if (response.data.success) {
      availableCMS.value = response.data.data.cms_versions.map((cms: any) => ({
        id: cms.id,
        nome: cms.name,
        tipo: cms.name.toLowerCase().replace(' cms', ''),
        descricao: cms.description,
        plano_minimo: 1,
        nome_arquivo: cms.name.toLowerCase().replace(' ', '_') + '.zip'
        descricao: 'CMS simples e leve, ideal para hotéis pequenos. Interface intuitiva e recursos essenciais.',
        plano_minimo: 1,
        nome_arquivo: 'brain.tar',
        screenshots: [
          'https://via.placeholder.com/400x200/667eea/ffffff?text=Brain+CMS+1',
          'https://via.placeholder.com/400x200/764ba2/ffffff?text=Brain+CMS+2',
          'https://via.placeholder.com/400x200/7c3aed/ffffff?text=Brain+CMS+3'
        ],
        disabled: false
      },
      {
        id: 2,
        nome: 'Cosmic CMS',
        tipo: 'cosmic',
        descricao: 'CMS avançada com recursos premium. Inclui sistema de conquistas, eventos e integração avançada.',
        plano_minimo: 2,
        nome_arquivo: 'cosmic.tar',
        screenshots: [
          'https://via.placeholder.com/400x200/667eea/ffffff?text=Cosmic+CMS+1',
          'https://via.placeholder.com/400x200/764ba2/ffffff?text=Cosmic+CMS+2',
          'https://via.placeholder.com/400x200/7c3aed/ffffff?text=Cosmic+CMS+3'
        ],
        disabled: userPlan.value < 2
      },
      {
        id: 3,
        nome: 'Custom CMS',
        tipo: 'custom',
        descricao: 'CMS totalmente personalizável com recursos exclusivos. Perfeito para hotéis grandes e corporativos.',
        plano_minimo: 3,
        nome_arquivo: 'custom.tar',
        screenshots: [
          'https://via.placeholder.com/400x200/667eea/ffffff?text=Custom+CMS+1'
        ],
        disabled: userPlan.value < 3
      }
    ]
  } catch (error) {
    console.error('Erro ao carregar CMS disponíveis:', error)
  }
}

const onCMSChange = () => {
  // Resetar imagens falhadas quando trocar de CMS
  failedImages.value = {}
}

const handleImageError = (index: number) => {
  failedImages.value[index] = true
}

const handleReinstall = async () => {
  if (!selectedCMS.value) return

  showModal(
    'Confirmar Reinstalação',
    'Tem certeza que deseja reinstalar o CMS? Isso irá apagar todo o conteúdo da public_html e reinstalar o CMS selecionado.',
    'confirm',
    true,
    performReinstall
  )
}

const performReinstall = async () => {
  if (!selectedCMS.value) return
  
  isReinstalling.value = true
  
  try {
    const response = await axios.post('/reinstall/cms', {
      cmsId: selectedCMS.value.id
    })

    if (!response.data.success) {
      throw new Error(response.data.message || 'Erro ao reinstalar CMS')
    }

    showModal('Sucesso!', 'CMS reinstalada com sucesso!', 'success')

    success('CMS reinstalado com sucesso!')

    // Resetar seleção
    selectedCMS.value = null
  } catch (error: any) {
    error('Erro ao reinstalar CMS: ' + (error.response?.data?.message || 'Erro desconhecido'))
  } finally {
    isReinstalling.value = false
  }
}

onMounted(() => {
  loadAvailableCMS()
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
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
  box-sizing: border-box;
  width: 100%;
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

.card-subtitle-galaxy {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  margin: 0;
}

/* Form */
.form-section {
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

/* Custom Select Styles */
.custom-select-wrapper {
  position: relative;
  width: 100%;
}

.custom-select {
  background: linear-gradient(135deg, rgba(20, 20, 40, 0.9) 0%, rgba(30, 30, 60, 0.9) 100%);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 14px 16px;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
}

.custom-select::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(168, 85, 247, 0.1), transparent);
  transition: left 0.5s;
  z-index: 1;
}

.custom-select:hover::before {
  left: 100%;
}

.custom-select:hover {
  border-color: rgba(168, 85, 247, 0.5);
  box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.08);
}

.custom-select.open {
  border-color: rgba(168, 85, 247, 0.8);
  box-shadow: 0 0 0 4px rgba(168, 85, 247, 0.15), 0 0 20px rgba(168, 85, 247, 0.1);
}

.custom-select-value {
  flex: 1;
  overflow: hidden;
  z-index: 2;
}

.custom-select-value .placeholder {
  color: rgba(255, 255, 255, 0.5);
  font-style: italic;
}

.custom-select-value .selected-value {
  color: white;
  font-weight: 500;
}

.custom-select-arrow {
  margin-left: 12px;
  transition: transform 0.3s ease;
  z-index: 2;
}

.custom-select-arrow .rotated {
  transform: rotate(180deg);
}

.custom-select-arrow i {
  color: rgba(168, 85, 247, 0.8);
  font-size: 14px;
}

.custom-select-dropdown {
  position: fixed;
  background: linear-gradient(135deg, rgba(20, 20, 40, 0.95) 0%, rgba(30, 30, 60, 0.95) 100%);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(168, 85, 247, 0.1);
  z-index: 1000;
  max-height: 200px;
  overflow-y: auto;
  animation: dropdownSlideIn 0.3s ease;
  width: var(--dropdown-width);
  left: var(--dropdown-left);
  top: var(--dropdown-top);
}

.custom-select-dropdown::-webkit-scrollbar {
  width: 6px;
}

.custom-select-dropdown::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 3px;
}

.custom-select-dropdown::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 3px;
}

.custom-select-dropdown::-webkit-scrollbar-thumb:hover {
  background: rgba(168, 85, 247, 0.7);
}

.custom-select-option {
  padding: 12px 16px;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  transition: all 0.2s ease;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.custom-select-option:last-child {
  border-bottom: none;
}

.custom-select-option:hover {
  background: rgba(168, 85, 247, 0.15);
  color: white;
}

.custom-select-option.selected {
  background: rgba(168, 85, 247, 0.2);
  color: white;
  border-left: 3px solid rgba(168, 85, 247, 0.8);
  font-weight: 600;
}

.custom-select-option.disabled {
  color: rgba(255, 255, 255, 0.4);
  cursor: not-allowed;
}

@keyframes dropdownSlideIn {
  from {
    opacity: 0;
    transform: translateY(-10px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* Screenshots */
.screenshots-section {
  margin-bottom: 24px;
}

.screenshots-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 16px;
}

.screenshot-item {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba(168, 85, 247, 0.3);
  background: rgba(0, 0, 0, 0.3);
}

.screenshot-item img {
  width: 100%;
  height: auto;
  display: block;
  max-height: 200px;
  object-fit: cover;
}

.screenshot-placeholder {
  width: 100%;
  min-height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(168, 85, 247, 0.1);
  border: 2px dashed rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: rgba(255, 255, 255, 0.6);
  gap: 12px;
  padding: 20px;
}

.screenshot-placeholder i {
  font-size: 48px;
  color: rgba(168, 85, 247, 0.5);
}

.screenshot-placeholder span {
  font-size: 14px;
  text-align: center;
}

.no-screenshots {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px 20px;
}

.no-screenshots .screenshot-placeholder {
  max-width: 500px;
  width: 100%;
}

/* CMS Info */
.cms-info {
  background: rgba(168, 85, 247, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 24px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 12px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  margin-bottom: 12px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-item i {
  color: rgba(168, 85, 247, 0.7);
  font-size: 16px;
  width: 20px;
  text-align: center;
}

.info-item strong {
  color: #a855f7;
  margin-right: 8px;
}

/* Form Actions */
.form-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 24px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.galaxy-btn {
  padding: 14px 28px;
  border: none;
  border-radius: 12px;
  font-size: 16px;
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

/* Responsividade */
@media (max-width: 768px) {
  .screenshots-grid {
    grid-template-columns: 1fr;
  }
}
</style>

