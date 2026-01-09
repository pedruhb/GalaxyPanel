<template>
  <div class="dashboard-galaxy">
    <!-- Galaxy Modal -->
    <GalaxyModal
      :is-open="modal.isOpen"
      :title="modal.title"
      :message="modal.message"
      :type="modal.type"
      :show-cancel="modal.showCancel"
      @close="closeModal"
      @confirm="handleModalConfirm"
      @cancel="closeModal"
    />
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-code mr-2"></i>
        API & Documentação
      </h1>
      <p class="dashboard-subtitle">Gerencie sua chave de API e consulte a documentação completa</p>
    </div>


    <!-- Chave API -->
    <div class="action-card mb-4">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-key"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Sua Chave API</h3>
          <p class="action-description">Use esta chave para autenticar suas requisições à API. Mantenha-a segura e não compartilhe.</p>
        </div>
      </div>
      <div class="action-content">
      <div class="api-key-container">
        <div class="api-key-display">
          <code class="api-key-value">{{ showApiKey ? apiKey : maskedApiKey }}</code>
          <button @click="toggleApiKey" class="btn btn-secondary btn-sm">
            <i :class="showApiKey ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
            {{ showApiKey ? 'Ocultar' : 'Revelar' }}
          </button>
          <button @click="copyApiKey" class="btn btn-secondary btn-sm">
            <i class="fas fa-copy"></i> Copiar
          </button>
          <button @click="regenerateKey" class="btn btn-warning btn-sm">
            <i class="fas fa-sync"></i> Regenerar
          </button>
        </div>
        <div class="api-key-warning">
          <i class="fas fa-exclamation-triangle"></i>
          <span>Atenção: Ao regenerar, a chave anterior será invalidada.</span>
        </div>
      </div>
      </div>
    </div>

    <!-- Autenticação -->
    <div class="action-card mb-4">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-shield-alt"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Autenticação</h3>
          <p class="action-description">Todas as requisições devem incluir sua chave API no header</p>
        </div>
      </div>
      <div class="action-content">
      <div class="code-block">
        <div class="code-header">
          <span class="code-label">Header</span>
          <button @click="copyCode('auth')" class="btn-copy">
            <i class="fas fa-copy"></i> Copiar
          </button>
        </div>
        <pre><code>Authorization: Bearer {{ showApiKey ? apiKey : maskedApiKey }}</code></pre>
      </div>
      <div class="code-block">
        <div class="code-header">
          <span class="code-label">Exemplo cURL</span>
          <button @click="copyCode('curl')" class="btn-copy">
            <i class="fas fa-copy"></i> Copiar
          </button>
        </div>
        <pre><code>curl -X GET "https://api.galaxyservers.com/badges" \
  -H "Authorization: Bearer {{ showApiKey ? apiKey : maskedApiKey }}"</code></pre>
      </div>
      </div>
    </div>

    <!-- Endpoints -->
    <div class="action-card mb-4">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-plug"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Endpoints Disponíveis</h3>
          <p class="action-description">Documentação completa de todos os endpoints da API</p>
        </div>
      </div>
      <div class="action-content">

      <!-- Filtros de Endpoints -->
      <div class="endpoints-filters">
        <div class="filter-group">
          <label class="filter-label">
            <i class="fas fa-search"></i> Buscar
          </label>
          <input
            type="text"
            v-model="endpointFilter"
            class="filter-input"
            placeholder="Buscar endpoint..."
          >
        </div>
        <div class="filter-group">
          <label class="filter-label">
            <i class="fas fa-filter"></i> Método
          </label>
          <select v-model="methodFilter" class="filter-select">
            <option value="">Todos</option>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="DELETE">DELETE</option>
          </select>
        </div>
      </div>

      <!-- Lista de Endpoints -->
      <div class="endpoints-list">
        <div
          v-for="endpoint in filteredEndpoints"
          :key="endpoint.path"
          class="endpoint-card"
        >
          <div class="endpoint-header">
            <div class="endpoint-method">
              <span :class="getMethodClass(endpoint.method)">{{ endpoint.method }}</span>
              <code class="endpoint-path">{{ endpoint.path }}</code>
            </div>
            <button
              @click="toggleEndpoint(endpoint.path)"
              class="btn-toggle"
              :class="{ 'expanded': expandedEndpoints[endpoint.path] }"
            >
              <i class="fas fa-chevron-down"></i>
            </button>
          </div>
          <p class="endpoint-description">{{ endpoint.description }}</p>

          <div v-if="expandedEndpoints[endpoint.path]" class="endpoint-details">
            <!-- Parâmetros -->
            <div v-if="endpoint.parameters && endpoint.parameters.length > 0" class="endpoint-section">
              <h4 class="endpoint-section-title">
                <i class="fas fa-list-ul mr-2"></i>
                Parâmetros
              </h4>
              <div class="parameters-table">
                <table class="details-table">
                  <thead>
                    <tr>
                      <th>Nome</th>
                      <th>Tipo</th>
                      <th>Obrigatório</th>
                      <th>Descrição</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="param in endpoint.parameters" :key="param.name">
                      <td><code>{{ param.name }}</code></td>
                      <td><span class="type-badge">{{ param.type }}</span></td>
                      <td>
                        <span v-if="param.required" class="badge badge-danger">Sim</span>
                        <span v-else class="badge badge-secondary">Não</span>
                      </td>
                      <td>{{ param.description }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Exemplo de Requisição -->
            <div class="endpoint-section">
              <h4 class="endpoint-section-title">
                <i class="fas fa-code mr-2"></i>
                Exemplo de Requisição
              </h4>
              <div class="code-block">
                <div class="code-header">
                  <span class="code-label">{{ endpoint.method }}</span>
                  <button @click="copyCode(endpoint.path)" class="btn-copy">
                    <i class="fas fa-copy"></i> Copiar
                  </button>
                </div>
                <pre><code>{{ getRequestExample(endpoint) }}</code></pre>
              </div>
            </div>

            <!-- Exemplo de Resposta -->
            <div class="endpoint-section">
              <h4 class="endpoint-section-title">
                <i class="fas fa-reply mr-2"></i>
                Exemplo de Resposta
              </h4>
              <div class="code-block">
                <div class="code-header">
                  <span class="code-label">JSON</span>
                  <button @click="copyCode(endpoint.path + '_response')" class="btn-copy">
                    <i class="fas fa-copy"></i> Copiar
                  </button>
                </div>
                <pre><code>{{ JSON.stringify(endpoint.exampleResponse, null, 2) }}</code></pre>
              </div>
            </div>

            <!-- Códigos de Resposta -->
            <div class="endpoint-section">
              <h4 class="endpoint-section-title">
                <i class="fas fa-info-circle mr-2"></i>
                Códigos de Resposta
              </h4>
              <div class="response-codes">
                <div
                  v-for="code in endpoint.responseCodes"
                  :key="code.code"
                  class="response-code-item"
                >
                  <span :class="getStatusCodeClass(code.code)">{{ code.code }}</span>
                  <span class="response-description">{{ code.description }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>

    <!-- Rate Limits -->
    <div class="action-card">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-tachometer-alt"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Limites de Taxa</h3>
          <p class="action-description">Informações sobre os limites de requisições da API</p>
        </div>
      </div>
      <div class="action-content">
      <div class="rate-limits-info">
        <div class="rate-limit-item">
          <div class="rate-limit-icon">
            <i class="fas fa-clock"></i>
          </div>
          <div>
            <strong>100 requisições</strong>
            <p>Por minuto por chave API</p>
          </div>
        </div>
        <div class="rate-limit-item">
          <div class="rate-limit-icon">
            <i class="fas fa-calendar-day"></i>
          </div>
          <div>
            <strong>10.000 requisições</strong>
            <p>Por dia por chave API</p>
          </div>
        </div>
      </div>
      <div class="rate-limit-warning">
        <i class="fas fa-exclamation-triangle"></i>
        <span>Exceder os limites resultará em erro 429 (Too Many Requests). Use cache quando possível.</span>
      </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useToast } from '@/composables/useToast'
import GalaxyModal from '@/components/GalaxyModal.vue'
import axios from 'axios'

interface Parameter {
  name: string
  type: string
  required: boolean
  description: string
}

interface ResponseCode {
  code: number
  description: string
}

interface Endpoint {
  method: string
  path: string
  description: string
  parameters?: Parameter[]
  exampleResponse: any
  responseCodes: ResponseCode[]
}

interface ApiKeyData {
  id: number
  name: string
  api_key: string
  permissions: string[]
  is_active: boolean
  last_used_at?: string
  expires_at?: string
  created_at: string
  updated_at: string
}

const apiKey = ref('')
const showApiKey = ref(false)
const loading = ref(false)
const { success, error } = useToast()
const endpointFilter = ref('')
const methodFilter = ref('')
const expandedEndpoints = ref<Record<string, boolean>>({})

// Modal state
const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false
})

