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

    <!-- Modal de Exportar/Importar -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showExportModal" class="modal-overlay" @click.self="closeExportModal" style="z-index: 10000;">
          <div class="modal-container">
            <div class="modal-card" @click.stop>
              <div class="modal-header">
                <h3 class="modal-title">
                  <i class="fas fa-download"></i>
                  Exportar/Importar Configurações
                </h3>
                <button @click="closeExportModal" class="btn-close">
                  <i class="fas fa-times"></i>
                </button>
              </div>

              <form @submit.prevent="importSettings" class="modal-body">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">
                <i class="fas fa-download"></i>
                Exportar Configurações
              </label>
              <p class="form-hint">
                Baixe todas as configurações atuais em formato JSON para backup ou transferência.
              </p>
              <button type="button" @click="exportSettings" class="btn btn-primary">
                <i class="fas fa-download"></i>
                Exportar Arquivo JSON
              </button>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">
                <i class="fas fa-upload"></i>
                Importar Configurações
              </label>
              <p class="form-hint">
                Selecione um arquivo JSON exportado anteriormente para restaurar as configurações.
              </p>
              <div class="file-upload-area" @click="$refs.importFileInput.click()" @dragover.prevent @drop.prevent>
              <input
                ref="importFileInput"
                type="file"
                accept=".json"
                @change="selectImportFile"
                class="file-input"
              >
                <div v-if="!selectedFile" class="file-upload-placeholder">
                  <i class="fas fa-cloud-upload-alt"></i>
                  <p>Clique para selecionar ou arraste um arquivo .json</p>
                  <small>Apenas arquivos .json são aceitos</small>
                </div>
                <div v-else class="file-upload-preview">
                  <div class="file-preview">
                    <i class="fas fa-file-code"></i>
                    <div class="file-info">
                      <span>{{ selectedFile.name }}</span>
                      <small>{{ formatBytes(selectedFile.size) }}</small>
                    </div>
                  </div>
                  <button @click.stop="clearSelectedFile" class="btn-clear-file">
                    <i class="fas fa-times"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" @click="closeExportModal" class="btn btn-secondary">
              <i class="fas fa-times"></i> Fechar
            </button>
            <button type="submit" :disabled="!selectedFile || isImporting" class="btn btn-primary" @click="importSettings">
              <i class="fas fa-spinner fa-spin" v-if="isImporting"></i>
              <i class="fas fa-upload" v-else></i>
              {{ isImporting ? 'Importando...' : 'Importar Configurações' }}
            </button>
              </div>
              </form>
            </div>
          </div>
        </div>
    </Transition>
    </Teleport>


    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-sliders-h mr-2"></i>
        Configurações do Emulador
      </h1>
      <p class="dashboard-subtitle">Edite as configurações do seu emulador</p>
    </div>

    <!-- Card de Seleção e Edição -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-edit"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">Editar Configuração</h3>
            <p class="action-description">Selecione e edite a configuração desejada</p>
          </div>
          <button @click="showExportModal = true" class="btn-galaxy-primary">
            <i class="fas fa-plus"></i>
            Exportar/Importar
          </button>
        </div>
        <div class="action-content">

          <!-- Seleção de Configuração -->
          <div class="form-section">
            <label class="form-label">
              <i class="fas fa-search"></i>
              Buscar Configuração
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
            <div v-if="showResults && filteredSettings.length > 0" class="search-results">
              <div
                v-for="setting in filteredSettings"
                :key="setting.key"
                class="search-result-item"
                @click="selectSetting(setting)"
              >
                <div class="result-header">
                  <strong>{{ setting.key }}</strong>
                  <small class="result-type">config</small>
                </div>
                <div class="result-value">{{ setting.value }}</div>
              </div>
            </div>
            <div v-if="showResults && filteredSettings.length === 0 && searchQuery" class="no-results">
              <i class="fas fa-search"></i>
              <p>Nenhuma configuração encontrada</p>
              <small>Digite outro termo para buscar</small>
            </div>
          </div>

          <!-- Edição da Configuração Selecionada -->
          <div v-if="selectedSetting" class="edit-section">
            <div class="edit-header">
              <h4 class="edit-title">
                <i class="fas fa-key"></i>
                {{ selectedSetting.key }}
              </h4>
              <button @click="selectedSetting = null" class="btn-close-edit">
                <i class="fas fa-times"></i>
              </button>
            </div>

            <div class="edit-form">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">
                    <i class="fas fa-tag"></i>
                    Chave da Configuração
                  </label>
                  <input
                    v-model="selectedSetting.key"
                    type="text"
                    class="form-input"
                    readonly
                  >
                  <small class="form-hint">
                    Esta chave não pode ser alterada
                  </small>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">
                    <i class="fas fa-edit"></i>
                    Valor da Configuração
                  </label>
                  <textarea
                    v-model="selectedSetting.value"
                    class="form-textarea"
                    rows="3"
                    placeholder="Digite o valor da configuração..."
                  ></textarea>
                  <small class="form-hint">
                    Modifique o valor desta configuração
                  </small>
                </div>
              </div>

              <div class="form-actions">
                <button @click="selectedSetting = null" class="btn btn-secondary">
                  <i class="fas fa-times"></i>
                  Cancelar
                </button>
                <button @click="saveSetting" :disabled="isSaving" class="btn btn-primary">
                  <i class="fas fa-save"></i>
                  {{ isSaving ? 'Salvando...' : 'Salvar Configuração' }}
                </button>
              </div>
            </div>
          </div>

          <!-- Estado Vazio -->
          <div v-else class="empty-state">
            <i class="fas fa-sliders-h"></i>
            <h4>Nenhuma configuração selecionada</h4>
            <p>Use a busca acima para encontrar e editar configurações</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

