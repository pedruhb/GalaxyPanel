<template>
  <div class="dashboard-galaxy">
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-cog mr-2"></i>
        Gerenciamento do Emulador
      </h1>
      <p class="dashboard-subtitle">Controle o emulador e visualize o console em tempo real</p>
    </div>

    <!-- Card de Informações do Emulador -->
    <div v-if="emulatorInfo" class="info-card mb-4">
      <div class="galaxy-card card-info">
        <div class="card-glow"></div>
        <div class="card-body">
          <div class="info-content">
            <div class="info-text">
              <h3 class="info-title">{{ emulatorInfo.versaoEmu }} & GalaxyServers Plugin v{{ emulatorInfo.versaoPlugin }}</h3>
              <p class="info-uptime">Uptime: {{ emulatorInfo.uptime }}</p>
            </div>
            <div class="info-icon">
              <i class="fas fa-server"></i>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Card de Controles -->
    <div class="action-card mb-4">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-power-off"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Controles do Emulador</h3>
          <p class="action-description">Ligue, desligue ou reinicie o emulador</p>
        </div>
      </div>
      <div class="action-content">
        <div class="controls-container">
          <button 
            @click="handleStart" 
            :disabled="isLoading"
            class="galaxy-btn galaxy-btn-success"
          >
            <i class="fas fa-play"></i>
            Ligar
          </button>
          <button 
            @click="handleStop" 
            :disabled="isLoading"
            class="galaxy-btn galaxy-btn-danger"
          >
            <i class="fas fa-stop"></i>
            Desligar
          </button>
          <button 
            @click="handleRestart" 
            :disabled="isLoading"
            class="galaxy-btn galaxy-btn-info"
          >
            <i class="fas fa-redo"></i>
            Reiniciar
          </button>
        </div>
      </div>
    </div>

    <!-- Card do Console -->
    <div class="action-card card-console">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-terminal"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Console em Tempo Real</h3>
          <p class="action-description">Visualize os logs do emulador em tempo real</p>
        </div>
        <div class="console-controls">
          <button
            @click="toggleConsole"
            class="galaxy-btn galaxy-btn-small"
            :class="consoleRunning ? 'galaxy-btn-danger' : 'galaxy-btn-success'"
          >
            <i :class="consoleRunning ? 'fas fa-pause' : 'fas fa-play'"></i>
            {{ consoleRunning ? 'Pausar' : 'Iniciar' }}
          </button>
          <button
            @click="clearConsole"
            class="galaxy-btn galaxy-btn-small galaxy-btn-secondary"
          >
            <i class="fas fa-trash"></i>
            Limpar
          </button>
        </div>
      </div>
      <div class="action-content">
        <div class="console-container" ref="consoleContainer">
          <div class="console-output" ref="consoleOutput">
            <div 
              v-for="(line, index) in consoleLines" 
              :key="index" 
              class="console-line"
              :class="getLineClass(line)"
            >
              <span class="console-timestamp">{{ formatTimestamp(line.timestamp) }}</span>
              <span class="console-content">{{ line.content }}</span>
            </div>
            <div v-if="consoleLines.length === 0" class="console-empty">
              <i class="fas fa-terminal"></i>
              <p>Console aguardando conexão...</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useToast } from '@/composables/useToast'
import axios from 'axios'

interface EmulatorInfo {
  versaoEmu: string
  versaoPlugin: string
  uptime: string
}

interface ConsoleLine {
  timestamp: number
  content: string
  type: 'info' | 'error' | 'warn' | 'success'
}

const emulatorInfo = ref<EmulatorInfo | null>(null)
const isLoading = ref(false)
const consoleRunning = ref(false)

// Toast notifications
const { success, error, info } = useToast()
const consoleLines = ref<ConsoleLine[]>([])
const consoleContainer = ref<HTMLDivElement | null>(null)
const consoleOutput = ref<HTMLDivElement | null>(null)
let consoleInterval: NodeJS.Timeout | null = null

