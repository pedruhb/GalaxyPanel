<template>
  <div class="dashboard-galaxy">
    <!-- Loading State -->
    <div v-if="loading" class="loading-card">
      <div class="loading-spinner">
        <i class="fas fa-spinner fa-spin"></i>
      </div>
      <p>Carregando informações do servidor...</p>
    </div>

    <!-- Content -->
    <div v-else>
      <!-- Header -->
      <div class="dashboard-header mb-4">
        <h1 class="dashboard-title">
          <i class="fas fa-folder-open mr-2"></i>
          Gerenciador de Arquivos
        </h1>
        <p class="dashboard-subtitle">
          Gerencie os arquivos do seu hotel "{{ serverInfo?.server.hotel_name || 'Carregando...' }}" via FTP
        </p>
      </div>

      <!-- Server Status -->
      <div v-if="serverInfo" class="server-status-card mb-4">
      <div class="status-header">
        <div class="status-icon">
          <i class="fas fa-server"></i>
        </div>
        <div class="status-info">
          <h3 class="status-title">{{ serverInfo.server.hotel_name }}</h3>
          <p class="status-domain">{{ serverInfo.server.domain }}</p>
        </div>
        <div class="status-badge" :class="getStatusClass(serverInfo.server.status)">
          {{ getStatusText(serverInfo.server.status) }}
        </div>
      </div>
      <div class="status-details">
        <div class="status-item">
          <span class="status-label">Criado em:</span>
          <span class="status-value">{{ formatDate(serverInfo.server.created_at) }}</span>
        </div>
        <div class="status-item">
          <span class="status-label">Usuário FTP:</span>
          <span class="status-value">{{ serverInfo.server.ftp_user }}</span>
        </div>
      </div>
    </div>

    <!-- FTP Information Card -->
    <div class="database-actions">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-server"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Informações de FTP</h3>
            <p class="action-description">Dados de conexão e ferramentas de gerenciamento</p>
          </div>
        </div>
        <div class="action-content">
          <p class="phpmyadmin-info">
            <strong>Ferramentas disponíveis:</strong> Baixe o FileZilla e use o login automático para acessar seus arquivos via FTP.
          </p>
          <div class="ftp-details-grid">
            <div class="ftp-detail-item">
              <div class="detail-label">Servidor FTP</div>
              <div class="detail-value">{{ ftpHost }}</div>
            </div>
            <div class="ftp-detail-item">
              <div class="detail-label">Porta</div>
              <div class="detail-value">21 (FTP) / 22 (SFTP)</div>
            </div>
            <div class="ftp-detail-item">
              <div class="detail-label">Usuário FTP</div>
              <div class="detail-value">{{ ftpUser }}</div>
            </div>
            <div class="ftp-detail-item">
              <div class="detail-label">Diretório Raiz</div>
              <div class="detail-value">{{ serverInfo?.server.ftp_root_dir || '/home/' + (serverInfo?.server.domain || 'dominio') + '/public_html' }}</div>
            </div>
            <div class="ftp-detail-item">
              <div class="detail-label">Domínio</div>
              <div class="detail-value">{{ serverInfo?.server.domain || 'N/A' }}</div>
            </div>
            <div class="ftp-detail-item">
              <div class="detail-label">Status</div>
              <div class="detail-value">
                <span :class="getStatusClass(serverInfo?.server.status || 'active')">
                  {{ getStatusText(serverInfo?.server.status || 'active') }}
                </span>
              </div>
            </div>
          </div>

          <div class="action-buttons">
            <button @click="downloadFileZilla" class="btn btn-primary" title="Download FileZilla">
              <i class="fas fa-download"></i>
              Baixar FileZilla
            </button>
            <button @click="autoLoginFTP" class="btn btn-primary" title="Login Automático FTP">
              <i class="fas fa-sign-in-alt"></i>
              Login Automático FTP
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal de Confirmação -->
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
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="loading-card">
      <div class="loading-spinner">
        <i class="fas fa-spinner fa-spin"></i>
      </div>
      <p>Carregando informações do servidor...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

