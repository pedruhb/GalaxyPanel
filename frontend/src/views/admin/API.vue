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
      <p class="dashboard-subtitle">Gerencie suas chaves de API e consulte a documentação completa</p>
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
          <span>Atenção: Ao regenerar, a chave anterior será invalidada imediatamente.</span>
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
        <pre><code>curl -X GET "https://api.galaxyservers.com.br/servers" \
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
              @click="toggleEndpoint(endpoint.method, endpoint.path)"
              class="btn-toggle"
              :class="{ 'expanded': expandedEndpoints[`${endpoint.method}_${endpoint.path}`] }"
            >
              <i class="fas fa-chevron-down"></i>
            </button>
          </div>
          <p class="endpoint-description">{{ endpoint.description }}</p>

          <div v-if="expandedEndpoints[`${endpoint.method}_${endpoint.path}`]" class="endpoint-details">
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

    <!-- Integração WHMCS -->
    <div class="action-card mb-4">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-puzzle-piece"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Integração WHMCS</h3>
          <p class="action-description">Módulo para integração com WHMCS disponível para download</p>
        </div>
      </div>
      <div class="action-content">
      <div class="whmcs-info">
        <div class="whmcs-item">
          <i class="fas fa-download"></i>
          <div>
            <strong>Módulo WHMCS</strong>
            <p>Versão 1.0.0 - Compatível com WHMCS 8.x</p>
          </div>
          <button class="btn btn-primary">
            <i class="fas fa-download mr-2"></i>
            Download
          </button>
        </div>
        <div class="whmcs-docs">
          <h4>Instalação:</h4>
          <ol>
            <li>Extraia o arquivo ZIP no diretório <code>/modules/servers/</code> do WHMCS</li>
            <li>Acesse Setup → Products/Services → Servers</li>
            <li>Clique em "Create a New Server"</li>
            <li>Selecione "GalaxyPanel" como tipo de servidor</li>
            <li>Configure a URL da API e sua chave API</li>
          </ol>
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
import axios from 'axios'
import GalaxyModal from '@/components/GalaxyModal.vue'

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

const apiKey = ref('galaxy_api_key_123456789')
const showApiKey = ref(false)
// Toast notifications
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

