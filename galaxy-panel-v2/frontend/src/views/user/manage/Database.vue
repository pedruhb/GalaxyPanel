<template>
  <div class="dashboard-galaxy">
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-database mr-2"></i>
        Gestão de Banco de Dados
      </h1>
      <p class="dashboard-subtitle">Acesse e gerencie seu banco de dados MySQL</p>
    </div>

    <!-- Informações do Banco -->
    <div class="database-info-grid mb-4">
      <div class="info-card">
        <div class="info-icon">
          <i class="fas fa-server"></i>
        </div>
        <div class="info-content">
          <h3 class="info-title">Servidor MySQL</h3>
          <p class="info-value">{{ dbHost }}</p>
          <span class="info-label">Host do banco de dados</span>
        </div>
      </div>

      <div class="info-card">
        <div class="info-icon">
          <i class="fas fa-user"></i>
        </div>
        <div class="info-content">
          <h3 class="info-title">Usuário</h3>
          <p class="info-value">{{ dbUser }}</p>
          <span class="info-label">Usuário do banco</span>
        </div>
      </div>

      <div class="info-card">
        <div class="info-icon">
          <i class="fas fa-database"></i>
        </div>
        <div class="info-content">
          <h3 class="info-title">Banco Principal</h3>
          <p class="info-value">{{ dbName }}</p>
          <span class="info-label">Nome do banco principal</span>
        </div>
      </div>

      <div class="info-card">
        <div class="info-icon">
          <i class="fas fa-info-circle"></i>
        </div>
        <div class="info-content">
          <h3 class="info-title">Status da Conexão</h3>
          <p class="info-value status-online">Online</p>
          <span class="info-label">Conexão estabelecida</span>
        </div>
      </div>
    </div>

    <!-- Informações Adicionais -->
    <div class="database-details mb-4">
      <div class="details-grid">
        <div class="detail-card">
          <div class="detail-header">
            <i class="fas fa-code-branch"></i>
            <span>Versão MySQL</span>
          </div>
          <div class="detail-value">{{ dbVersion }}</div>
        </div>

        <div class="detail-card">
          <div class="detail-header">
            <i class="fas fa-clock"></i>
            <span>Uptime</span>
          </div>
          <div class="detail-value">{{ dbUptime }}</div>
        </div>

        <div class="detail-card">
          <div class="detail-header">
            <i class="fas fa-shield-alt"></i>
            <span>Charset</span>
          </div>
          <div class="detail-value">{{ dbCharset }}</div>
        </div>

        <div class="detail-card">
          <div class="detail-header">
            <i class="fas fa-globe"></i>
            <span>Collation</span>
          </div>
          <div class="detail-value">{{ dbCollation }}</div>
        </div>
      </div>
    </div>

    <!-- Ações do Banco -->
    <div class="database-actions">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-external-link-alt"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">phpMyAdmin</h3>
            <p class="action-description">Interface web para gerenciamento completo do MySQL</p>
          </div>
        </div>
        <div class="action-content">
          <p class="phpmyadmin-info">
            <strong>Acesso automático:</strong> Você será logado automaticamente no phpMyAdmin com suas credenciais.
          </p>
          <div class="action-buttons">
            <button @click="openPhpMyAdmin" class="btn btn-primary" :disabled="loading">
              <i v-if="loading" class="fas fa-spinner fa-spin"></i>
              <i v-else class="fas fa-external-link-alt"></i>
              Acessar phpMyAdmin
            </button>
          </div>
        </div>
      </div>

      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-chart-line"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Estatísticas</h3>
            <p class="action-description">Informações sobre o uso do banco de dados</p>
          </div>
        </div>
        <div class="action-content">
          <div class="stats-grid">
            <div class="stat-item">
              <span class="stat-label">Tabelas:</span>
              <span class="stat-value">{{ dbStats.tables }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Registros:</span>
              <span class="stat-value">{{ dbStats.records.toLocaleString() }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Tamanho:</span>
              <span class="stat-value">{{ formatBytes(dbStats.size) }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Último backup:</span>
              <span class="stat-value">{{ dbStats.lastBackup }}</span>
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

// Database Information
const dbHost = ref('mysql.galaxyservers.com.br')
const dbUser = ref('user_hotel_001') // Será obtido da API
const dbName = ref('hotel_db_001') // Será obtido da API
const dbPassword = ref('') // Será gerado dinamicamente
const dbVersion = ref('8.0.34')
const dbUptime = ref('15 dias, 8 horas')
const dbCharset = ref('utf8mb4')
const dbCollation = ref('utf8mb4_unicode_ci')

// Loading state
const loading = ref(false)

// Database Statistics
const dbStats = ref({
  tables: 45,
  records: 125430,
  size: 256 * 1024 * 1024, // 256MB em bytes
  lastBackup: '2 horas atrás'
})

// Modal de confirmação
const confirmModal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false,
  action: '' as string
})

// PHPMyAdmin URL - será configurado via variável de ambiente
const PHPMYADMIN_URL = import.meta.env.VITE_PHPMYADMIN_URL || 'https://phpmyadmin.galaxyservers.com.br'

const openPhpMyAdmin = async () => {
  if (loading.value) return

  loading.value = true

  try {
    // Simulação - será substituído pela API real
    // Aqui será gerado um token temporário para login automático no phpMyAdmin
    await new Promise(resolve => setTimeout(resolve, 1000))

    // URL com parâmetros de login automático
    const phpmyadminUrl = `${PHPMYADMIN_URL}/index.php?server=${dbHost.value}&username=${dbUser.value}&db=${dbName.value}&token=temp_token_123`

    // Abrir em nova aba
    window.open(phpmyadminUrl, '_blank')

    success('Redirecionando para phpMyAdmin...')
  } catch (err) {
    error('Erro ao acessar phpMyAdmin')
    console.error('Erro ao abrir phpMyAdmin:', err)
  } finally {
    loading.value = false
  }
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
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

// Carregar estatísticas do banco
const loadDatabaseStats = async () => {
  try {
    // Simulação - será substituído pela API real
    // const response = await axios.get('/api/database/stats')
    console.log('Carregando estatísticas do banco de dados...')
  } catch (err) {
    console.error('Erro ao carregar estatísticas:', err)
  }
}

onMounted(() => {
  loadDatabaseStats()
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

/* Database Info Grid */
.database-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.info-card {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.3s ease;
}

.info-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 40px rgba(168, 85, 247, 0.4);
  border-color: rgba(168, 85, 247, 0.5);
}

.info-icon {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
}

.info-content {
  flex: 1;
}

.info-title {
  color: white;
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 4px 0;
}

.info-value {
  color: #a855f7;
  font-size: 18px;
  font-weight: 700;
  margin: 0 0 2px 0;
}

.status-online {
  color: #22c55e !important;
}

.info-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
}

/* Database Details */
.database-details {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.detail-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
  padding: 16px;
  transition: all 0.3s ease;
}

.detail-card:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.4);
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.detail-header i {
  color: #a855f7;
  font-size: 14px;
}

.detail-header span {
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.detail-value {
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
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 16px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  font-weight: 500;
}

.stat-value {
  color: white;
  font-size: 16px;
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
@media (max-width: 1024px) {
  .database-info-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .dashboard-title {
    font-size: 28px;
  }

  .database-info-grid {
    grid-template-columns: 1fr;
  }

  .info-card {
    padding: 20px;
  }

  .action-card {
    padding: 20px;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .action-buttons {
    justify-content: center;
  }
}

@media (max-width: 480px) {
  .info-card {
    flex-direction: column;
    text-align: center;
    gap: 12px;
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