let onConfirmCallback: (() => void) | null = null

const maskedApiKey = computed(() => {
  if (!apiKey.value) return ''
  const parts = apiKey.value.split('_')
  if (parts.length >= 3) {
    return `${parts[0]}_${parts[1]}_${'•'.repeat(parts[2]?.length || 9)}`
  }
  return '•'.repeat(apiKey.value.length)
})

const toggleApiKey = () => {
  showApiKey.value = !showApiKey.value
}

const copyApiKey = () => {
  navigator.clipboard.writeText(apiKey.value)
  success('Chave API copiada para a área de transferência!')
}

const copyCode = (key: string) => {
  success('Código copiado para a área de transferência!')
}

const loadApiKey = async () => {
  try {
    loading.value = true
    const response = await axios.get('/api-key')
    if (response.data.success) {
      apiKey.value = response.data.data.api_key
    }
  } catch (err) {
    error('Erro ao carregar chave API')
    console.error('Erro ao carregar API key:', err)
  } finally {
    loading.value = false
  }
}

const regenerateKey = () => {
  showModal(
    'Confirmar Regeneração',
    'Tem certeza que deseja regenerar a chave API? A chave atual será invalidada imediatamente e você precisará atualizar todas as suas integrações.',
    'confirm',
    true,
    async () => {
      try {
        loading.value = true
        const response = await axios.post('/api-key/regenerate')

        if (response.data.success) {
          apiKey.value = response.data.data.api_key
          success('Chave API regenerada com sucesso!')
          if (response.data.data.warning) {
            setTimeout(() => {
              error(response.data.data.warning)
            }, 1000)
          }
        }
      } catch (err) {
        error('Erro ao regenerar chave API')
        console.error('Erro ao regenerar API key:', err)
      } finally {
        loading.value = false
      }
    }
  )
}

