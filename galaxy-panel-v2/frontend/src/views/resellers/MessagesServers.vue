<template>
  <div class="dashboard-galaxy">
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-envelope mr-2"></i>
        Mensagens para Servidores
      </h1>
      <p class="dashboard-subtitle">Envie mensagens que aparecerão no dashboard dos seus servidores</p>
    </div>

    <!-- Alertas -->
    <div v-if="successMessage" class="alert alert-success" role="alert">
      <button aria-label="Close" class="close" type="button" @click="successMessage = ''">
        <span aria-hidden="true">&times;</span>
      </button>
      <strong>Sucesso!</strong> {{ successMessage }}
    </div>

    <div v-if="errorMessage" class="alert alert-danger" role="alert">
      <button aria-label="Close" class="close" type="button" @click="errorMessage = ''">
        <span aria-hidden="true">&times;</span>
      </button>
      <strong>Erro!</strong> {{ errorMessage }}
    </div>

    <!-- Formulário de Envio -->
    <div class="galaxy-card mb-4">
      <form @submit.prevent="sendMessage">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-heading"></i> Título da Mensagem
            </label>
            <input
              type="text"
              class="form-input"
              v-model="message.title"
              placeholder="Ex: Atualização do Sistema"
              required
            >
          </div>
          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-tag"></i> Tipo
            </label>
            <select class="form-input" v-model="message.type" required>
              <option value="info">Informação</option>
              <option value="warning">Aviso</option>
              <option value="success">Sucesso</option>
              <option value="danger">Importante</option>
            </select>
          </div>
          <div class="form-group full-width">
            <label class="form-label">
              <i class="fas fa-align-left"></i> Conteúdo
            </label>
            <textarea
              class="form-input"
              rows="6"
              v-model="message.content"
              placeholder="Digite o conteúdo da mensagem..."
              required
            ></textarea>
          </div>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" :disabled="sending" type="submit">
            <i v-if="!sending" class="fas fa-paper-plane mr-2"></i>
            <span v-if="sending" class="spinner mr-2"></span>
            {{ sending ? 'Enviando...' : 'Enviar Mensagem' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Lista de Mensagens Enviadas -->
    <div class="galaxy-card table-card">
      <div class="card-header">
        <h3 class="card-title">
          <i class="fas fa-history mr-2"></i>
          Mensagens Enviadas
        </h3>
      </div>
      <div class="table-responsive">
        <table class="galaxy-table">
          <thead>
            <tr>
              <th>Título</th>
              <th>Tipo</th>
              <th>Data/Hora</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="messages.length === 0">
              <td colspan="5" class="text-center empty-state">
                <i class="fas fa-inbox"></i>
                <p>Nenhuma mensagem enviada</p>
              </td>
            </tr>
            <tr v-for="msg in messages" :key="msg.id">
              <td class="text-white">{{ msg.title }}</td>
              <td>
                <span :class="getTypeBadgeClass(msg.type)">
                  {{ getTypeText(msg.type) }}
                </span>
              </td>
              <td class="text-white">{{ msg.data }}</td>
              <td>
                <span class="badge badge-success">Enviada</span>
              </td>
              <td>
                <button @click="deleteMessage(msg.id)" class="btn btn-danger btn-sm">
                  <i class="fas fa-trash"></i> Excluir
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'

interface Message {
  id: number
  title: string
  content: string
  type: string
  data: string
}

const messages = ref<Message[]>([])
const sending = ref(false)
const successMessage = ref('')
const errorMessage = ref('')

const message = reactive({
  title: '',
  content: '',
  type: 'info'
})

const getTypeBadgeClass = (type: string) => {
  const classes: Record<string, string> = {
    info: 'badge badge-info',
    warning: 'badge badge-warning',
    success: 'badge badge-success',
    danger: 'badge badge-danger'
  }
  return classes[type] || 'badge badge-info'
}

const getTypeText = (type: string) => {
  const texts: Record<string, string> = {
    info: 'Informação',
    warning: 'Aviso',
    success: 'Sucesso',
    danger: 'Importante'
  }
  return texts[type] || 'Informação'
}

const sendMessage = async () => {
  if (sending.value) return

  sending.value = true
  successMessage.value = ''
  errorMessage.value = ''

  try {
    await new Promise(resolve => setTimeout(resolve, 1500))

    const newMessage: Message = {
      id: Date.now(),
      title: message.title,
      content: message.content,
      type: message.type,
      data: new Date().toLocaleString('pt-BR')
    }

    messages.value.unshift(newMessage)
    successMessage.value = 'Mensagem enviada com sucesso para seus servidores!'

    // Reset form
    message.title = ''
    message.content = ''
    message.type = 'info'
  } catch (error) {
    errorMessage.value = 'Erro ao enviar mensagem.'
  } finally {
    sending.value = false
  }
}

const deleteMessage = async (messageId: number) => {
  if (!confirm('Tem certeza que deseja excluir esta mensagem?')) {
    return
  }

  try {
    messages.value = messages.value.filter(m => m.id !== messageId)
    successMessage.value = 'Mensagem excluída com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao excluir mensagem.'
  }
}

const loadMessages = async () => {
  try {
    messages.value = [
      {
        id: 1,
        title: 'Atualização do Sistema',
        content: 'Nova versão do painel disponível com melhorias de performance.',
        type: 'info',
        data: '23/11/2025 10:30'
      },
      {
        id: 2,
        title: 'Manutenção Programada',
        content: 'Sistema passará por manutenção no dia 25/11 das 02:00 às 04:00.',
        type: 'warning',
        data: '22/11/2025 14:20'
      }
    ]
  } catch (error) {
    console.error('Erro ao carregar mensagens:', error)
  }
}

onMounted(() => {
  loadMessages()
})
</script>

<style scoped>
.page-galaxy {
  width: 100%;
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

.galaxy-card {
  background: rgba(30, 30, 50, 0.6);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  margin-bottom: 24px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group.full-width {
  grid-column: 1 / -1;
}

.form-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.form-input {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 12px 14px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
  font-family: inherit;
}

.form-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.btn-primary {
  background: linear-gradient(135deg, #a855f7 0%, #9333ea 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(168, 85, 247, 0.3);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(168, 85, 247, 0.4);
}

.btn-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

.btn-danger:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(239, 68, 68, 0.4);
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.alert {
  padding: 16px 20px;
  border-radius: 12px;
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.alert-success {
  background: rgba(34, 197, 94, 0.2);
  border: 1px solid rgba(34, 197, 94, 0.4);
  color: #86efac;
}

.alert-danger {
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.4);
  color: #fca5a5;
}

.close {
  background: none;
  border: none;
  color: inherit;
  font-size: 20px;
  cursor: pointer;
  opacity: 0.7;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close:hover {
  opacity: 1;
}

.table-card {
  padding: 0;
  overflow: hidden;
}

.card-header {
  padding: 20px 24px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.card-title {
  color: white;
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  display: flex;
  align-items: center;
}

.table-responsive {
  overflow-x: auto;
}

.galaxy-table {
  width: 100%;
  border-collapse: collapse;
  color: white;
}

.galaxy-table thead {
  background: rgba(168, 85, 247, 0.2);
}

.galaxy-table thead th {
  padding: 16px;
  text-align: left;
  font-weight: 600;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 2px solid rgba(168, 85, 247, 0.3);
}

.galaxy-table tbody td {
  padding: 16px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.galaxy-table tbody tr:hover {
  background: rgba(168, 85, 247, 0.1);
}

.text-white {
  color: white;
}

.text-center {
  text-align: center;
}

.empty-state {
  padding: 60px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state p {
  margin: 0;
  font-size: 16px;
}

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
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(6, 182, 212, 0.3);
}

.badge-warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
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

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
}

@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
