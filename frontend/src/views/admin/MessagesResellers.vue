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
              <h3 class="modal-title">{{ editingMessageId ? 'Editar Mensagem' : 'Enviar Nova Mensagem' }}</h3>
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
                      placeholder="Ex: Novos Planos Disponíveis"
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
                class="btn-secondary"
                :disabled="sending"
              >
                Cancelar
              </button>
              <button
                @click="sendMessage"
                class="btn-primary"
                :disabled="sending || !message.title.trim() || !message.content.trim()"
              >
                <i v-if="sending" class="fas fa-spinner fa-spin"></i>
                <i v-else class="fas fa-paper-plane"></i>
                {{ sending ? (editingMessageId ? 'Salvando...' : 'Enviando...') : (editingMessageId ? 'Salvar Alterações' : 'Enviar Mensagem') }}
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
        Mensagens para Revendedores
      </h1>
      <p class="dashboard-subtitle">Envie mensagens que aparecerão no dashboard dos revendedores</p>
    </div>


    <!-- Card de Envio de Mensagens -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-envelope"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Mensagens para Revendedores</h3>
            <p class="action-description">Envie mensagens que aparecerão no dashboard dos revendedores</p>
          </div>
          <button @click="showMessageModal = true" class="btn-galaxy-primary">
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
                  <tr v-for="msg in messages" :key="msg.id">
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
                        <button @click="openEditModal(msg)" class="btn btn-sm btn-primary" title="Editar mensagem">
                          <i class="fas fa-edit"></i>
                          Editar
                        </button>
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
                  <tr v-if="messages.length === 0">
                    <td colspan="5" class="text-center">
                      <div class="empty-state">
                        <i class="fas fa-inbox"></i>
                        <p>Nenhuma mensagem enviada ainda</p>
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
import { ref, reactive, onMounted, Transition, Teleport } from 'vue'
import axios from 'axios'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

interface Message {
  id: number
  title: string
  content: string
  type: string
  active: boolean
  created_at: string
}

const messages = ref<Message[]>([])
// Toast notifications
const { success, error } = useToast()
const showMessageModal = ref(false)

// Verificar se usuário é admin
const getCurrentUser = () => {
  const userStr = localStorage.getItem('user') || sessionStorage.getItem('user')
  if (!userStr) return null
  try {
    return JSON.parse(userStr)
  } catch {
    return null
  }
}

const isAdmin = () => {
  const user = getCurrentUser()
  return user && user.role === 'admin'
}
const sending = ref(false)
const validationErrors = ref<string[]>([])
const editingMessageId = ref<number | null>(null)

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(10)
const totalItems = ref(0)

// Modal de confirmação
const confirmModal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'confirm' as 'confirm' | 'warning' | 'info',
  showCancel: true
})

const message = reactive({
  title: '',
  content: '',
  type: 'info'
})

const getTypeBadgeClass = (type: string) => {
  const classes: Record<string, string> = {
    info: 'badge-info',
    warning: 'badge-warning',
    success: 'badge-success',
    danger: 'badge-danger'
  }
  return classes[type] || 'badge-info'
}

const getStatusBadgeClass = (active: boolean) => {
  return active ? 'badge-success' : 'badge-danger'
}

