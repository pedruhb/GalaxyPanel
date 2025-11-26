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
      <div class="galaxy-card">
        <div class="card-glow"></div>
        <div class="card-body">
          <div class="card-header-galaxy">
            <h3 class="card-title-galaxy">
              <i class="fas fa-download"></i>
              Selecionar CMS
            </h3>
            <p class="card-subtitle-galaxy">Escolha qual CMS deseja reinstalar</p>
          </div>

          <form @submit.prevent="handleReinstall">
            <!-- Seleção de CMS -->
            <div class="form-section">
              <label class="form-label">
                <i class="fas fa-list"></i>
                CMS Disponíveis
              </label>
              <select 
                v-model="selectedCMS" 
                @change="onCMSChange"
                class="cms-select"
                required
              >
                <option value="">Selecione uma CMS...</option>
                <option 
                  v-for="cms in availableCMS" 
                  :key="cms.id" 
                  :value="cms.id"
                  :disabled="cms.disabled"
                >
                  {{ cms.nome }}{{ cms.disabled ? ` - Plano mínimo: ${cms.plano_minimo}` : '' }}
                </option>
              </select>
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
                <i class="fas fa-tag"></i>
                <div>
                  <strong>Tipo:</strong> {{ selectedCMSData.tipo }}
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
import { ref, onMounted, computed } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'

interface CMS {
  id: number
  nome: string
  tipo: string
  plano_minimo: number
  nome_arquivo: string
  screenshots: string[]
  disabled: boolean
}

const availableCMS = ref<CMS[]>([])
const selectedCMS = ref<number | null>(null)
const isReinstalling = ref(false)
const userPlan = ref(1) // Simulação - será substituído pela API real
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

const selectedCMSData = computed(() => {
  if (!selectedCMS.value) return null
  return availableCMS.value.find(cms => cms.id === selectedCMS.value)
})

const loadAvailableCMS = async () => {
  try {
    // Simulação - será substituído pela API real
    // const response = await axios.get('/api/reinstall/cms')
    
    // Dados simulados
    availableCMS.value = [
      {
        id: 1,
        nome: 'Brain CMS',
        tipo: 'brain',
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
    () => {
      performReinstall()
    }
  )
}

const performReinstall = async () => {
  if (!selectedCMS.value) return
  
  isReinstalling.value = true
  
  try {
    // Simulação - será substituído pela API real
    // await axios.post('/api/reinstall/cms', { cms_id: selectedCMS.value })
    
    await new Promise(resolve => setTimeout(resolve, 3000))
    
    showModal('Sucesso!', 'CMS reinstalado com sucesso!', 'success')
    
    // Resetar seleção
    selectedCMS.value = null
  } catch (error: any) {
    showModal('Erro', 'Erro ao reinstalar CMS: ' + (error.response?.data?.message || 'Erro desconhecido'), 'error')
  } finally {
    isReinstalling.value = false
  }
}

onMounted(() => {
  loadAvailableCMS()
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

.cms-select {
  width: 100%;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: #ffffff;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
  cursor: pointer;
  box-sizing: border-box;
}

.cms-select:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.cms-select option {
  background: rgba(30, 27, 75, 0.95);
  color: #ffffff;
}

.cms-select option:disabled {
  color: rgba(255, 255, 255, 0.4);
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

/* Responsividade */
@media (max-width: 768px) {
  .screenshots-grid {
    grid-template-columns: 1fr;
  }
}
</style>