interface Setting {
  key: string
  value: string
}

const settings = ref<Setting[]>([])
const isSaving = ref(false)

// Busca e seleção
const searchQuery = ref('')
const showResults = ref(false)
const selectedSetting = ref<Setting | null>(null)

// Toast notifications
const { success, error } = useToast()

// Modal de exportar/importar
const showExportModal = ref(false)
const selectedFile = ref<File | null>(null)
const isImporting = ref(false)

const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info'
})

// Computed para filtrar configurações
const filteredSettings = computed(() => {
  if (!searchQuery.value.trim()) {
    return settings.value.slice(0, 10) // Mostra apenas os primeiros 10 quando não há busca
  }

  const query = searchQuery.value.toLowerCase()
  return settings.value.filter(setting =>
    setting.key.toLowerCase().includes(query) ||
    setting.value.toLowerCase().includes(query)
  ).slice(0, 20) // Limita a 20 resultados
})

// Funções do modal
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

// Modal de exportar/importar
const closeExportModal = () => {
  showExportModal.value = false
  selectedFile.value = null
}

// Funções de busca
const handleSearch = () => {
  showResults.value = true
}

// Função de seleção
const selectSetting = (setting: Setting) => {
  selectedSetting.value = { ...setting } // Cria uma cópia para edição
  showResults.value = false
  searchQuery.value = ''
}

// Salvar configuração individual
const saveSetting = async () => {
  if (!selectedSetting.value) return

  isSaving.value = true

  try {
    // Simulação - será substituído pela API real
    // await axios.post('/api/emulator/settings/single', selectedSetting.value)

    await new Promise(resolve => setTimeout(resolve, 500))

    // Atualiza a configuração na lista principal
    const index = settings.value.findIndex(s => s.key === selectedSetting.value!.key)
    if (index !== -1) {
      settings.value[index] = { ...selectedSetting.value }
    }

    success(`Configuração "${selectedSetting.value.key}" salva com sucesso!`)
    selectedSetting.value = null
  } catch (error: any) {
    error('Erro ao salvar configuração: ' + (error.response?.data?.message || 'Erro desconhecido'))
  } finally {
    isSaving.value = false
  }
}

// === FUNÇÕES DE EXPORTAR/IMPORTAR ===

// Formatar bytes para exibição
const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// Exportar configurações
const exportSettings = () => {
  try {
    const exportData = {
      exportDate: new Date().toISOString(),
      exportVersion: '1.0',
      type: 'settings',
      data: settings.value
    }

    const jsonString = JSON.stringify(exportData, null, 2)
    const blob = new Blob([jsonString], { type: 'application/json' })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = `galaxy-panel-settings-${new Date().toISOString().split('T')[0]}.json`
    link.style.display = 'none'

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
    success(`✅ Configurações exportadas com sucesso! (${settings.value.length} itens)`)
  } catch (err: any) {
    error('❌ Erro ao exportar configurações: ' + err.message)
  }
}

// Selecionar arquivo para importação
const selectImportFile = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files && target.files[0]) {
    selectedFile.value = target.files[0]
  }
}

// Limpar arquivo selecionado
const clearSelectedFile = () => {
  selectedFile.value = null
  const input = document.querySelector('input[type="file"]') as HTMLInputElement
  if (input) input.value = ''
}