onMounted(() => {
  loadApiKey()
})

const showModal = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' | 'confirm' = 'info', showCancel = false, onConfirm: (() => void) | null = null) => {
  modal.value = {
    isOpen: true,
    title,
    message,
    type,
    showCancel
  }
  onConfirmCallback = onConfirm
}

const closeModal = () => {
  modal.value.isOpen = false
  onConfirmCallback = null
}

const handleModalConfirm = () => {
  if (onConfirmCallback) {
    onConfirmCallback()
  }
  closeModal()
}

const endpoints = ref<Endpoint[]>([
  // Emblemas
  {
    method: 'GET',
    path: '/badges',
    description: 'Listar todos os emblemas disponíveis no seu hotel',
    parameters: [
      { name: 'page', type: 'integer', required: false, description: 'Número da página (padrão: 1)' },
      { name: 'limit', type: 'integer', required: false, description: 'Itens por página (padrão: 50, máximo: 100)' },
      { name: 'category', type: 'string', required: false, description: 'Filtrar por categoria de emblemas' }
    ],
    exampleResponse: {
      success: true,
      data: [
        {
          id: 'ACH_Welcome',
          name: 'Bem-vindo',
          description: 'Primeiro acesso ao hotel',
          image: '/badges/ACH_Welcome.gif',
          enabled: true,
          category: 'social'
        }
      ],
      pagination: {
        page: 1,
        limit: 50,
        total: 150,
        pages: 3
      }
    },
    responseCodes: [
      { code: 200, description: 'Sucesso' },
      { code: 401, description: 'Não autorizado' },
      { code: 429, description: 'Limite de taxa excedido' }
    ]
  },
  {
    method: 'POST',
    path: '/badges',
    description: 'Criar um novo emblema no seu hotel',
    parameters: [
      { name: 'code', type: 'string', required: true, description: 'Código único do emblema' },
      { name: 'name', type: 'string', required: true, description: 'Nome do emblema' },
      { name: 'description', type: 'string', required: false, description: 'Descrição do emblema' },
      { name: 'image', type: 'file', required: true, description: 'Imagem GIF do emblema (máx. 100KB)' },
      { name: 'enabled', type: 'boolean', required: false, description: 'Se o emblema está habilitado' }
    ],
    exampleResponse: {
      success: true,
      data: {
        id: 'ACH_NewBadge',
        name: 'Novo Emblema',
        description: 'Descrição do emblema',
        image: '/badges/ACH_NewBadge.gif',
        enabled: true,
        created_at: '2024-01-20T15:30:00Z'
      }
    },
    responseCodes: [
      { code: 201, description: 'Criado com sucesso' },
      { code: 400, description: 'Dados inválidos' },
      { code: 401, description: 'Não autorizado' },
      { code: 409, description: 'Código já existe' }
    ]
  },
  {
    method: 'PUT',
    path: '/api/badges/{id}',
    description: 'Editar um emblema existente',
    parameters: [
      { name: 'id', type: 'string', required: true, description: 'Código do emblema (path parameter)' },
      { name: 'name', type: 'string', required: false, description: 'Novo nome do emblema' },
      { name: 'description', type: 'string', required: false, description: 'Nova descrição do emblema' },
      { name: 'image', type: 'file', required: false, description: 'Nova imagem GIF do emblema' },
      { name: 'enabled', type: 'boolean', required: false, description: 'Se o emblema está habilitado' }
    ],
    exampleResponse: {
      success: true,
      data: {
        id: 'ACH_Welcome',
        name: 'Bem-vindo Atualizado',
        description: 'Primeiro acesso ao hotel',
        image: '/badges/ACH_Welcome.gif',
        enabled: true,
        updated_at: '2024-01-20T16:00:00Z'
      }
    },
    responseCodes: [
      { code: 200, description: 'Atualizado com sucesso' },
      { code: 400, description: 'Dados inválidos' },
      { code: 401, description: 'Não autorizado' },
      { code: 404, description: 'Emblema não encontrado' }
    ]
  },
  {
    method: 'DELETE',
    path: '/api/badges/{id}',
    description: 'Excluir um emblema',
    parameters: [
      { name: 'id', type: 'string', required: true, description: 'Código do emblema (path parameter)' }
    ],
    exampleResponse: {
      success: true,
      message: 'Emblema excluído com sucesso'
    },
    responseCodes: [
      { code: 200, description: 'Excluído com sucesso' },
      { code: 401, description: 'Não autorizado' },
      { code: 404, description: 'Emblema não encontrado' }
    ]
  },

  // Emulador
  {
    method: 'POST',
    path: '/emulator/start',
    description: 'Iniciar o emulador do seu hotel',
    exampleResponse: {
      success: true,
      message: 'Emulador iniciado com sucesso',
      data: {
        status: 'starting',
        estimated_time: 30
      }
    },
    responseCodes: [
      { code: 200, description: 'Emulador iniciado' },
      { code: 400, description: 'Emulador já está rodando' },
      { code: 401, description: 'Não autorizado' },
      { code: 503, description: 'Serviço indisponível' }
    ]
  },
  {
    method: 'POST',
    path: '/emulator/stop',
    description: 'Parar o emulador do seu hotel',
    exampleResponse: {
      success: true,
      message: 'Emulador parado com sucesso',
      data: {
        status: 'stopping',
        estimated_time: 10
      }
    },
    responseCodes: [
      { code: 200, description: 'Emulador parado' },
      { code: 400, description: 'Emulador já está parado' },
      { code: 401, description: 'Não autorizado' }
    ]
  },
  {
    method: 'POST',
    path: '/emulator/restart',
    description: 'Reiniciar o emulador do seu hotel',
    exampleResponse: {
      success: true,
      message: 'Emulador reiniciado com sucesso',
      data: {
        status: 'restarting',
        estimated_time: 45
      }
    },
    responseCodes: [
      { code: 200, description: 'Emulador reiniciado' },
      { code: 401, description: 'Não autorizado' },
      { code: 503, description: 'Serviço indisponível' }
    ]
  }
])

