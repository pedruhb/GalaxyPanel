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
        <i class="fas fa-font mr-2"></i>
        Edição de Textos
      </h1>
      <p class="dashboard-subtitle">Edite os textos do emulador</p>
    </div>

    <!-- Card de Seleção e Edição -->
    <div class="card-wrapper">
      <div class="galaxy-card">
        <div class="card-glow"></div>
        <div class="card-body">
        <div class="card-header-galaxy">
          <h3 class="card-title-galaxy">
            <i class="fas fa-edit"></i>
            Editar Texto
          </h3>
          <p class="card-subtitle-galaxy">Selecione e edite o texto desejado</p>
        </div>

        <!-- Seleção de Texto -->
        <div class="form-section">
          <label class="form-label">
            <i class="fas fa-search"></i>
            Buscar Texto
          </label>
          <div class="search-wrapper">
            <input
              v-model="searchQuery"
              type="text"
              class="search-input"
              placeholder="Digite para buscar por key ou value..."
              @input="handleSearch"
              @focus="showResults = true"
            >
            <i class="fas fa-search search-icon"></i>
          </div>

          <!-- Resultados da Busca -->
          <div v-if="showResults && searchQuery.trim()" class="search-results">
            <div 
              v-for="text in searchResults" 
              :key="text.key"
              class="result-item"
              :class="{ 'selected': selectedKey === text.key }"
              @click="selectText(text)"
            >
              <div class="result-content">
                <div class="result-key">
                  <i class="fas fa-key"></i>
                  {{ text.key }}
                </div>
                <div class="result-value">{{ text.value || '(sem valor)' }}</div>
              </div>
              <i v-if="selectedKey === text.key" class="fas fa-check result-check"></i>
            </div>
            <div v-if="searchResults.length === 0" class="no-results">
              <i class="fas fa-search"></i>
              <p>Nenhum texto encontrado</p>
            </div>
          </div>

          <!-- Lista de Textos (quando não há busca) -->
          <div v-else-if="showResults && !searchQuery.trim()" class="texts-list">
            <div class="list-header">
              <span>Textos Disponíveis ({{ availableTexts.length }})</span>
            </div>
            <div class="list-content">
              <div 
                v-for="text in availableTexts" 
                :key="text.key"
                class="list-item"
                :class="{ 'selected': selectedKey === text.key }"
                @click="selectText(text)"
              >
                <div class="list-item-content">
                  <div class="list-item-key">
                    <i class="fas fa-key"></i>
                    {{ text.key }}
                  </div>
                  <div class="list-item-value">{{ text.value || '(sem valor)' }}</div>
                </div>
                <i v-if="selectedKey === text.key" class="fas fa-check list-check"></i>
              </div>
            </div>
          </div>
        </div>

        <!-- Formulário de Edição -->
        <div v-if="selectedKey && currentText" class="form-section edit-section">
          <div class="selected-indicator">
            <i class="fas fa-check-circle"></i>
            <span>Editando: <strong>{{ selectedKey }}</strong></span>
            <button @click="clearSelection" class="clear-selection-btn" title="Limpar seleção">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <form @submit.prevent="handleSave">
            <div class="form-group">
              <label class="form-label">
                <i class="fas fa-font"></i>
                Valor do Texto
              </label>
              <input
                v-model="currentText.value"
                type="text"
                class="form-input"
                :placeholder="selectedKey"
                required
              >
            </div>

            <div class="form-actions">
              <button 
                type="submit" 
                class="galaxy-btn galaxy-btn-primary"
                :disabled="isSaving"
              >
                <i v-if="isSaving" class="fas fa-spinner fa-spin"></i>
                <i v-else class="fas fa-save"></i>
                {{ isSaving ? 'Salvando...' : 'Salvar Texto' }}
              </button>
            </div>
          </form>
        </div>

        <!-- Mensagem quando nenhum texto está selecionado -->
        <div v-else-if="selectedKey && !currentText" class="empty-state">
          <i class="fas fa-exclamation-circle"></i>
          <p>Texto não encontrado</p>
        </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import GalaxyModal from '@/components/GalaxyModal.vue'

interface Text {
  key: string
  value: string
}

const route = useRoute()
const selectedKey = ref('')
const currentText = ref<Text | null>(null)
const availableTexts = ref<Text[]>([])
const searchQuery = ref('')
const showResults = ref(false)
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

const searchResults = computed(() => {
  if (!searchQuery.value.trim()) {
    return []
  }
  
  const query = searchQuery.value.toLowerCase().trim()
  return availableTexts.value.filter(text => {
    const keyMatch = text.key.toLowerCase().includes(query)
    const valueMatch = text.value?.toLowerCase().includes(query) || false
    return keyMatch || valueMatch
  })
})

const loadAvailableTexts = async () => {
  try {
    // Simulação - será substituído pela API real
    // const response = await axios.get('/api/emulator/texts')
    
    // Dados simulados com keys e values
    availableTexts.value = [
      { key: 'welcome.message', value: 'Bem-vindo ao hotel!' },
      { key: 'hotel.name', value: 'Meu Hotel' },
      { key: 'hotel.description', value: 'O melhor hotel do universo' },
      { key: 'hotel.currency.name', value: 'Créditos' },
      { key: 'hotel.currency.symbol', value: 'C' },
      { key: 'hotel.max.users', value: '500' },
      { key: 'hotel.max.rooms', value: '100' },
      { key: 'hotel.max.friends', value: '300' },
      { key: 'hotel.max.furni', value: '5000' },
      { key: 'hotel.max.pets', value: '5' },
      { key: 'hotel.max.groups', value: '10' },
      { key: 'hotel.max.guilds', value: '5' },
      { key: 'hotel.max.badges', value: '20' },
      { key: 'hotel.max.achievements', value: '50' },
      { key: 'hotel.max.quests', value: '10' }
    ]
    
    // Se houver chave na query, selecionar automaticamente
    const keyFromQuery = route.query.chave as string
    if (keyFromQuery) {
      const foundText = availableTexts.value.find(t => t.key === keyFromQuery)
      if (foundText) {
        selectedKey.value = keyFromQuery
        searchQuery.value = keyFromQuery
        currentText.value = { ...foundText }
      }
    }
  } catch (error) {
    console.error('Erro ao carregar textos disponíveis:', error)
  }
}

