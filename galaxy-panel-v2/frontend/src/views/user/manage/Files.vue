<template>
  <div class="dashboard-galaxy">
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-folder-open mr-2"></i>
        Gerenciador de Arquivos
      </h1>
      <p class="dashboard-subtitle">Gerencie os arquivos do seu hotel via FTP</p>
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
              <div class="detail-label">Servidor</div>
              <div class="detail-value">{{ ftpHost }}</div>
            </div>
            <div class="ftp-detail-item">
              <div class="detail-label">Porta</div>
              <div class="detail-value">21 (FTP) / 22 (SFTP)</div>
            </div>
            <div class="ftp-detail-item">
              <div class="detail-label">Usuário</div>
              <div class="detail-value">{{ ftpUser }}</div>
            </div>
            <div class="ftp-detail-item">
              <div class="detail-label">Diretório Raiz</div>
              <div class="detail-value">/web/{{ ftpUser }}</div>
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
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

const { success, error } = useToast()

// FTP Information
const ftpHost = ref('ftp.galaxyservers.com.br')
const ftpUser = ref('user_hotel_001') // Será obtido da API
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


const downloadFileZilla = () => {
  // URL de download do FileZilla
  const filezillaUrl = 'https://download.filezilla-project.org/client/FileZilla_3.66.5_win64-setup.exe'
  window.open(filezillaUrl, '_blank')
  success('Redirecionando para download do FileZilla...')
}

const autoLoginFTP = () => {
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
      <Pass>${ftpPassword.value}</Pass>
      <Logontype>1</Logontype>
      <TimezoneOffset>0</TimezoneOffset>
      <PasvMode>MODE_DEFAULT</PasvMode>
      <MaximumMultipleConnections>0</MaximumMultipleConnections>
      <EncodingType>Auto</EncodingType>
      <BypassProxy>0</BypassProxy>
      <Name>GalaxyServers - ${ftpUser.value}</Name>
      <Comments>FTP Automático - GalaxyServers</Comments>
      <LocalDir></LocalDir>
      <RemoteDir>/web/${ftpUser.value}</RemoteDir>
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
  a.download = `ftp_galaxy_${ftpUser.value}.xml`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)

  success('Arquivo de configuração FTP baixado! Importe-o no FileZilla.')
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

/* Responsividade */
@media (max-width: 768px) {
  .dashboard-title {
    font-size: 28px;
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