const getTypeLabel = (type: string) => {
  const labels: Record<string, string> = {
    info: 'Informação',
    warning: 'Aviso',
    success: 'Sucesso',
    danger: 'Importante'
  }
  return labels[type] || 'Informação'
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('pt-BR') + ' ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

const loadMessages = async () => {
  // Verificar se usuário é admin
  if (!isAdmin()) {
    error('Acesso negado. Apenas administradores podem gerenciar mensagens.')
    messages.value = []
    return
  }

  try {
    const params = new URLSearchParams({
      page: currentPage.value.toString(),
      limit: itemsPerPage.value.toString(),
      target: 'resellers'
    })

    const response = await axios.get(`/messages?${params.toString()}`)

    if (response.data.success) {
      messages.value = response.data.data.messages.map((msg: any) => ({
        id: msg.id,
        title: msg.title,
        content: msg.content,
        type: msg.type || 'info',
        active: msg.active,
        created_at: msg.created_at
      }))
      totalItems.value = response.data.data.pagination?.total || messages.value.length
    } else {
      // Fallback para dados mock
      messages.value = [
        {
          id: 1,
          title: 'Novos Planos Disponíveis',
          content: 'Novos planos de servidores foram adicionados ao sistema',
          type: 'info',
          active: true,
          created_at: new Date().toISOString()
        }
      ]
      totalItems.value = messages.value.length
    }
  } catch (error) {
    console.error('Erro ao carregar mensagens:', error)
    errorMessage.value = 'Erro ao carregar mensagens.'
    // Fallback para dados mock
    messages.value = []
    totalItems.value = 0
  }
}

const closeMessageModal = () => {
  showMessageModal.value = false
  message.title = ''
  message.content = ''
  message.type = 'info'
  validationErrors.value = []
  sending.value = false
  editingMessageId.value = null
}

const validateMessage = () => {
  validationErrors.value = []

  if (!message.title.trim()) {
    validationErrors.value.push('Título da mensagem é obrigatório')
  }

  if (!message.content.trim()) {
    validationErrors.value.push('Conteúdo da mensagem é obrigatório')
  }

  if (message.title.trim().length < 5) {
    validationErrors.value.push('Título deve ter pelo menos 5 caracteres')
  }

  if (message.content.trim().length < 10) {
    validationErrors.value.push('Conteúdo deve ter pelo menos 10 caracteres')
  }

  return validationErrors.value.length === 0
}

const sendMessage = async () => {
  if (sending.value) return

  // Validação
  if (!validateMessage()) {
    return
  }

  // Limpa erros apenas se validação passou
  validationErrors.value = []
  sending.value = true

  try {
    let response

    if (editingMessageId.value) {
      // Editar mensagem existente
      console.log('✏️ MESSAGES RESELLERS: Editando mensagem', editingMessageId.value)
      response = await axios.put(`/messages/${editingMessageId.value}`, {
        title: message.title.trim(),
        content: message.content.trim(),
        target: 'resellers',
        active: true
      })
    } else {
      // Criar nova mensagem
      console.log('📝 MESSAGES RESELLERS: Criando nova mensagem')
      response = await axios.post('/messages', {
        title: message.title.trim(),
        content: message.content.trim(),
        target: 'resellers',
        active: true
      })
    }

    if (response.data.success) {
      // Recarregar mensagens após operação
      await loadMessages()
      closeMessageModal()
      success(editingMessageId.value ? 'Mensagem editada com sucesso!' : 'Mensagem enviada com sucesso!')
      console.log('✅ MESSAGES RESELLERS: Operação realizada com sucesso')
    } else {
      throw new Error(response.data.message || 'Erro na operação')
    }
  } catch (error: any) {
    console.error('Erro ao enviar mensagem:', error)
    errorMessage.value = error.response?.data?.message || 'Erro ao enviar mensagem. Tente novamente.'
    setTimeout(() => errorMessage.value = '', 5000)
  } finally {
    sending.value = false
  }
}


const getModalIconClass = () => {
  return 'icon-primary'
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

const openEditModal = (msg: Message) => {
  // Preencher o formulário com os dados da mensagem
  message.title = msg.title
  message.content = msg.content
  message.type = msg.type
  editingMessageId.value = msg.id
  showMessageModal.value = true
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

const closeConfirmModal = () => {
  confirmModal.value.isOpen = false
  // Limpar referências
  delete (confirmModal.value as any).messageToToggle
  delete (confirmModal.value as any).messageToDelete
}

const handleConfirmAction = async () => {
  const modal = confirmModal.value as any

  try {
    if (modal.messageToToggle) {
      // Toggle status da mensagem - fazer requisição real
      const msg = modal.messageToToggle
      console.log('🔄 MESSAGES RESELLERS: Fazendo toggle da mensagem', msg.id)

      const response = await axios.patch(`/messages/${msg.id}/toggle`)
      if (response.data.success) {
        msg.active = !msg.active
        success(`Mensagem ${msg.active ? 'ativada' : 'ocultada'} com sucesso!`)
        console.log('✅ MESSAGES RESELLERS: Toggle realizado com sucesso')
      } else {
        throw new Error(response.data.message || 'Erro ao alterar status')
      }
    }

    if (modal.messageToDelete) {
      // Deletar mensagem - fazer requisição real
      const msg = modal.messageToDelete
      console.log('🗑️ MESSAGES RESELLERS: Fazendo delete da mensagem', msg.id)

      const response = await axios.delete(`/messages/${msg.id}`)
      if (response.data.success) {
        const index = messages.value.findIndex(m => m.id === msg.id)
        if (index > -1) {
          messages.value.splice(index, 1)
        }
        success('Mensagem excluída com sucesso!')
        console.log('✅ MESSAGES RESELLERS: Delete realizado com sucesso')
      } else {
        throw new Error(response.data.message || 'Erro ao excluir mensagem')
      }
    }
  } catch (error: any) {
    console.error('❌ MESSAGES RESELLERS: Erro na operação:', error)
    error('Erro: ' + (error.response?.data?.message || error.message || 'Erro desconhecido'))
  }

  closeConfirmModal()
}

const deleteMessageById = async (messageId: number) => {
  try {
    const response = await axios.delete(`/messages/${messageId}`)

    if (response.data.success) {
      messages.value = messages.value.filter(m => m.id !== messageId)
      successMessage.value = 'Mensagem excluída com sucesso!'
      setTimeout(() => successMessage.value = '', 3000)
    } else {
      throw new Error(response.data.message || 'Erro ao excluir mensagem')
    }
  } catch (error) {
    errorMessage.value = 'Erro ao excluir mensagem.'
  }
}

onMounted(() => {
  loadMessages()
})
</script>

<style scoped>
/* Estilos específicos da página */
.badge-info {
  background: rgba(59, 130, 246, 0.2);
  color: #93c5fd;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.badge-warning {
  background: rgba(245, 158, 11, 0.2);
  color: #fcd34d;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.badge-success {
  background: rgba(34, 197, 94, 0.2);
  color: #86efac;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.badge-danger {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
  color: rgba(255, 255, 255, 0.6);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  display: block;
}

.empty-state p {
  margin: 0;
  font-size: 16px;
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

.form-input.error,
.form-textarea.error {
  border-color: rgba(239, 68, 68, 0.5) !important;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1) !important;
}

/* Badges no padrão da ResellersList */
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

.badge-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

.badge-info {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.badge-warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
}

/* Estilos do Modal - Padrão Galaxy (igual ao Badges) */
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

.modal-title {
  color: white;
  font-size: 20px;
  font-weight: 600;
  margin: 0;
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

.modal-body {
  padding: 24px;
}

.modal-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding: 24px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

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

/* Botões padrão */
.btn-secondary,
.btn-primary {
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  justify-content: center;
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
  z-index: 1050;
}

.modal-container {
  width: 100%;
  max-width: 600px;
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

.modal-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 20px;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.3s;
}

.modal-close:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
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
}

/* Animações do modal - igual ao Badges.vue */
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