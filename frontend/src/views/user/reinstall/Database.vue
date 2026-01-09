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
        <i class="fas fa-database mr-2"></i>
        Reinstalar Banco de Dados
      </h1>
      <p class="dashboard-subtitle">Reinstale o banco de dados do seu servidor</p>
    </div>

    <!-- Card de Reinstalação -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-database"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Reinstalar Banco de Dados</h3>
            <p class="action-description">Esta ação irá recriar completamente o banco de dados</p>
          </div>
        </div>
        <div class="action-content">

        <!-- Aviso -->
          <div class="warning-box">
            <div class="warning-icon">
              <i class="fas fa-exclamation-triangle"></i>
            </div>
            <div class="warning-content">
              <h4 class="warning-title">Atenção: Esta ação é irreversível!</h4>
              <p class="warning-text">
                Ao reinstalar o banco de dados, <strong>todas as tabelas e dados serão apagados permanentemente</strong>.
                O sistema irá:
              </p>
              <ul class="warning-list">
                <li>Apagar todas as tabelas do banco de dados atual</li>
                <li>Criar um novo banco de dados limpo</li>
                <li>Importar o arquivo de banco de dados base</li>
              </ul>
              <p class="warning-text">
                <strong>Certifique-se de que o emulador está desligado antes de continuar.</strong>
              </p>
            </div>
          </div>

          <!-- Formulário -->
          <form @submit.prevent="handleReinstall">
            <div class="form-actions">
              <button 
                type="submit" 
                class="galaxy-btn galaxy-btn-danger"
                :disabled="isReinstalling || isEmulatorRunning"
              >
                <i v-if="isReinstalling" class="fas fa-spinner fa-spin"></i>
                <i v-else class="fas fa-database"></i>
                {{ isReinstalling ? 'Reinstalando...' : 'Reinstalar Banco de Dados' }}
              </button>
            </div>
          </form>

          <!-- Status do Emulador -->
          <div v-if="isEmulatorRunning" class="error-box">
            <i class="fas fa-times-circle"></i>
            <p>O emulador está rodando. Desligue o emulador antes de reinstalar o banco de dados.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'
import axios from 'axios'

const isReinstalling = ref(false)
const isEmulatorRunning = ref(false)

// Toast notifications
const { success, error } = useToast()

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

const checkEmulatorStatus = async () => {
  try {
    // Simulação - será substituído pela API real
    // const response = await axios.get('/api/emulator/status')
    
    // Dados simulados
    isEmulatorRunning.value = false
  } catch (error) {
    console.error('Erro ao verificar status do emulador:', error)
  }
}

const handleReinstall = async () => {
  if (isEmulatorRunning.value) {
    error('O emulador está rodando. Desligue o emulador antes de reinstalar o banco de dados.')
    return
  }

  const confirmMessage = 'Tem certeza que deseja reinstalar o banco de dados?\n\n' +
    'Esta ação irá:\n' +
    '- Apagar todas as tabelas e dados do banco de dados atual\n' +
    '- Criar um novo banco de dados limpo\n' +
    '- Importar o arquivo de banco de dados base\n\n' +
    'Esta ação é IRREVERSÍVEL!'

  showModal(
    'Confirmar Reinstalação',
    confirmMessage,
    'confirm',
    true,
    performReinstall
  )
}

const performReinstall = async () => {
  isReinstalling.value = true
  
  try {
    const response = await axios.post('/reinstall/database')

    if (!response.data.success) {
      throw new Error(response.data.message || 'Erro ao reinstalar banco de dados')
    }

    showModal('Sucesso!', 'Banco de dados reinstalado com sucesso!', 'success')
    
    success('Banco de dados reinstalado com sucesso!')
  } catch (error: any) {
    error('Erro ao reinstalar banco de dados: ' + (error.response?.data?.message || 'Erro desconhecido'))
  } finally {
    isReinstalling.value = false
  }
}

onMounted(() => {
  checkEmulatorStatus()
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

/* Warning Box */
.warning-box {
  background: rgba(245, 158, 11, 0.1);
  border: 2px solid rgba(245, 158, 11, 0.5);
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.warning-icon {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  background: rgba(245, 158, 11, 0.2);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #f59e0b;
  font-size: 24px;
}

.warning-content {
  flex: 1;
}

.warning-title {
  color: #f59e0b;
  font-size: 18px;
  font-weight: 700;
  margin: 0 0 12px 0;
}

.warning-text {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  line-height: 1.6;
  margin: 0 0 12px 0;
}

.warning-text strong {
  color: #f59e0b;
  font-weight: 700;
}

.warning-list {
  margin: 12px 0;
  padding-left: 20px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  line-height: 1.8;
}

.warning-list li {
  margin-bottom: 8px;
}

/* Error Box */
.error-box {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.5);
  border-radius: 12px;
  padding: 16px;
  margin-top: 24px;
  display: flex;
  align-items: center;
  gap: 12px;
  color: #fca5a5;
}

.error-box i {
  font-size: 20px;
  color: #ef4444;
  flex-shrink: 0;
}

.error-box p {
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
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

.galaxy-btn-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);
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