const filteredEndpoints = computed(() => {
  let result = [...endpoints.value]

  if (endpointFilter.value) {
    const filter = endpointFilter.value.toLowerCase()
    result = result.filter(e =>
      e.path.toLowerCase().includes(filter) ||
      e.description.toLowerCase().includes(filter)
    )
  }

  if (methodFilter.value) {
    result = result.filter(e => e.method === methodFilter.value)
  }

  return result
})

const getMethodClass = (method: string) => {
  const classes: Record<string, string> = {
    GET: 'method-get',
    POST: 'method-post',
    PUT: 'method-put',
    DELETE: 'method-delete'
  }
  return `method ${classes[method] || 'method-get'}`
}

const getStatusCodeClass = (code: number) => {
  if (code >= 200 && code < 300) return 'status-code status-success'
  if (code >= 400 && code < 500) return 'status-code status-error'
  if (code >= 500) return 'status-code status-server-error'
  return 'status-code'
}

const toggleEndpoint = (path: string) => {
  // Primeiro, feche todos os outros accordions
  const currentState = expandedEndpoints.value[path] || false
  expandedEndpoints.value = {} // Fecha todos
  if (!currentState) {
    expandedEndpoints.value[path] = true // Abre apenas o clicado
  }
}

const getRequestExample = (endpoint: Endpoint) => {
  const baseUrl = 'https://api.galaxyservers.com'
  const key = showApiKey.value ? apiKey.value : maskedApiKey.value
  let example = `curl -X ${endpoint.method} "${baseUrl}${endpoint.path}" \\\n  -H "Authorization: Bearer ${key}"`

  if (endpoint.method === 'POST' || endpoint.method === 'PUT') {
    example += ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(getExampleBody(endpoint), null, 2)}'`
  }

  return example
}