const handleSearch = () => {
  showResults.value = true
}

const selectText = (text: Text) => {
  selectedKey.value = text.key
  searchQuery.value = text.key
  currentText.value = { ...text }
  showResults.value = false
}

const clearSelection = () => {
  selectedKey.value = ''
  searchQuery.value = ''
  currentText.value = null
  showResults.value = false
}

const handleSave = async () => {
  if (!currentText.value) return
  
  isSaving.value = true
  
  try {
    // Simulação - será substituído pela API real
    // await axios.put(`/api/emulator/texts/${selectedKey.value}`, { value: currentText.value.value })
    
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Atualizar o texto na lista
    const index = availableTexts.value.findIndex(t => t.key === selectedKey.value)
    if (index !== -1) {
      availableTexts.value[index].value = currentText.value.value
    }
    
    showModal('Sucesso!', 'Texto salvo com sucesso!', 'success')
  } catch (error: any) {
    showModal('Erro', 'Erro ao salvar texto: ' + (error.response?.data?.message || 'Erro desconhecido'), 'error')
  } finally {
    isSaving.value = false
  }
}

const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  if (!target.closest('.search-wrapper') && !target.closest('.search-results') && !target.closest('.texts-list')) {
    showResults.value = false
  }
}

onMounted(() => {
  loadAvailableTexts()
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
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

/* Form Section */
.form-section {
  margin-bottom: 32px;
}

.form-section:last-child {
  margin-bottom: 0;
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

/* Search */
.search-wrapper {
  position: relative;
  width: 100%;
}

.search-input {
  width: 100%;
  padding: 14px 16px 14px 45px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: #ffffff;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
  box-sizing: border-box;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.search-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.search-icon {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  pointer-events: none;
}

/* Search Results */
.search-results {
  margin-top: 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
  max-height: 400px;
  overflow-y: auto;
  overflow-x: hidden;
}

.search-results::-webkit-scrollbar {
  width: 8px;
}

.search-results::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 10px;
}

.search-results::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 10px;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  cursor: pointer;
  transition: all 0.2s ease;
}

.result-item:last-child {
  border-bottom: none;
}

.result-item:hover {
  background: rgba(168, 85, 247, 0.15);
}

.result-item.selected {
  background: rgba(168, 85, 247, 0.25);
}

.result-content {
  flex: 1;
  min-width: 0;
}

.result-key {
  display: flex;
  align-items: center;
  gap: 8px;
  color: white;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 4px;
}

.result-key i {
  color: rgba(168, 85, 247, 0.7);
  font-size: 12px;
}

.result-value {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.result-check {
  color: #22c55e;
  font-size: 14px;
  flex-shrink: 0;
}

.no-results {
  padding: 40px 20px;
  text-align: center;
  color: rgba(255, 255, 255, 0.5);
}

.no-results i {
  font-size: 32px;
  margin-bottom: 12px;
  display: block;
  color: rgba(168, 85, 247, 0.5);
}

.no-results p {
  margin: 0;
  font-size: 13px;
}

/* Texts List */
.texts-list {
  margin-top: 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
  max-height: 400px;
  overflow-y: auto;
  overflow-x: hidden;
}

.texts-list::-webkit-scrollbar {
  width: 8px;
}

.texts-list::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 10px;
}

.texts-list::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 10px;
}

.list-header {
  padding: 12px 16px;
  background: rgba(168, 85, 247, 0.1);
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
  color: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.list-content {
  padding: 8px 0;
}

.list-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.list-item:hover {
  background: rgba(168, 85, 247, 0.15);
}

.list-item.selected {
  background: rgba(168, 85, 247, 0.25);
}

.list-item-content {
  flex: 1;
  min-width: 0;
}

.list-item-key {
  display: flex;
  align-items: center;
  gap: 8px;
  color: white;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 4px;
}

.list-item-key i {
  color: rgba(168, 85, 247, 0.7);
  font-size: 11px;
}

.list-item-value {
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list-check {
  color: #22c55e;
  font-size: 12px;
  flex-shrink: 0;
}

/* Edit Section */
.edit-section {
  padding-top: 24px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.selected-indicator {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: rgba(168, 85, 247, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  margin-bottom: 24px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
}

.selected-indicator i:first-child {
  color: #22c55e;
  font-size: 16px;
}

.selected-indicator strong {
  color: #a855f7;
  font-weight: 600;
}

.clear-selection-btn {
  margin-left: auto;
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #ef4444;
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 12px;
}

.clear-selection-btn:hover {
  background: rgba(239, 68, 68, 0.3);
  transform: scale(1.05);
}

.form-group {
  margin-bottom: 24px;
}

.form-input {
  width: 100%;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: #ffffff;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
  box-sizing: border-box;
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.form-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 24px;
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

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  display: block;
  color: rgba(239, 68, 68, 0.5);
}

.empty-state p {
  margin: 0;
  font-size: 14px;
}

/* Responsividade */
@media (max-width: 768px) {
  .dashboard-title {
    font-size: 24px;
  }

  .search-results,
  .texts-list {
    max-height: 300px;
  }
}
</style>
