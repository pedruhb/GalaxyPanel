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

    <!-- Container do elFinder -->
    <div class="elfinder-container">
      <div class="elfinder-header">
        <div class="elfinder-info">
          <i class="fas fa-info-circle"></i>
          <span>Conectado como: <strong>{{ ftpUser }}</strong></span>
        </div>
        <div class="elfinder-actions">
          <button @click="refreshFiles" class="btn btn-sm btn-secondary" title="Atualizar">
            <i class="fas fa-sync-alt"></i>
            Atualizar
          </button>
        </div>
      </div>

      <div class="elfinder-content">
        <!-- Placeholder enquanto implementamos o elFinder -->
        <div class="elfinder-placeholder">
          <div class="placeholder-icon">
            <i class="fas fa-folder-tree"></i>
          </div>
          <h3>Gerenciador de Arquivos</h3>
          <p>O elFinder será integrado aqui para gerenciamento completo de arquivos via FTP.</p>
          <div class="placeholder-features">
            <div class="feature-item">
              <i class="fas fa-upload"></i>
              <span>Upload de arquivos</span>
            </div>
            <div class="feature-item">
              <i class="fas fa-edit"></i>
              <span>Edição de arquivos</span>
            </div>
            <div class="feature-item">
              <i class="fas fa-folder-plus"></i>
              <span>Criação de pastas</span>
            </div>
            <div class="feature-item">
              <i class="fas fa-compress"></i>
              <span>Compressão/descompressão</span>
            </div>
          </div>
          <div class="ftp-info">
            <h4>Informações de FTP</h4>
            <div class="ftp-details">
              <div class="ftp-item">
                <strong>Servidor:</strong> {{ ftpHost }}
              </div>
              <div class="ftp-item">
                <strong>Porta:</strong> 21 (FTP) / 22 (SFTP)
              </div>
              <div class="ftp-item">
                <strong>Usuário:</strong> {{ ftpUser }}
              </div>
              <div class="ftp-item">
                <strong>Diretório raiz:</strong> /web/{{ ftpUser }}
              </div>
              <div class="ftp-item">
                <strong>Espaço usado:</strong> {{ formatBytes(ftpUsage) }} / {{ formatBytes(ftpLimit) }}
              </div>
              <div class="ftp-item">
                <strong>Arquivos:</strong> {{ ftpFilesCount }} arquivos
              </div>
            </div>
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
const ftpUsage = ref(2.1 * 1024 * 1024 * 1024) // 2.1GB
const ftpLimit = ref(5 * 1024 * 1024 * 1024) // 5GB
const ftpFilesCount = ref(1247)

// Modal de confirmação
const confirmModal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false,
  action: '' as string
})

const refreshFiles = () => {
  success('Arquivos atualizados com sucesso!')
  // Aqui será implementada a atualização do elFinder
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

// Simulação de carregamento do elFinder
const loadElFinder = async () => {
  try {
    // Aqui será implementada a integração com elFinder
    // O elFinder fará login automático no FTP usando as credenciais do usuário
    console.log('Carregando elFinder com credenciais FTP:', {
      host: ftpHost.value,
      user: ftpUser.value
    })
  } catch (err) {
    error('Erro ao carregar gerenciador de arquivos')
    console.error('Erro ao carregar elFinder:', err)
  }
}

onMounted(() => {
  loadElFinder()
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

/* elFinder Container */
.elfinder-container {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  overflow: hidden;
  min-height: 600px;
}

.elfinder-header {
  padding: 20px 24px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(102, 126, 234, 0.1) 100%);
}

.elfinder-info {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
}

.elfinder-info i {
  color: #a855f7;
}

.elfinder-actions {
  display: flex;
  gap: 8px;
}

.elfinder-content {
  position: relative;
  min-height: 500px;
}

/* Placeholder */
.elfinder-placeholder {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 40px;
  color: rgba(255, 255, 255, 0.8);
}

.placeholder-icon {
  font-size: 64px;
  color: rgba(168, 85, 247, 0.6);
  margin-bottom: 20px;
}

.elfinder-placeholder h3 {
  color: white;
  font-size: 24px;
  margin-bottom: 12px;
  font-weight: 600;
}

.elfinder-placeholder p {
  font-size: 16px;
  margin-bottom: 30px;
  max-width: 400px;
  line-height: 1.5;
}

.placeholder-features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 20px;
  margin-bottom: 40px;
  width: 100%;
  max-width: 500px;
}

.feature-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  border: 1px solid rgba(168, 85, 247, 0.2);
}

.feature-item i {
  font-size: 20px;
  color: #a855f7;
}

.feature-item span {
  font-size: 12px;
  font-weight: 500;
}

.ftp-info {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
  padding: 20px;
  width: 100%;
  max-width: 400px;
}

.ftp-info h4 {
  color: white;
  font-size: 16px;
  margin-bottom: 12px;
  font-weight: 600;
}

.ftp-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ftp-item {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.ftp-item strong {
  color: #a855f7;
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

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

/* Responsividade */
@media (max-width: 768px) {
  .dashboard-title {
    font-size: 28px;
  }

  .elfinder-header {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .elfinder-info {
    font-size: 13px;
  }

  .placeholder-features {
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .feature-item {
    padding: 12px;
  }

  .ftp-details {
    font-size: 12px;
  }
}

@media (max-width: 480px) {
  .elfinder-container {
    border-radius: 12px;
  }

  .elfinder-header {
    padding: 16px;
  }

  .placeholder-features {
    grid-template-columns: 1fr;
  }

  .elfinder-placeholder {
    padding: 20px;
  }

  .placeholder-icon {
    font-size: 48px;
  }

  .elfinder-placeholder h3 {
    font-size: 20px;
  }
}
</style>