const getExampleBody = (endpoint: Endpoint) => {
  const body: Record<string, any> = {}
  if (endpoint.parameters) {
    endpoint.parameters.forEach(param => {
      if (param.name !== 'id' && param.required) {
        if (param.type === 'string') {
          body[param.name] = 'exemplo'
        } else if (param.type === 'integer') {
          body[param.name] = 1
        } else if (param.type === 'boolean') {
          body[param.name] = true
        }
      }
    })
  }
  return body
}

</script>

<style scoped>
/* Galaxy Card Components */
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
  margin-bottom: 24px;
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

/* Existing styles */
.galaxy-card {
  margin-bottom: 24px;
}

.section-title {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
}

.section-description {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin-bottom: 20px;
}

.api-key-container {
  margin-top: 20px;
}

.api-key-display {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 12px;
}

.api-key-value {
  flex: 1;
  background: rgba(0, 0, 0, 0.3);
  padding: 12px;
  border-radius: 6px;
  color: #86efac;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 14px;
  word-break: break-all;
}

.api-key-warning {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(245, 158, 11, 0.9);
  font-size: 13px;
  padding: 12px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 8px;
}

.code-block {
  background: rgba(20, 20, 40, 0.9);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 16px;
}

.code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: rgba(168, 85, 247, 0.1);
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.code-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
}