const { success, error } = useToast()

// Server Information
const serverInfo = ref<{
  server: {
    id: number
    hotel_name: string
    hotel_url: string
    username: string
    domain: string
    ftp_host: string
    ftp_user: string
    ftp_root_dir: string
    created_at: string
    status: string
  }
  disk_usage?: {
    used: number
    total: number
    percentage: number
  }
} | null>(null)

const loading = ref(false)

// Computed properties
const ftpHost = computed(() => serverInfo.value?.server.ftp_host || 'ftp.galaxyservers.com.br')
const ftpUser = computed(() => serverInfo.value?.server.ftp_user || '')
const ftpPassword = ref('') // Será gerado dinamicamente

// Modal de confirmação
const confirmModal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false,
  action: '' as string
})

// Load server information
const loadServerInfo = async () => {
  loading.value = true
  try {
    const response = await fetch('/api/user-api/server-info', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    })

    if (!response.ok) {
      throw new Error('Erro ao carregar informações do servidor')
    }

    const data = await response.json()
    serverInfo.value = data.data
  } catch (err) {
    error('Erro ao carregar informações do servidor')
    console.error('Erro ao carregar informações do servidor:', err)
  } finally {
    loading.value = false
  }
}


const downloadFileZilla = () => {
  // URL de download do FileZilla
  const filezillaUrl = 'https://download.filezilla-project.org/client/FileZilla_3.66.5_win64-setup.exe'
  window.open(filezillaUrl, '_blank')
  success('Redirecionando para download do FileZilla...')
}

const autoLoginFTP = () => {
  if (!serverInfo.value) {
    error('Informações do servidor não carregadas')
    return
  }

  // Gera senha temporária para FTP (em produção, isso viria da API)
  const tempPassword = generateTempPassword()

  // Gera um arquivo de configuração do FileZilla para login automático
  const configContent = `<?xml version="1.0" encoding="UTF-8"?>
<FileZilla3 version="3.66.5" platform="windows">
  <Servers>
    <Server>
      <Host>${ftpHost.value}</Host>
      <Port>21</Port>
      <Protocol>0</Protocol>
      <Type>0</Type>
      <User>${ftpUser.value}</User>
      <Pass>${tempPassword}</Pass>
      <Logontype>1</Logontype>
      <TimezoneOffset>0</TimezoneOffset>
      <PasvMode>MODE_DEFAULT</PasvMode>
      <MaximumMultipleConnections>0</MaximumMultipleConnections>
      <EncodingType>Auto</EncodingType>
      <BypassProxy>0</BypassProxy>
      <Name>${serverInfo.value.server.hotel_name} - FTP</Name>
      <Comments>Configuração automática FTP - ${serverInfo.value.server.domain}</Comments>
      <LocalDir></LocalDir>
      <RemoteDir>${serverInfo.value.server.ftp_root_dir}</RemoteDir>
      <SyncBrowsing>0</SyncBrowsing>
      <DirectoryComparison>0</DirectoryComparison>
    </Server>
  </Servers>
</FileZilla3>`

  // Cria e baixa o arquivo de configuração
  const blob = new Blob([configContent], { type: 'application/xml' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `ftp_${serverInfo.value.server.username}.xml`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)

  success('Arquivo de configuração FTP baixado! Importe-o no FileZilla e use a senha temporária.')
}

const showConfirmModal = (title: string, message: string, action: string, type: 'confirm' = 'confirm') => {
  confirmModal.value = {
    isOpen: true,
    title,
    message,
    type,
    showCancel: true,
    action
  }
}

const closeConfirmModal = () => {
  confirmModal.value.isOpen = false
  confirmModal.value.action = ''
}

const handleConfirmAction = () => {
  // Implementar ações de confirmação se necessário
  closeConfirmModal()
}

// Utility function
const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// Utility functions
const generateTempPassword = () => {
  // Em produção, isso seria uma senha temporária gerada pela API
  return 'temp_' + Math.random().toString(36).substr(2, 9)
}

const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString('pt-BR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'active':
      return 'Ativo'
    case 'suspended':
      return 'Suspenso'
    case 'pending':
      return 'Pendente'
    case 'terminated':
      return 'Encerrado'
    default:
      return 'Desconhecido'
  }
}