const loadEmulatorInfo = async () => {
  try {
    const response = await axios.get('/user-api/emulator/status')

    if (response.data.success) {
      const data = response.data.data
      emulatorInfo.value = {
        versaoEmu: data.version || 'Arcturus Morningstar',
        versaoPlugin: data.plugin_version || '2.0.0',
        uptime: data.uptime || '0d 0h 0m'
      }
    } else {
      emulatorInfo.value = {
        versaoEmu: 'N/A',
        versaoPlugin: 'N/A',
        uptime: 'N/A'
      }
      showErrorToast('Erro ao carregar informações do emulador')
    }
  } catch (error) {
    console.error('Erro ao carregar informações do emulador:', error)
  }
}

const handleStart = async () => {
  if (isLoading.value) return

  isLoading.value = true
  try {
    const response = await axios.post('/user-api/emulator/start')

    if (response.data.success) {
      addConsoleLine('Emulador iniciado com sucesso', 'success')
      success(response.data.message || 'Emulador iniciado com sucesso!')
    } else {
      throw new Error(response.data.message || 'Erro ao iniciar emulador')
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || 'Erro desconhecido'
    addConsoleLine('Erro ao iniciar emulador: ' + errorMessage, 'error')
    error('Erro ao iniciar emulador: ' + errorMessage)
  } finally {
    isLoading.value = false
  }
}

const handleStop = async () => {
  if (isLoading.value) return

  isLoading.value = true
  try {
    const response = await axios.post('/user-api/emulator/stop')

    if (response.data.success) {
      addConsoleLine('Emulador desligado com sucesso', 'success')
      success(response.data.message || 'Emulador desligado com sucesso!')
    } else {
      throw new Error(response.data.message || 'Erro ao desligar emulador')
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || 'Erro desconhecido'
    addConsoleLine('Erro ao desligar emulador: ' + errorMessage, 'error')
    error('Erro ao desligar emulador: ' + errorMessage)
  } finally {
    isLoading.value = false
  }
}

const handleRestart = async () => {
  if (isLoading.value) return

  isLoading.value = true
  try {
    const response = await axios.post('/user-api/emulator/restart')

    if (response.data.success) {
      addConsoleLine('Emulador reiniciado com sucesso', 'success')
      success(response.data.message || 'Emulador reiniciado com sucesso!')
    } else {
      throw new Error(response.data.message || 'Erro ao reiniciar emulador')
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message || 'Erro desconhecido'
    addConsoleLine('Erro ao reiniciar emulador: ' + errorMessage, 'error')
    error('Erro ao reiniciar emulador: ' + errorMessage)
  } finally {
    isLoading.value = false
  }
}

const addConsoleLine = (content: string, type: ConsoleLine['type'] = 'info') => {
  consoleLines.value.push({
    timestamp: Date.now(),
    content,
    type
  })
  
  // Limitar a 1000 linhas para performance
  if (consoleLines.value.length > 1000) {
    consoleLines.value.shift()
  }
  
  // Auto-scroll para o final
  nextTick(() => {
    scrollToBottom()
  })
}

const scrollToBottom = () => {
  if (consoleContainer.value) {
    consoleContainer.value.scrollTop = consoleContainer.value.scrollHeight
  }
}

const formatTimestamp = (timestamp: number) => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString('pt-BR', { 
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit' 
  })
}

const getLineClass = (line: ConsoleLine) => {
  return `console-line-${line.type}`
}

const toggleConsole = () => {
  consoleRunning.value = !consoleRunning.value
  
  if (consoleRunning.value) {
    startConsole()
  } else {
    stopConsole()
  }
}

const startConsole = () => {
  // Simulação de logs em tempo real
  consoleInterval = setInterval(() => {
    const messages = [
      '[INFO] Sistema inicializado com sucesso',
      '[INFO] Carregando configurações...',
      '[INFO] Conectando ao banco de dados...',
      '[WARN] Aviso: memória alta detectada',
      '[INFO] Usuário conectado: player123',
      '[INFO] Quarto criado: room_456',
      '[ERROR] Erro ao processar comando: invalid_command',
      '[SUCCESS] Plugin carregado: custom_plugin.jar'
    ]
    
    const types: ConsoleLine['type'][] = ['info', 'warn', 'error', 'success']
    const randomMessage = messages[Math.floor(Math.random() * messages.length)]
    const randomType = types[Math.floor(Math.random() * types.length)]
    
    addConsoleLine(randomMessage, randomType)
  }, 2000)
  
  addConsoleLine('Console iniciado - aguardando logs...', 'info')
}

const stopConsole = () => {
  if (consoleInterval) {
    clearInterval(consoleInterval)
    consoleInterval = null
  }
  addConsoleLine('Console pausado', 'warn')
}

const clearConsole = () => {
  consoleLines.value = []
  addConsoleLine('Console limpo', 'info')
}

onMounted(() => {
  loadEmulatorInfo()
  // Iniciar console automaticamente
  consoleRunning.value = true
  startConsole()
})

onUnmounted(() => {
  stopConsole()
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

/* Info Card */
.info-card {
  width: 100%;
}

.card-info {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.9) 0%, rgba(118, 75, 162, 0.9) 100%);
  border-color: rgba(168, 85, 247, 0.5);
}

.info-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
}

.info-text {
  flex: 1;
}

.info-title {
  color: white;
  font-size: 24px;
  font-weight: 700;
  margin: 0 0 8px 0;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
}

.info-uptime {
  color: rgba(255, 255, 255, 0.9);
  font-size: 16px;
  margin: 0;
}

.info-icon {
  font-size: 64px;
  color: rgba(255, 255, 255, 0.3);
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

/* Controls */
.controls-container {
  display: flex;
  gap: 16px;
  justify-content: center;
  flex-wrap: wrap;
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
  position: relative;
  overflow: hidden;
}

.galaxy-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.galaxy-btn:not(:disabled):hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
}

.galaxy-btn-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(34, 197, 94, 0.4);
}

