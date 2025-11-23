<template>
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">API & Documentação</h6>
            <p class="text-muted card-sub-title">Gerencie suas chaves de API e consulte a documentação.</p>
          </div>

          <!-- Chave API -->
          <div class="mb-4">
            <h6>Sua Chave API</h6>
            <div class="input-group">
              <input type="text" class="form-control" :value="apiKey" readonly>
              <div class="input-group-append">
                <button class="btn btn-outline-secondary" @click="regenerateKey">
                  <i class="fas fa-sync"></i> Regenerar
                </button>
              </div>
            </div>
          </div>

          <!-- Endpoints -->
          <div>
            <h6>Endpoints Disponíveis</h6>
            <div class="api-endpoints">
              <div class="endpoint" v-for="endpoint in endpoints" :key="endpoint.path">
                <div class="endpoint-header">
                  <span :class="getMethodClass(endpoint.method)">{{ endpoint.method }}</span>
                  <code>{{ endpoint.path }}</code>
                </div>
                <p>{{ endpoint.description }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const apiKey = ref('galaxy_api_key_123456789')

const endpoints = ref([
  {
    method: 'GET',
    path: '/api/servers',
    description: 'Lista todos os servidores'
  },
  {
    method: 'POST',
    path: '/api/servers',
    description: 'Cria um novo servidor'
  },
  {
    method: 'GET',
    path: '/api/resellers',
    description: 'Lista todos os revendedores'
  },
  {
    method: 'POST',
    path: '/api/messages',
    description: 'Envia mensagem para servidores/revendedores'
  }
])

const getMethodClass = (method: string) => {
  const classes = {
    GET: 'method-get',
    POST: 'method-post',
    PUT: 'method-put',
    DELETE: 'method-delete'
  }
  return `method ${classes[method as keyof typeof classes] || 'method-get'}`
}

const regenerateKey = () => {
  // Simulação de regeneração
  apiKey.value = 'galaxy_api_key_' + Math.random().toString(36).substr(2, 9)
}
</script>

<style scoped>
.api-endpoints {
  margin-top: 20px;
}

.endpoint {
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 15px;
  margin-bottom: 10px;
}

.endpoint-header {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.method {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: bold;
  margin-right: 10px;
  color: white;
}

.method-get {
  background: #10b981;
}

.method-post {
  background: #f59e0b;
}

.method-put {
  background: #3b82f6;
}

.method-delete {
  background: #ef4444;
}

code {
  background: #f1f5f9;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Monaco', 'Menlo', monospace;
}
</style>
