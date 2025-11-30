<template>
  <!-- Galaxy Modal para confirmações -->
  <GalaxyModal
    :is-open="confirmModal.isOpen"
    :title="confirmModal.title"
    :message="confirmModal.message"
    :type="confirmModal.type"
    :show-cancel="confirmModal.showCancel"
    @close="closeConfirmModal"
    @confirm="handleConfirmAction"
    @cancel="closeConfirmModal"
  />

  <!-- Modal de Envio de Mensagem - Padrão Galaxy -->
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="showMessageModal" class="modal-overlay" @click.self="closeMessageModal">
        <div class="modal-container">
          <div class="modal-card" @click.stop>
            <div class="modal-header">
              <div class="modal-icon" :class="getModalIconClass()">
                <i class="fas fa-envelope"></i>
              </div>
              <h3 class="modal-title">Enviar Nova Mensagem</h3>
              <button class="modal-close" @click="closeMessageModal">
                <i class="fas fa-times"></i>
              </button>
            </div>
            <div class="modal-body">
              <!-- Erros de validação -->
              <div v-if="validationErrors.length > 0" class="validation-errors">
                <div v-for="error in validationErrors" :key="error" class="error-item">
                  <i class="fas fa-exclamation-triangle"></i>
                  {{ error }}
                </div>
              </div>

              <form @submit.prevent="sendMessage" class="message-form">
                <div class="form-row">
                  <div class="form-group">
                    <label for="messageTitle" class="form-label">Título da Mensagem *</label>
                    <input
                      id="messageTitle"
                      type="text"
                      class="form-input"
                      :class="{ 'error': validationErrors.some(e => e.includes('Título')) }"
                      v-model="message.title"
                      placeholder="Ex: Atualização do Sistema"
                      :disabled="sending"
                      maxlength="100"
                    >
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="messageType" class="form-label">Tipo *</label>
                    <select
                      id="messageType"
                      class="form-input"
                      v-model="message.type"
                      :disabled="sending"
                    >
                      <option value="info">Informação</option>
                      <option value="warning">Aviso</option>
                      <option value="success">Sucesso</option>
                      <option value="danger">Importante</option>
                    </select>
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="messageContent" class="form-label">Conteúdo da Mensagem *</label>
                    <textarea
                      id="messageContent"
                      class="form-textarea"
                      :class="{ 'error': validationErrors.some(e => e.includes('Conteúdo')) }"
                      v-model="message.content"
                      placeholder="Digite o conteúdo da mensagem..."
                      rows="4"
                      :disabled="sending"
                      maxlength="500"
                    ></textarea>
                  </div>
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button
                @click="closeMessageModal"
                class="galaxy-btn galaxy-btn-secondary"
                :disabled="sending"
              >
                Cancelar
              </button>
              <button
                @click="sendMessage"
                class="galaxy-btn galaxy-btn-primary"
                :disabled="sending || !message.title.trim() || !message.content.trim()"
              >
                <i v-if="sending" class="fas fa-spinner fa-spin"></i>
                <i v-else class="fas fa-paper-plane"></i>
                {{ sending ? 'Enviando...' : 'Enviar Mensagem' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-envelope mr-2"></i>
        Mensagens aos Clientes
      </h1>
      <p class="dashboard-subtitle">Envie mensagens importantes para seus clientes</p>
    </div>

    <!-- Card de Mensagens -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-envelope"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Mensagens aos Clientes</h3>
            <p class="action-description">Envie mensagens importantes para seus clientes</p>
          </div>
          <button @click="openMessageModal" class="btn-galaxy-primary">
            <i class="fas fa-plus"></i>
            Nova Mensagem
          </button>
        </div>
        <div class="action-content">

          <!-- Tabela de Mensagens -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Título</th>
                    <th>Tipo</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="messages.length === 0">
                    <td colspan="6" class="text-center empty-state">
                      <i class="fas fa-inbox"></i>
                      <p>{{ messages.length === 0 ? 'Nenhuma mensagem enviada ainda' : 'Nenhuma mensagem encontrada com os filtros aplicados' }}</p>
                    </td>
                  </tr>
                  <tr v-for="msg in messages" :key="msg.id" v-else>
                    <td>{{ formatDate(msg.created_at) }}</td>
                    <td>{{ msg.title }}</td>
                    <td>
                      <span :class="getTypeBadgeClass(msg.type)" class="badge">
                        {{ getTypeLabel(msg.type) }}
                      </span>
                    </td>
                    <td>
                      <span :class="msg.active ? 'badge-success' : 'badge-danger'" class="badge">
                        {{ msg.active ? 'Ativa' : 'Inativa' }}
                      </span>
                    </td>
                    <td>
                      <div class="action-buttons">
                        <button @click="confirmToggleMessage(msg)" class="btn btn-sm" :class="msg.active ? 'btn-warning' : 'btn-success'">
                          <i :class="msg.active ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                          {{ msg.active ? 'Ocultar' : 'Mostrar' }}
                        </button>
                        <button @click="confirmDeleteMessage(msg)" class="btn btn-sm btn-danger">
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
import { ref, computed, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

const { success, error } = useToast()

// Tipos
interface Message {
  id: number
  title: string
  content: string
  type: 'info' | 'warning' | 'success' | 'danger'
  recipients: string
  active: boolean
  created_at: number
}

// Dados reativos
const messages = ref<Message[]>([])
const showMessageModal = ref(false)
const sending = ref(false)


const message = ref({
  title: '',
  content: '',
  type: 'info'
})

const validationErrors = ref<string[]>([])

const confirmModal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'confirm' as 'confirm' | 'success' | 'error' | 'warning',
  showCancel: true
})

// Computed

// Para manter compatibilidade, filteredMessages será igual a messages
// filteredMessages é inicializado no onMounted

// Funções
const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getTypeBadgeClass = (type: string) => {
  const classes: Record<string, string> = {
    info: 'badge-info',
    warning: 'badge-warning',
    success: 'badge-success',
    danger: 'badge-danger'
  }
  return classes[type] || 'badge-info'
}

const getTypeLabel = (type: string) => {
  const labels: Record<string, string> = {
    info: 'Informação',
    warning: 'Aviso',
    success: 'Sucesso',
    danger: 'Importante'
  }
  return labels[type] || type
}


const getModalIconClass = () => {
  return 'icon-primary'
}

const openMessageModal = () => {
  message.value = {
    title: '',
    content: '',
    type: 'info'
  }
  validationErrors.value = []
  showMessageModal.value = true
}

const closeMessageModal = () => {
  showMessageModal.value = false
}

const validateMessage = () => {
  validationErrors.value = []

  if (!message.value.title.trim()) {
    validationErrors.value.push('Título da mensagem é obrigatório')
  }

  if (!message.value.content.trim()) {
    validationErrors.value.push('Conteúdo da mensagem é obrigatório')
  }

  return validationErrors.value.length === 0
}

const sendMessage = async () => {
  if (!validateMessage()) {
    return
  }

  sending.value = true

  try {
    // Simulação do envio
    await new Promise(resolve => setTimeout(resolve, 2000))

    const newMessage: Message = {
      id: Date.now(),
      title: message.value.title,
      content: message.value.content,
      type: message.value.type as 'info' | 'warning' | 'success' | 'danger',
      recipients: 'Todos os clientes',
      active: true,
      created_at: Date.now()
    }

    messages.value.unshift(newMessage)

    success('Mensagem enviada com sucesso!')
    closeMessageModal()
  } catch (err) {
    error('Erro ao enviar mensagem')
  } finally {
    sending.value = false
  }
}

const confirmToggleMessage = (msg: Message) => {
  const action = msg.active ? 'ocultar' : 'mostrar'
  confirmModal.value = {
    isOpen: true,
    title: `Confirmar Ação`,
    message: `Tem certeza que deseja ${action} a mensagem "${msg.title}"?`,
    type: 'confirm',
    showCancel: true
  }

  // Armazenar a mensagem para toggle
  ;(confirmModal.value as any).messageToToggle = msg
}

const confirmDeleteMessage = (msg: Message) => {
  confirmModal.value = {
    isOpen: true,
    title: 'Confirmar Exclusão',
    message: `Tem certeza que deseja excluir a mensagem "${msg.title}"? Esta ação não pode ser desfeita.`,
    type: 'confirm',
    showCancel: true
  }

  // Armazenar a mensagem para deletar
  ;(confirmModal.value as any).messageToDelete = msg
}

const closeConfirmModal = () => {
  confirmModal.value.isOpen = false
  // Limpar referências
  delete (confirmModal.value as any).messageToToggle
  delete (confirmModal.value as any).messageToDelete
}

const handleConfirmAction = async () => {
  const modal = confirmModal.value as any

  if (modal.messageToToggle) {
    // Toggle status da mensagem
    const msg = modal.messageToToggle
    msg.active = !msg.active
    success(`Mensagem ${msg.active ? 'ativada' : 'ocultada'} com sucesso!`)
  }

  if (modal.messageToDelete) {
    // Deletar mensagem
    const msg = modal.messageToDelete
    const index = messages.value.findIndex(m => m.id === msg.id)
    if (index > -1) {
      messages.value.splice(index, 1)
      success('Mensagem excluída com sucesso!')
    }
  }

  closeConfirmModal()
}

// Dados simulados
onMounted(() => {
  messages.value = [
    {
      id: 1,
      title: 'Manutenção programada',
      content: 'Informamos que haverá manutenção no sistema amanhã...',
      type: 'warning',
      recipients: 'Todos os clientes',
      active: true,
      created_at: Date.now() - 86400000
    },
    {
      id: 2,
      title: 'Nova funcionalidade disponível',
      content: 'Uma nova funcionalidade foi adicionada ao painel...',
      type: 'info',
      recipients: 'Todos os clientes',
      active: true,
      created_at: Date.now() - 172800000
    },
    {
      id: 3,
      title: 'Atualização de segurança',
      content: 'Atualização crítica de segurança aplicada...',
      type: 'danger',
      recipients: 'Cliente específico',
      active: false,
      created_at: Date.now() - 259200000
    },
    {
      id: 4,
      title: 'Promoção especial',
      content: 'Temos uma promoção especial este mês...',
      type: 'success',
      recipients: 'Todos os clientes',
      active: true,
      created_at: Date.now() - 345600000
    }
  ]

})
</script>

<style scoped>


/* Modal */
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
  animation: modalSlideIn 0.3s ease;
}