.galaxy-btn-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);
}

.galaxy-btn-info {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(59, 130, 246, 0.4);
}

.galaxy-btn-secondary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%);
  color: #a855f7;
  border: 1px solid rgba(168, 85, 247, 0.3);
}

.galaxy-btn-small {
  padding: 8px 16px;
  font-size: 14px;
}

/* Console */
.card-console {
  min-height: 500px;
  display: flex;
  flex-direction: column;
}

.console-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
  width: 100%;
}

.console-controls {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.console-container {
  flex: 1;
  background: rgba(0, 0, 0, 0.4);
  border-radius: 12px;
  padding: 16px;
  overflow-y: auto;
  max-height: 600px;
  font-family: 'Courier New', monospace;
  border: 1px solid rgba(168, 85, 247, 0.2);
}

.console-container::-webkit-scrollbar {
  width: 8px;
}

.console-container::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 10px;
}

.console-container::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 10px;
}

.console-output {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.console-line {
  display: flex;
  gap: 12px;
  padding: 4px 0;
  font-size: 13px;
  line-height: 1.5;
  word-break: break-all;
}

.console-timestamp {
  color: rgba(168, 85, 247, 0.7);
  font-weight: 600;
  min-width: 80px;
  flex-shrink: 0;
}

.console-content {
  color: rgba(255, 255, 255, 0.9);
  flex: 1;
}

.console-line-info .console-content {
  color: rgba(255, 255, 255, 0.8);
}

.console-line-success .console-content {
  color: #22c55e;
}

.console-line-warn .console-content {
  color: #f59e0b;
}

.console-line-error .console-content {
  color: #ef4444;
}

.console-empty {
  text-align: center;
  padding: 40px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.console-empty i {
  font-size: 48px;
  margin-bottom: 16px;
  display: block;
  color: rgba(168, 85, 247, 0.5);
}

.console-empty p {
  margin: 0;
  font-size: 14px;
}

/* Responsividade */
@media (max-width: 768px) {
  .controls-container {
    flex-direction: column;
  }

  .galaxy-btn {
    width: 100%;
    justify-content: center;
  }

  .console-header {
    flex-direction: row;
    justify-content: space-between;
  }

  .console-controls {
    margin-left: auto;
    flex-shrink: 0;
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