const getStatusClass = (status: string) => {
  switch (status) {
    case 'active':
      return 'status-active'
    case 'suspended':
      return 'status-suspended'
    case 'pending':
      return 'status-pending'
    case 'terminated':
      return 'status-terminated'
    default:
      return 'status-unknown'
  }
}

// Lifecycle
onMounted(() => {
  loadServerInfo()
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

/* Server Status Card */
.server-status-card {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  transition: all 0.3s ease;
}

.server-status-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 32px rgba(168, 85, 247, 0.2);
  border-color: rgba(168, 85, 247, 0.5);
}

.status-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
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
  min-width: 0;
}

.status-title {
  color: white;
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 4px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status-domain {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status-badge {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.status-active {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
  border: 1px solid rgba(34, 197, 94, 0.3);
}

.status-suspended {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.status-pending {
  background: rgba(251, 191, 36, 0.2);
  color: #f59e0b;
  border: 1px solid rgba(251, 191, 36, 0.3);
}

.status-terminated {
  background: rgba(107, 114, 128, 0.2);
  color: #6b7280;
  border: 1px solid rgba(107, 114, 128, 0.3);
}

.status-unknown {
  background: rgba(168, 85, 247, 0.2);
  color: #a855f7;
  border: 1px solid rgba(168, 85, 247, 0.3);
}

.status-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.status-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.status-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.status-value {
  color: white;
  font-size: 14px;
  font-weight: 600;
}

/* Database Actions */
.database-actions {
  display: grid;
  gap: 24px;
}

.action-card {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  transition: all 0.3s ease;
}

.action-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 40px rgba(168, 85, 247, 0.4);
  border-color: rgba(168, 85, 247, 0.5);
}

.action-header {
  display: flex;
  align-items: center;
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

.phpmyadmin-info {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  margin-bottom: 16px;
  line-height: 1.5;
}

.action-buttons {
  display: flex;
  justify-content: flex-start;
  gap: 12px;
}

.ftp-details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.ftp-detail-item {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
  padding: 16px;
  transition: all 0.3s ease;
}

.ftp-detail-item:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.4);
}

.detail-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
}

.detail-value {
  color: white;
  font-size: 14px;
  font-weight: 600;
}


/* Botões */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
  min-width: 160px;
  justify-content: center;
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
  box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Loading Card */
.loading-card {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 40px;
  text-align: center;
  margin: 40px 0;
}

.loading-spinner {
  font-size: 32px;
  color: rgba(168, 85, 247, 0.8);
  margin-bottom: 16px;
}

.loading-card p {
  color: rgba(255, 255, 255, 0.7);
  font-size: 16px;
  margin: 0;
}

/* Responsividade */
@media (max-width: 768px) {
  .dashboard-title {
    font-size: 28px;
  }

  .status-header {
    flex-direction: column;
    text-align: center;
    gap: 16px;
  }

  .status-details {
    grid-template-columns: 1fr;
  }

  .ftp-details-grid {
    grid-template-columns: 1fr;
  }

  .action-card {
    padding: 20px;
  }

  .action-buttons {
    justify-content: center;
  }

  .loading-card {
    padding: 30px 20px;
  }
}

@media (max-width: 480px) {
  .action-card {
    padding: 16px;
    border-radius: 12px;
  }

  .ftp-detail-item {
    padding: 12px;
  }

  .detail-value {
    font-size: 13px;
  }

  .action-header {
    flex-direction: column;
    text-align: center;
    gap: 12px;
  }

  .btn {
    width: 100%;
    min-width: auto;
  }
}
</style>