// Importar configurações
const importSettings = async () => {
  if (!selectedFile.value) {
    error('❌ Selecione um arquivo primeiro!')
    return
  }

  isImporting.value = true

  try {
    const fileContent = await selectedFile.value.text()
    const importData = JSON.parse(fileContent)

    // Validações
    if (!importData.type || importData.type !== 'settings') {
      throw new Error('Arquivo inválido: não é um arquivo de configurações do Galaxy Panel')
    }

    if (!importData.data || !Array.isArray(importData.data)) {
      throw new Error('Arquivo inválido: dados de configurações não encontrados')
    }

    // Validar estrutura das configurações
    for (const setting of importData.data) {
      if (!setting.key || typeof setting.value === 'undefined') {
        throw new Error(`Configuração inválida encontrada: ${setting.key || 'sem chave'}`)
      }
    }

    // Simulação de processamento (será substituído pela API real)
    await new Promise(resolve => setTimeout(resolve, 1500))

    // Atualizar dados
    settings.value = [...importData.data]

    success(`✅ ${importData.data.length} configurações importadas com sucesso!`)
    closeExportModal()

  } catch (err: any) {
    error('❌ Erro ao importar: ' + err.message)
  } finally {
    isImporting.value = false
  }
}

// Fecha resultados quando clica fora
watch(showResults, (newValue) => {
  if (!newValue) {
    searchQuery.value = ''
  }
})

const loadSettings = async () => {
  try {
    const response = await axios.get('/emulator-config')

    if (response.data.success) {
      settings.value = response.data.data.configs.map((config: any) => ({
        key: config.key,
        value: config.value || ''
      }))
    } else {
      // Fallback para dados mock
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

onMounted(() => {
  loadSettings()
})
</script>

<style scoped>
/* Page Galaxy */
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
  margin: 0 -20px;
  padding: 20px;
}

.galaxy-card {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.8) 0%, rgba(49, 46, 129, 0.8) 100%);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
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
  padding: 24px;
}