const endpoints = ref<Endpoint[]>([
  {
    method: 'GET',
    path: '/servers',
    description: 'Lista todos os servidores hospedados no sistema',
    parameters: [
      { name: 'page', type: 'integer', required: false, description: 'Número da página (padrão: 1)' },
      { name: 'limit', type: 'integer', required: false, description: 'Itens por página (padrão: 10, máx: 100)' },
      { name: 'status', type: 'string', required: false, description: 'Filtrar por status (ativo, suspenso)' },
      { name: 'owner', type: 'string', required: false, description: 'Filtrar por dono (admin, reseller)' }
    ],
    exampleResponse: {
      success: true,
      data: [
        {
          id: 1,
          usuario: 'galaxy_admin',
          hotel_url: 'hotel1.galaxyservers.com',
          status: 'ativo',
          dono_tipo: 'admin'
        }
      ],
      pagination: {
        page: 1,
        limit: 10,
        total: 50,
        totalPages: 5
      }
    },
    responseCodes: [
      { code: 200, description: 'Requisição bem-sucedida' },
      { code: 401, description: 'Chave API inválida ou ausente' },
      { code: 429, description: 'Limite de requisições excedido' }
    ]
  },
  {
    method: 'POST',
    path: '/servers',
    description: 'Cria um novo servidor no sistema',
    parameters: [
      { name: 'usuario', type: 'string', required: true, description: 'Nome de usuário do servidor' },
      { name: 'senha', type: 'string', required: true, description: 'Senha do servidor' },
      { name: 'email', type: 'string', required: true, description: 'Email do cliente' },
      { name: 'nome', type: 'string', required: true, description: 'Nome do hotel' },
      { name: 'url', type: 'string', required: true, description: 'URL do hotel' },
      { name: 'plano_id', type: 'integer', required: true, description: 'ID do plano' },
      { name: 'dono_tipo', type: 'string', required: true, description: 'Tipo de dono (admin, reseller)' },
      { name: 'reseller_id', type: 'integer', required: false, description: 'ID do revendedor (se dono_tipo = reseller)' }
    ],
    exampleResponse: {
      success: true,
      data: {
        id: 123,
        usuario: 'galaxy_admin',
        hotel_url: 'hotel1.galaxyservers.com',
        status: 'ativo',
        created_at: '2025-11-23T10:30:00Z'
      }
    },
    responseCodes: [
      { code: 201, description: 'Servidor criado com sucesso' },
      { code: 400, description: 'Dados inválidos ou faltando' },
      { code: 401, description: 'Chave API inválida ou ausente' },
      { code: 409, description: 'Servidor já existe' }
    ]
  },
  {
    method: 'GET',
    path: '/servers/{id}',
    description: 'Obtém detalhes de um servidor específico',
    parameters: [
      { name: 'id', type: 'integer', required: true, description: 'ID do servidor (path parameter)' }
    ],
    exampleResponse: {
      success: true,
      data: {
        id: 1,
        usuario: 'galaxy_admin',
        cliente_email: 'cliente@email.com',
        hotel_url: 'hotel1.galaxyservers.com',
        porta_tcp: 30001,
        porta_mus: 30002,
        porta_nitro: 30003,
        bloqueado: false,
        dono_tipo: 'admin',
        created_at: '2025-11-23T10:30:00Z'
      }
    },
    responseCodes: [
      { code: 200, description: 'Requisição bem-sucedida' },
      { code: 404, description: 'Servidor não encontrado' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'PUT',
    path: '/servers/{id}',
    description: 'Atualiza um servidor',
    parameters: [
      { name: 'id', type: 'integer', required: true, description: 'ID do servidor (path parameter)' },
      { name: 'usuario', type: 'string', required: false, description: 'Nome de usuário do servidor' },
      { name: 'senha', type: 'string', required: false, description: 'Senha do servidor' },
      { name: 'email', type: 'string', required: false, description: 'Email do cliente' },
      { name: 'nome', type: 'string', required: false, description: 'Nome do hotel' },
      { name: 'url', type: 'string', required: false, description: 'URL do hotel' },
      { name: 'plano_id', type: 'integer', required: false, description: 'ID do plano' }
    ],
    exampleResponse: {
      success: true,
      message: 'Servidor atualizado com sucesso',
      data: {
        id: 1,
        usuario: 'galaxy_admin_updated',
        hotel_url: 'hotel1-updated.galaxyservers.com'
      }
    },
    responseCodes: [
      { code: 200, description: 'Servidor atualizado com sucesso' },
      { code: 404, description: 'Servidor não encontrado' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'PATCH',
    path: '/servers/{id}/status',
    description: 'Suspende ou reativa um servidor',
    parameters: [
      { name: 'id', type: 'integer', required: true, description: 'ID do servidor (path parameter)' },
      { name: 'status', type: 'string', required: true, description: 'Novo status (ativo, suspenso)' }
    ],
    exampleResponse: {
      success: true,
      message: 'Status do servidor atualizado',
      data: {
        id: 1,
        status: 'suspenso'
      }
    },
    responseCodes: [
      { code: 200, description: 'Status atualizado com sucesso' },
      { code: 404, description: 'Servidor não encontrado' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'PATCH',
    path: '/servers/{id}/domain',
    description: 'Altera o domínio do servidor',
    parameters: [
      { name: 'id', type: 'integer', required: true, description: 'ID do servidor (path parameter)' },
      { name: 'new_domain', type: 'string', required: true, description: 'Novo domínio do hotel' }
    ],
    exampleResponse: {
      success: true,
      message: 'Domínio alterado com sucesso',
      data: {
        id: 1,
        hotel_url: 'novohotel.galaxyservers.com'
      }
    },
    responseCodes: [
      { code: 200, description: 'Domínio alterado com sucesso' },
      { code: 404, description: 'Servidor não encontrado' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'DELETE',
    path: '/servers/{id}',
    description: 'Remove um servidor do sistema',
    parameters: [
      { name: 'id', type: 'integer', required: true, description: 'ID do servidor (path parameter)' }
    ],
    exampleResponse: {
      success: true,
      message: 'Servidor removido com sucesso'
    },
    responseCodes: [
      { code: 200, description: 'Servidor removido com sucesso' },
      { code: 404, description: 'Servidor não encontrado' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'GET',
    path: '/plans',
    description: 'Lista todos os planos de servidores disponíveis',
    parameters: [
      { name: 'active_only', type: 'boolean', required: false, description: 'Mostrar apenas planos ativos' }
    ],
    exampleResponse: {
      success: true,
      data: [
        {
          id: 1,
          nome: 'Galaxy Basic',
          disk_space: 1024,
          emulator_ram: 2048,
          price: 29.99,
          status: 'ativo',
          is_active: true
        }
      ]
    },
    responseCodes: [
      { code: 200, description: 'Requisição bem-sucedida' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'POST',
    path: '/plans',
    description: 'Cria um novo plano',
    parameters: [
      { name: 'nome', type: 'string', required: true, description: 'Nome do plano' },
      { name: 'disk_space', type: 'integer', required: true, description: 'Espaço em disco (MB)' },
      { name: 'emulator_ram', type: 'integer', required: true, description: 'Memória RAM do emulador (MB)' },
      { name: 'price', type: 'number', required: true, description: 'Preço do plano' },
      { name: 'description', type: 'string', required: false, description: 'Descrição do plano' }
    ],
    exampleResponse: {
      success: true,
      data: {
        id: 1,
        nome: 'Galaxy Basic',
        disk_space: 1024,
        emulator_ram: 2048,
        price: 29.99,
        status: 'ativo',
        created_at: '2025-11-23T10:30:00Z'
      }
    },
    responseCodes: [
      { code: 201, description: 'Plano criado com sucesso' },
      { code: 400, description: 'Dados inválidos' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'GET',
    path: '/resellers/accounts',
    description: 'Lista todas as contas de revendedores',
    parameters: [
      { name: 'page', type: 'integer', required: false, description: 'Número da página' },
      { name: 'limit', type: 'integer', required: false, description: 'Itens por página' }
    ],
    exampleResponse: {
      success: true,
      data: [
        {
          id: 1,
          username: 'revendedor1',
          email: 'rev1@email.com',
          used_hotels: 5,
          used_disk_space: 5120,
          is_active: true
        }
      ],
      pagination: {
        page: 1,
        limit: 50,
        total: 25,
        totalPages: 1
      }
    },
    responseCodes: [
      { code: 200, description: 'Requisição bem-sucedida' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'GET',
    path: '/messages',
    description: 'Lista todas as mensagens do sistema',
    parameters: [
      { name: 'page', type: 'integer', required: false, description: 'Número da página' },
      { name: 'limit', type: 'integer', required: false, description: 'Itens por página' },
      { name: 'active_only', type: 'boolean', required: false, description: 'Mostrar apenas mensagens ativas' }
    ],
    exampleResponse: {
      success: true,
      data: [
        {
          id: 1,
          title: 'Manutenção Programada',
          content: 'O sistema passará por manutenção amanhã às 2h',
          type: 'warning',
          is_active: true,
          created_at: '2025-11-23T10:30:00Z'
        }
      ]
    },
    responseCodes: [
      { code: 200, description: 'Requisição bem-sucedida' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'POST',
    path: '/messages',
    description: 'Cria uma nova mensagem no sistema',
    parameters: [
      { name: 'title', type: 'string', required: true, description: 'Título da mensagem' },
      { name: 'content', type: 'string', required: true, description: 'Conteúdo da mensagem' },
      { name: 'type', type: 'string', required: true, description: 'Tipo (info, warning, success, danger)' }
    ],
    exampleResponse: {
      success: true,
      data: {
        id: 1,
        title: 'Nova Atualização Disponível',
        content: 'Uma nova versão do painel foi lançada',
        type: 'info',
        is_active: true,
        created_at: '2025-11-23T10:30:00Z'
      }
    },
    responseCodes: [
      { code: 201, description: 'Mensagem criada com sucesso' },
      { code: 400, description: 'Dados inválidos' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'GET',
    path: '/admin/stats',
    description: 'Obtém estatísticas gerais do sistema',
    exampleResponse: {
      success: true,
      data: {
        servidores_ativos: 150,
        servidores_suspensos: 5,
        revendas_ativas: 25,
        emblemas_hospedados: 500,
        uso_cpu: 72,
        uso_ram: 64,
        uptime: '7d 14h 32m'
      }
    },
    responseCodes: [
      { code: 200, description: 'Requisição bem-sucedida' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'GET',
    path: '/admin/recent-hotels',
    description: 'Lista os hotéis criados recentemente',
    parameters: [
      { name: 'limit', type: 'integer', required: false, description: 'Número máximo de resultados (padrão: 5)' }
    ],
    exampleResponse: {
      success: true,
      data: [
        {
          id: 1,
          usuario: 'admin',
          hotel_nome: 'Galaxy Hotel',
          hotel_url: 'hotel.galaxyservers.com',
          cliente_email: 'cliente@email.com',
          data_criacao: 1732342200
        }
      ]
    },
    responseCodes: [
      { code: 200, description: 'Requisição bem-sucedida' },
      { code: 401, description: 'Chave API inválida ou ausente' }
    ]
  },
  {
    method: 'GET',
    path: '/admin/recent-logs',
    description: 'Lista os logs de auditoria recentes',
    parameters: [
      { name: 'limit', type: 'integer', required: false, description: 'Número máximo de resultados (padrão: 10)' }
    ],
    exampleResponse: {
      success: true,
      data: [
        {
          id: 1,
          usuario: 'admin',
          log: 'Criou novo servidor Galaxy Hotel',
          data: 1732342200
        }
      ]
    },
    responseCodes: [
      { code: 200, description: 'Requisição bem-sucedida' },
      { code: 401, description: 'Chave API inválida ou ausente' }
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

const toggleEndpoint = (method: string, path: string) => {
  const key = `${method}_${path}`
  // Primeiro, feche todos os outros accordions
  const currentState = expandedEndpoints.value[key] || false
  expandedEndpoints.value = {} // Fecha todos
  if (!currentState) {
    expandedEndpoints.value[key] = true // Abre apenas o clicado
  }
}

const getRequestExample = (endpoint: Endpoint) => {
  const baseUrl = 'https://api.galaxyservers.com.br'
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

const copyApiKey = () => {
  navigator.clipboard.writeText(apiKey.value)
  success('Chave API copiada para a área de transferência!')
}

const copyCode = (key: string) => {
  // Implementar cópia de código específico
  success('Código copiado para a área de transferência!')
}

// Modal functions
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

const loadApiKey = async () => {
  try {
    // Como admin, buscar a API key principal ou criar uma se não existir
    const response = await axios.get('/admin/api-keys')

    if (response.data.success && response.data.data.apiKeys.length > 0) {
      const primaryKey = response.data.data.apiKeys.find((key: any) => key.is_active && key.name === 'Principal')
      if (primaryKey) {
        apiKey.value = primaryKey.api_key
      }
    } else {
      // Criar API key principal para admin se não existir
      await createAdminApiKey()
    }
  } catch (error) {
    console.error('Erro ao carregar API key:', error)
    // Fallback - criar API key
    await createAdminApiKey()
  }
}

const createAdminApiKey = async () => {
  try {
    const response = await axios.post('/admin/api-keys', {
      name: 'Principal',
      permissions: [
        'admin.full_access',
        'servers.manage',
        'resellers.manage',
        'users.manage',
        'plans.manage',
        'audit.view',
        'system.monitor'
      ]
    })

    if (response.data.success) {
      apiKey.value = response.data.data.apiKey.api_key
    }
  } catch (error) {
    console.error('Erro ao criar API key:', error)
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
        const response = await axios.post('/admin/api-keys/regenerate')

        if (response.data.success) {
          apiKey.value = response.data.data.apiKey.api_key
          success('Chave API regenerada com sucesso!')
        } else {
          throw new Error('Erro ao regenerar chave API')
        }
      } catch (error) {
        console.error('Erro ao regenerar API key:', error)
        error('Erro ao regenerar chave API. Tente novamente.')
      }
    }
  )
}

// Carregar API key ao inicializar
onMounted(async () => {
  await loadApiKey()
})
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

.btn i {
  opacity: 1 !important;
  color: inherit;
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
