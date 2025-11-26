<template>
  <div class="dashboard-galaxy">
    <!-- Modal de Sucesso/Erro -->
    <GalaxyModal
      :is-open="modal.isOpen"
      :title="modal.title"
      :message="modal.message"
      :type="modal.type"
      @close="closeModal"
      @confirm="closeModal"
    />
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-sliders-h mr-2"></i>
        Configurações do Emulador
      </h1>
      <p class="dashboard-subtitle">Edite as configurações do seu emulador</p>
    </div>

    <!-- Card de Configurações -->
    <div class="galaxy-card">
      <div class="card-glow"></div>
      <div class="card-body">
        <div class="card-header-galaxy">
          <h3 class="card-title-galaxy">
            <i class="fas fa-cog"></i>
            Configurações
          </h3>
          <p class="card-subtitle-galaxy">Modifique os valores das configurações do emulador</p>
        </div>

        <form @submit.prevent="handleSave">
          <div class="settings-grid">
            <div 
              v-for="setting in settings" 
              :key="setting.key"
              class="setting-item"
            >
              <label class="setting-label">
                {{ setting.key }}
              </label>
              <input
                v-model="setting.value"
                type="text"
                class="setting-input"
                :placeholder="setting.key"
              >
            </div>
          </div>

          <div class="form-actions">
            <button 
              type="submit" 
              class="galaxy-btn galaxy-btn-primary"
              :disabled="isSaving"
            >
              <i v-if="isSaving" class="fas fa-spinner fa-spin"></i>
              <i v-else class="fas fa-save"></i>
              {{ isSaving ? 'Salvando...' : 'Salvar Configurações' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'

interface Setting {
  key: string
  value: string
}

const settings = ref<Setting[]>([])
const isSaving = ref(false)

const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info'
})

const showModal = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
  modal.value = {
    isOpen: true,
    title,
    message,
    type
  }
}

const closeModal = () => {
  modal.value.isOpen = false
}

const loadSettings = async () => {
  try {
    // Simulação - será substituído pela API real
    // const response = await axios.get('/api/emulator/settings')
    
    // Dados simulados
    settings.value = [
      { key: 'hotel.name', value: 'Meu Hotel' },
      { key: 'hotel.currency', value: 'credits' },
      { key: 'hotel.currency.symbol', value: 'C' },
      { key: 'hotel.welcome.message', value: 'Bem-vindo ao hotel!' },
      { key: 'hotel.max.users', value: '500' },
      { key: 'hotel.max.rooms', value: '100' },
      { key: 'hotel.max.friends', value: '300' },
      { key: 'hotel.max.furni', value: '5000' },
      { key: 'hotel.max.pets', value: '5' },
      { key: 'hotel.max.groups', value: '10' },
      { key: 'hotel.max.guilds', value: '5' },
      { key: 'hotel.max.badges', value: '20' },
      { key: 'hotel.max.achievements', value: '50' },
      { key: 'hotel.max.quests', value: '10' },
      { key: 'hotel.max.catalog.pages', value: '100' },
      { key: 'hotel.max.catalog.items', value: '1000' },
      { key: 'hotel.max.catalog.furni', value: '500' },
      { key: 'hotel.max.catalog.badges', value: '200' },
      { key: 'hotel.max.catalog.clothing', value: '300' },
      { key: 'hotel.max.catalog.pets', value: '50' },
      { key: 'hotel.max.catalog.quests', value: '20' },
      { key: 'hotel.max.catalog.achievements', value: '100' },
      { key: 'hotel.max.catalog.rooms', value: '100' },
      { key: 'hotel.max.catalog.groups', value: '50' },
      { key: 'hotel.max.catalog.guilds', value: '25' }
    ]
  } catch (error) {
    console.error('Erro ao carregar configurações:', error)
  }
}

const handleSave = async () => {
  isSaving.value = true
  
  try {
    // Simulação - será substituído pela API real
    // await axios.post('/api/emulator/settings', { settings: settings.value })
    
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    showModal('Sucesso!', 'Configurações salvas com sucesso!', 'success')
  } catch (error: any) {
    showModal('Erro', 'Erro ao salvar configurações: ' + (error.response?.data?.message || 'Erro desconhecido'), 'error')
  } finally {
    isSaving.value = false
  }
}

onMounted(() => {
  loadSettings()
})
</script>

<style scoped>
/* Page Galaxy */
.page-galaxy {
  width: 100%;
  padding: 20px;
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

/* Settings Grid */
.settings-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.setting-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.setting-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.setting-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: #ffffff;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
}

.setting-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.setting-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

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
  .settings-grid {
    grid-template-columns: 1fr;
  }
}
</style>