.card-header-galaxy {
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.card-header-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.card-header-actions {
  flex-shrink: 0;
  margin-left: auto;
  display: flex;
  justify-content: flex-end;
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

.card-header-actions {
  flex-shrink: 0;
}

/* Form Section */
.form-section {
  margin-bottom: 24px;
}

.search-wrapper {
  position: relative;
  margin-top: 8px;
}

.search-input {
  width: 100%;
  padding: 12px 16px 12px 40px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.search-input:focus {
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
}

/* Search Results */
.search-results {
  margin-top: 8px;
  max-height: 300px;
  overflow-y: auto;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 12px;
  border: 1px solid rgba(168, 85, 247, 0.2);
}

.search-result-item {
  padding: 12px 16px;
  cursor: pointer;
  transition: all 0.3s ease;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.search-result-item:last-child {
  border-bottom: none;
}

.search-result-item:hover {
  background: rgba(168, 85, 247, 0.1);
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.result-header strong {
  color: white;
  font-weight: 600;
}

.result-type {
  color: rgba(168, 85, 247, 0.8);
  font-size: 10px;
  background: rgba(168, 85, 247, 0.2);
  padding: 2px 6px;
  border-radius: 8px;
  text-transform: uppercase;
  font-weight: 600;
}

.result-value {
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  word-break: break-all;
}

/* No Results */
.no-results {
  text-align: center;
  padding: 40px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.no-results i {
  font-size: 32px;
  margin-bottom: 12px;
  display: block;
  color: rgba(168, 85, 247, 0.3);
}

.no-results p {
  margin: 8px 0 4px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.6);
}

.no-results small {
  color: rgba(255, 255, 255, 0.4);
}

/* Edit Section */
.edit-section {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.edit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.edit-title {
  color: white;
  font-size: 18px;
  font-weight: 700;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-close-edit {
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #ef4444;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-close-edit:hover {
  background: rgba(239, 68, 68, 0.3);
}

.edit-form {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 12px;
  padding: 20px;
}

/* Form Elements */
.form-row {
  margin-bottom: 20px;
}

.form-group {
  width: 100%;
}

.form-label {
  display: block;
  color: white;
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
  box-sizing: border-box;
}

.form-input:focus,
.form-textarea:focus {
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder,
.form-textarea::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.form-textarea {
  resize: vertical;
  min-height: 80px;
}

.form-hint {
  display: block;
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  margin-top: 4px;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.btn {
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

.btn-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
  color: white;
  border: 1px solid rgba(168, 85, 247, 0.5);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  display: block;
  color: rgba(168, 85, 247, 0.3);
}

.empty-state h4 {
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.7);
}

.empty-state p {
  margin: 0;
  font-size: 14px;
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
  z-index: 10000;
  padding: 20px;
}

/* Modal Animations */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-container,
.modal-leave-active .modal-container {
  transition: transform 0.3s ease;
}

.modal-enter-from .modal-container,
.modal-leave-to .modal-container {
  transform: scale(0.9) translateY(-20px);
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

.btn-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  font-size: 18px;
  cursor: pointer;
  padding: 8px;
  border-radius: 50%;
  transition: all 0.3s ease;
}

.btn-close:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.modal-body {
  padding: 24px;
}

/* File Upload Styles */
.file-upload-area {
  border: 2px dashed rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 40px 20px;
  text-align: center;
  transition: all 0.3s ease;
  cursor: pointer;
  position: relative;
  background: rgba(255, 255, 255, 0.02);
}

.file-upload-area:hover {
  border-color: rgba(168, 85, 247, 0.6);
  background: rgba(168, 85, 247, 0.05);
}

.file-upload-placeholder {
  color: rgba(255, 255, 255, 0.6);
}

.file-upload-placeholder i {
  font-size: 48px;
  margin-bottom: 12px;
  display: block;
}

.file-upload-placeholder p {
  margin: 8px 0 4px;
  font-weight: 600;
}

.file-upload-placeholder small {
  color: rgba(255, 255, 255, 0.4);
}

.file-input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.file-upload-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
}

.file-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.file-preview i {
  font-size: 24px;
  color: rgba(168, 85, 247, 0.8);
}

.file-info span {
  font-weight: 600;
  color: white;
}

.file-info small {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
}

.btn-clear-file {
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #ef4444;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-clear-file:hover {
  background: rgba(239, 68, 68, 0.3);
}

/* Responsividade Completa */
@media (max-width: 768px) {
  /* Layout geral da página */
  .dashboard-galaxy {
    padding: 15px;
  }

  /* Header responsivo */
  .dashboard-header {
    margin-bottom: 20px;
    padding: 0;
    text-align: center;
  }

  .dashboard-title {
    font-size: 22px;
    margin-bottom: 8px;
    line-height: 1.3;
  }

  .dashboard-subtitle {
    font-size: 14px;
    line-height: 1.4;
    margin: 0;
    color: rgba(255, 255, 255, 0.8);
  }

  /* Card responsivo */
  .card-wrapper {
    margin: 0;
    padding: 0;
  }

  .galaxy-card {
    padding: 20px 15px;
    margin: 0;
  }

  .card-body {
    padding: 20px 0 0 0;
  }

  /* Header do card responsivo */
  .card-header-galaxy {
    margin-bottom: 20px;
    padding-bottom: 12px;
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .card-header-content {
    flex-direction: column;
    gap: 6px;
    text-align: center;
  }

  .card-title-galaxy {
    font-size: 18px;
    margin-bottom: 0;
  }

  .card-subtitle-galaxy {
    font-size: 13px;
    line-height: 1.4;
  }

  /* Botão responsivo */
  .btn-galaxy-primary {
    width: 100%;
    padding: 12px 20px;
    font-size: 14px;
    justify-content: center;
  }

  /* Formulários responsivos */
  .form-section {
    margin-bottom: 20px;
  }

  .form-group {
    margin-bottom: 16px;
  }

  .form-label {
    font-size: 13px;
    margin-bottom: 6px;
    text-align: left;
  }

  .form-input,
  .form-textarea {
    padding: 12px 14px;
    font-size: 16px; /* Previne zoom no iOS */
    width: 100%;
    box-sizing: border-box;
  }

  .form-actions {
    flex-direction: column;
    gap: 12px;
    margin-top: 24px;
    padding-top: 16px;
  }

  .btn {
    width: 100%;
    justify-content: center;
    padding: 14px 16px;
    font-size: 16px; /* Previne zoom no iOS */
  }

  /* Lista de resultados responsiva */
  .search-results {
    max-height: 250px;
    margin-top: 8px;
  }

  .search-result-item {
    padding: 12px 14px;
    font-size: 14px;
  }

  /* Estados responsivos */
  .empty-state {
    padding: 40px 20px;
    text-align: center;
  }

  .empty-state i {
    font-size: 40px;
  }

  .empty-state h4 {
    font-size: 18px;
    margin-bottom: 8px;
  }

  .empty-state p {
    font-size: 14px;
    line-height: 1.5;
  }

  /* Modal responsivo */
  .modal-container {
    width: calc(100vw - 30px);
    max-width: calc(100vw - 30px);
    margin: 15px;
    max-height: calc(100vh - 30px);
    overflow-y: auto;
  }

  .modal-card {
    padding: 0;
  }

  .modal-header {
    padding: 20px 20px 16px;
  }

  .modal-title {
    font-size: 18px;
  }

  .modal-body {
    padding: 20px;
    overflow-y: auto;
  }

  .form-row {
    margin-bottom: 16px;
  }

  .file-upload-area {
    padding: 30px 15px;
  }

  .file-upload-placeholder p {
    font-size: 14px;
  }

  /* Footer responsivo */
  .main-footer {
    margin-left: 0 !important;
    margin-right: 0 !important;
    padding: 15px;
    text-align: center;
  }

  /* Sidebar fechado em mobile */
  .main-sidebar-hide .main-content {
    margin-left: 0 !important;
  }

  .main-sidebar-hide .main-footer {
    margin-left: 0 !important;
  }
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