.btn-copy {
  background: rgba(168, 85, 247, 0.2);
  border: 1px solid rgba(168, 85, 247, 0.3);
  color: white;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-copy:hover {
  background: rgba(168, 85, 247, 0.3);
}

.code-block pre {
  margin: 0;
  padding: 16px;
  overflow-x: auto;
}

.code-block code {
  color: #86efac;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 13px;
  line-height: 1.6;
}

.endpoints-filters {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 16px;
  margin-bottom: 24px;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.filter-input,
.filter-select {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 10px 14px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
}

.filter-input:focus,
.filter-select:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.filter-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.endpoints-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.endpoint-card {
  background: rgba(20, 20, 40, 0.6);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
  padding: 20px;
  transition: all 0.3s ease;
}

.endpoint-card:hover {
  border-color: rgba(168, 85, 247, 0.4);
  background: rgba(20, 20, 40, 0.8);
}

.endpoint-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.endpoint-method {
  display: flex;
  align-items: center;
  gap: 12px;
}

.method {
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  min-width: 60px;
  text-align: center;
}

.method-get {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
}

.method-post {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
}

.method-put {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.method-delete {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

.endpoint-path {
  color: #86efac;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 14px;
  background: rgba(0, 0, 0, 0.3);
  padding: 6px 12px;
  border-radius: 6px;
}

.endpoint-description {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  margin: 0;
}

.btn-toggle {
  background: rgba(168, 85, 247, 0.2);
  border: 1px solid rgba(168, 85, 247, 0.3);
  color: white;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.btn-toggle:hover {
  background: rgba(168, 85, 247, 0.3);
}

.btn-toggle.expanded i {
  transform: rotate(180deg);
}

.endpoint-details {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.endpoint-section {
  margin-bottom: 24px;
}

.endpoint-section:last-child {
  margin-bottom: 0;
}

.endpoint-section-title {
  color: white;
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
}

.parameters-table {
  overflow-x: auto;
}

.details-table {
  width: 100%;
  border-collapse: collapse;
  color: white;
}

.details-table thead {
  background: rgba(168, 85, 247, 0.2);
}

.details-table thead th {
  padding: 12px;
  text-align: left;
  font-weight: 600;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 2px solid rgba(168, 85, 247, 0.3);
}

.details-table tbody td {
  padding: 12px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  font-size: 13px;
}

.details-table tbody tr:hover {
  background: rgba(168, 85, 247, 0.1);
}

.details-table code {
  background: rgba(0, 0, 0, 0.3);
  padding: 4px 8px;
  border-radius: 4px;
  color: #86efac;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 12px;
}

.type-badge {
  background: rgba(168, 85, 247, 0.2);
  color: #a855f7;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
}

.response-codes {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.response-code-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  background: rgba(20, 20, 40, 0.5);
  border-radius: 6px;
}

.status-code {
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  min-width: 50px;
  text-align: center;
}

.status-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
}

.status-error {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
}

.status-server-error {
  background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
  color: white;
}

.response-description {
  color: rgba(255, 255, 255, 0.8);
  font-size: 13px;
}

.whmcs-info {
  margin-top: 20px;
}

.whmcs-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: rgba(20, 20, 40, 0.6);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
  margin-bottom: 20px;
}

.whmcs-item i {
  font-size: 32px;
  color: #a855f7;
}

.whmcs-item > div {
  flex: 1;
}

.whmcs-item strong {
  color: white;
  font-size: 16px;
  display: block;
  margin-bottom: 4px;
}

.whmcs-item p {
  color: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  margin: 0;
}

.whmcs-docs {
  background: rgba(20, 20, 40, 0.6);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
  padding: 20px;
}

.whmcs-docs h4 {
  color: white;
  font-size: 16px;
  margin-bottom: 12px;
}

.whmcs-docs ol {
  color: rgba(255, 255, 255, 0.8);
  padding-left: 20px;
  line-height: 1.8;
}

.whmcs-docs code {
  background: rgba(0, 0, 0, 0.3);
  padding: 2px 6px;
  border-radius: 4px;
  color: #86efac;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 12px;
}

.rate-limits-info {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.rate-limit-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: rgba(20, 20, 40, 0.6);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
}

.rate-limit-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #a855f7 0%, #9333ea 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
}

.rate-limit-item strong {
  color: white;
  font-size: 18px;
  display: block;
  margin-bottom: 4px;
}

.rate-limit-item p {
  color: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  margin: 0;
}

.rate-limit-warning {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(245, 158, 11, 0.9);
  font-size: 13px;
  padding: 12px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 8px;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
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

.btn-primary i {
  color: white !important;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
}

.btn-warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
}

.btn-warning:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(245, 158, 11, 0.4);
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

.badge {
  display: inline-block;
  padding: 4px 8px;
  font-size: 11px;
  font-weight: 600;
  border-radius: 4px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
}

.badge-secondary {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
}

@media (max-width: 1024px) {
  .endpoints-filters {
    grid-template-columns: 1fr;
  }
  
  .rate-limits-info {
    grid-template-columns: 1fr;
  }
  
  .whmcs-item {
    flex-direction: column;
    text-align: center;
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

.action-content {
  border-top: 1px solid rgba(168, 85, 247, 0.2);
  padding-top: 20px;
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
</style>