.modal-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
  position: relative;
}

.modal-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  flex-shrink: 0;
}

.icon-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.2) 0%, rgba(139, 69, 202, 0.2) 100%);
  border: 1px solid rgba(168, 85, 247, 0.4);
  color: rgba(168, 85, 247, 1);
}

.modal-icon.warning {
  background: rgba(245, 158, 11, 0.2);
  color: #f59e0b;
}

.modal-icon.danger {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.modal-title {
  color: white;
  font-size: 20px;
  font-weight: 600;
  flex: 1;
}

.modal-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  font-size: 18px;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.modal-close:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

/* Galaxy Buttons */
.galaxy-btn {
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
  min-width: 120px;
  justify-content: center;
}

.galaxy-btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.galaxy-btn-secondary:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.3);
  transform: translateY(-1px);
}

.galaxy-btn-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 1) 0%, rgba(139, 69, 202, 1) 100%);
  color: white;
}

.galaxy-btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(168, 85, 247, 0.3);
}

.modal-body {
  padding: 24px;
}

.modal-footer {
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
    transform: translateY(-20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* Estilos do formulário dentro do modal */
.message-form {
  width: 100%;
}

.message-form .form-row {
  margin-bottom: 16px;
}

.message-form .form-row:last-child {
  margin-bottom: 0;
}

.message-form .form-group {
  margin-bottom: 8px;
}

.message-form .form-label {
  display: block;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 6px;
}

.message-form .form-input,
.message-form .form-textarea,
.message-form select {
  width: 100%;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
  appearance: none;
  background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.6)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6,9 12,15 18,9'%3e%3c/polyline%3e%3c/svg%3e");
  background-repeat: no-repeat;
  background-position: right 12px center;
  background-size: 16px;
  padding-right: 40px;
}

.message-form .form-input:focus,
.message-form .form-textarea:focus,
.message-form select:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.message-form select {
  cursor: pointer;
}

.message-form select option {
  background: rgba(30, 27, 75, 0.95);
  color: white;
  padding: 8px;
}

.message-form .form-input::placeholder,
.message-form .form-textarea::placeholder {
  color: rgba(255, 255, 255, 0.5);
}

.message-form .form-textarea {
  resize: vertical;
  min-height: 80px;
}

.form-help {
  display: block;
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  margin-top: 4px;
}

/* Opções */
.recipients-options,
.message-type-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.recipient-option,
.type-option {
  display: flex;
  align-items: center;
  gap: 12px;
  color: white;
  cursor: pointer;
  font-size: 14px;
}

.recipient-option input[type="radio"],
.type-option input[type="radio"] {
  display: none;
}

.checkmark {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  position: relative;
  transition: all 0.3s ease;
}

.recipient-option input[type="radio"]:checked ~ .checkmark,
.type-option input[type="radio"]:checked ~ .checkmark {
  border-color: #60a5fa;
  background: rgba(96, 165, 250, 0.2);
}

.recipient-option input[type="radio"]:checked ~ .checkmark::after,
.type-option input[type="radio"]:checked ~ .checkmark::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 8px;
  height: 8px;
  background: #60a5fa;
  border-radius: 50%;
}

/* Estilos de validação */
.validation-errors {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
}

.error-item {
  color: #fca5a5;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.error-item:last-child {
  margin-bottom: 0;
}

.error-item i {
  color: #ef4444;
  flex-shrink: 0;
}

/* Badges */
.badge {
  display: inline-block;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-info {
  background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
  color: white;
}

.badge-warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
}

.badge-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
}

.badge-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
}

/* Ações */
.action-buttons {
  display: flex;
  gap: 8px;
}

/* Dashboard Header */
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

.mb-4 {
  margin-bottom: 24px;
}

.mr-2 {
  margin-right: 8px;
}

/* Responsividade */
@media (max-width: 768px) {
  .filters-section {
    flex-direction: column;
    gap: 16px;
  }

  .modal-container {
    width: 95%;
  }

  .modal-header {
    flex-direction: column;
    text-align: center;
    gap: 12px;
  }

  .modal-footer {
    flex-direction: column;
  }

  .action-buttons {
    flex-direction: column;
    gap: 4px;
  }

  .action-buttons .btn {
    width: 100%;
    justify-content: center;
  }
}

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