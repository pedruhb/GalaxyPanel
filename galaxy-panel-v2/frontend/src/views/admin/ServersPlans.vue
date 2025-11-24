<template>
  <div class="page-galaxy">
    <div class="page-header mb-4">
      <h1 class="page-title">
        <i class="fas fa-box mr-2"></i>
        Gestão de Planos de Servidores
      </h1>
      <p class="page-subtitle">Gerencie os planos disponíveis para criação de servidores</p>
    </div>

    <!-- Alertas -->
    <div v-if="successMessage" class="alert alert-success" role="alert">
      <button aria-label="Close" class="close" type="button" @click="successMessage = ''">
        <span aria-hidden="true">&times;</span>
      </button>
      <strong>Sucesso!</strong> {{ successMessage }}
    </div>

    <div v-if="errorMessage" class="alert alert-danger" role="alert">
      <button aria-label="Close" class="close" type="button" @click="errorMessage = ''">
        <span aria-hidden="true">&times;</span>
      </button>
      <strong>Erro!</strong> {{ errorMessage }}
    </div>

    <!-- Filtros e Botão Adicionar -->
    <div class="galaxy-card filters-card mb-4">
      <div class="filters-container">
        <div class="filter-group">
          <label class="filter-label">
            <i class="fas fa-search"></i> Buscar
          </label>
          <input
            type="text"
            v-model="filters.search"
            @input="applyFilters"
            class="filter-input"
            placeholder="Buscar por nome do plano..."
          >
        </div>
        <div class="filter-group">
          <button @click="clearFilters" class="btn btn-secondary">
            <i class="fas fa-times"></i> Limpar
          </button>
        </div>
        <div class="filter-group">
          <button @click="showCreateModal = true" class="btn btn-primary">
            <i class="fas fa-plus"></i> Adicionar Plano
          </button>
        </div>
      </div>
    </div>

    <!-- Tabela -->
    <div class="galaxy-card table-card">
      <div class="table-responsive">
        <table class="galaxy-table">
          <thead>
            <tr>
              <th>Nome do Plano</th>
              <th>Nome no HestiaCP</th>
              <th>Espaço Disponível</th>
              <th>Permissões</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="paginatedPlans.length === 0">
              <td colspan="5" class="text-center empty-state">
                <i class="fas fa-inbox"></i>
                <p>Nenhum plano encontrado</p>
              </td>
            </tr>
            <tr v-for="plan in paginatedPlans" :key="plan.id">
              <td class="text-white">{{ plan.nome }}</td>
              <td class="text-white">{{ plan.vesta_nome }}</td>
              <td class="text-white">{{ plan.espaco }}MB</td>
              <td>
                <span class="badge badge-info">{{ plan.permissoes_count }} permissões</span>
              </td>
              <td>
                <div class="action-buttons">
                  <button @click="editPlan(plan)" class="btn btn-warning btn-sm">
                    <i class="fas fa-edit"></i> Editar
                  </button>
                  <button @click="deletePlan(plan.id)" class="btn btn-danger btn-sm">
                    <i class="fas fa-trash"></i> Excluir
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Paginação -->
      <div class="pagination-container" v-if="totalPages > 1">
        <div class="pagination-info">
          Mostrando {{ startIndex + 1 }} - {{ endIndex }} de {{ filteredPlans.length }} planos
        </div>
        <div class="pagination-controls">
          <button
            @click="currentPage = 1"
            :disabled="currentPage === 1"
            class="btn btn-pagination"
          >
            <i class="fas fa-angle-double-left"></i>
          </button>
          <button
            @click="currentPage--"
            :disabled="currentPage === 1"
            class="btn btn-pagination"
          >
            <i class="fas fa-angle-left"></i>
          </button>
          <span class="pagination-page">
            Página {{ currentPage }} de {{ totalPages }}
          </span>
          <button
            @click="currentPage++"
            :disabled="currentPage === totalPages"
            class="btn btn-pagination"
          >
            <i class="fas fa-angle-right"></i>
          </button>
          <button
            @click="currentPage = totalPages"
            :disabled="currentPage === totalPages"
            class="btn btn-pagination"
          >
            <i class="fas fa-angle-double-right"></i>
          </button>
        </div>
        <div class="pagination-size">
          <label>Itens por página:</label>
          <select v-model="itemsPerPage" @change="currentPage = 1" class="pagination-select">
            <option :value="10">10</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Modal de criar/editar plano -->
    <div class="modal-overlay" v-if="showCreateModal || showEditModal" @click="closeModal">
      <div class="modal-galaxy" @click.stop>
        <div class="modal-header">
          <h2 class="modal-title">
            <i class="fas fa-box mr-2"></i>
            {{ isEditing ? 'Editar Plano' : 'Criar Novo Plano' }}
          </h2>
          <button type="button" class="modal-close" @click="closeModal">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleSavePlan">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">
                  <i class="fas fa-tag"></i> Nome do Plano
                </label>
                <input
                  type="text"
                  class="form-input"
                  v-model="planForm.nome"
                  placeholder="Ex: Galaxy Basic"
                  required
                >
              </div>
              <div class="form-group">
                <label class="form-label">
                  <i class="fas fa-server"></i> Nome no HestiaCP
                </label>
                <input
                  type="text"
                  class="form-input"
                  v-model="planForm.vesta_nome"
                  placeholder="Ex: galaxy_basic"
                  required
                >
              </div>
              <div class="form-group">
                <label class="form-label">
                  <i class="fas fa-hdd"></i> Espaço Disponível (MB)
                </label>
                <input
                  type="number"
                  class="form-input"
                  v-model="planForm.espaco"
                  placeholder="Ex: 1024"
                  required
                  min="1"
                >
              </div>
            </div>

            <!-- Sistema de Permissões -->
            <div class="permissions-section">
              <label class="form-label">
                <i class="fas fa-shield-alt"></i> Permissões do Plano
              </label>
              <p class="permissions-description">Selecione quais páginas e funcionalidades os usuários com este plano poderão acessar.</p>

              <div class="permissions-grid">
                <div v-for="permission in availablePermissions" :key="permission.id" class="permission-item">
                  <label class="permission-label">
                    <input
                      type="checkbox"
                      v-model="planForm.permissoes"
                      :value="permission.id"
                      class="permission-checkbox"
                    >
                    <span class="permission-name">{{ permission.name }}</span>
                  </label>
                  <small class="permission-desc">{{ permission.description }}</small>
                </div>
              </div>
            </div>

            <div class="form-actions">
              <button type="button" class="btn btn-secondary" @click="closeModal">
                <i class="fas fa-times mr-2"></i> Cancelar
              </button>
              <button class="btn btn-primary" :disabled="saving" type="submit">
                <i v-if="!saving" class="fas fa-save mr-2"></i>
                <span v-if="saving" class="spinner mr-2"></span>
                {{ saving ? 'Salvando...' : 'Salvar' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'

interface Plan {
  id: number
  nome: string
  vesta_nome: string
  espaco: number
  permissoes: number[]
  permissoes_count: number
}

interface Permission {
  id: number
  name: string
  description: string
}

const plans = ref<Plan[]>([])
const availablePermissions = ref<Permission[]>([])
const showCreateModal = ref(false)
const showEditModal = ref(false)
const isEditing = ref(false)
const saving = ref(false)
const successMessage = ref('')
const errorMessage = ref('')
const currentPage = ref(1)
const itemsPerPage = ref(10)

const filters = ref({
  search: ''
})

const planForm = reactive({
  id: null as number | null,
  nome: '',
  vesta_nome: '',
  espaco: 0,
  permissoes: [] as number[]
})

const availablePermissionsList: Permission[] = [
  { id: 1, name: 'Dashboard', description: 'Acesso ao painel principal' },
  { id: 2, name: 'Gerenciar Hotel', description: 'Configurações básicas do hotel' },
  { id: 3, name: 'Emulador', description: 'Controle do emulador' },
  { id: 4, name: 'Banco de Dados', description: 'Gerenciamento de banco' },
  { id: 5, name: 'CMS', description: 'Sistema de gerenciamento de conteúdo' },
  { id: 6, name: 'Moderação', description: 'Ferramentas de moderação' },
  { id: 7, name: 'Usuários', description: 'Gerenciamento de usuários' },
  { id: 8, name: 'Quartos', description: 'Controle de quartos' },
  { id: 9, name: 'Catálogo', description: 'Editor de catálogo' },
  { id: 10, name: 'Emblemas', description: 'Sistema de emblemas' },
  { id: 11, name: 'Filtros', description: 'Filtros de palavras' },
  { id: 12, name: 'Logs', description: 'Visualização de logs' },
  { id: 13, name: 'Backup', description: 'Sistema de backup' },
  { id: 14, name: 'Reinstalação', description: 'Ferramentas de reinstalação' }
]

const filteredPlans = computed(() => {
  let result = [...plans.value]

  if (filters.value.search) {
    const search = filters.value.search.toLowerCase()
    result = result.filter(p =>
      p.nome.toLowerCase().includes(search) ||
      p.vesta_nome.toLowerCase().includes(search)
    )
  }

  return result
})

const totalPages = computed(() => {
  return Math.ceil(filteredPlans.value.length / itemsPerPage.value)
})

const startIndex = computed(() => {
  return (currentPage.value - 1) * itemsPerPage.value
})

const endIndex = computed(() => {
  return Math.min(startIndex.value + itemsPerPage.value, filteredPlans.value.length)
})

const paginatedPlans = computed(() => {
  return filteredPlans.value.slice(startIndex.value, endIndex.value)
})

const applyFilters = () => {
  currentPage.value = 1
}

const clearFilters = () => {
  filters.value = { search: '' }
  currentPage.value = 1
}

const resetForm = () => {
  planForm.id = null
  planForm.nome = ''
  planForm.vesta_nome = ''
  planForm.espaco = 0
  planForm.permissoes = []
}

const closeModal = () => {
  showCreateModal.value = false
  showEditModal.value = false
  isEditing.value = false
  resetForm()
}

const editPlan = (plan: Plan) => {
  planForm.id = plan.id
  planForm.nome = plan.nome
  planForm.vesta_nome = plan.vesta_nome
  planForm.espaco = plan.espaco
  planForm.permissoes = [...plan.permissoes]
  isEditing.value = true
  showEditModal.value = true
}

const handleSavePlan = async () => {
  if (saving.value) return

  saving.value = true
  successMessage.value = ''
  errorMessage.value = ''

  try {
    if (!planForm.nome || !planForm.vesta_nome || !planForm.espaco) {
      throw new Error('Todos os campos são obrigatórios.')
    }

    await new Promise(resolve => setTimeout(resolve, 1000))

    if (isEditing.value) {
      const index = plans.value.findIndex(p => p.id === planForm.id)
      if (index !== -1) {
        plans.value[index] = {
          ...plans.value[index],
          nome: planForm.nome,
          vesta_nome: planForm.vesta_nome,
          espaco: planForm.espaco,
          permissoes: [...planForm.permissoes],
          permissoes_count: planForm.permissoes.length
        }
      }
      successMessage.value = 'Plano atualizado com sucesso!'
    } else {
      const newPlan: Plan = {
        id: Date.now(),
        nome: planForm.nome,
        vesta_nome: planForm.vesta_nome,
        espaco: planForm.espaco,
        permissoes: [...planForm.permissoes],
        permissoes_count: planForm.permissoes.length
      }
      plans.value.push(newPlan)
      successMessage.value = 'Plano criado com sucesso!'
    }

    closeModal()
  } catch (error: any) {
    errorMessage.value = error.message || 'Erro ao salvar plano.'
  } finally {
    saving.value = false
  }
}

const deletePlan = async (planId: number) => {
  if (!confirm('Tem certeza que deseja excluir este plano? Esta ação não pode ser desfeita.')) {
    return
  }

  try {
    await new Promise(resolve => setTimeout(resolve, 500))
    plans.value = plans.value.filter(p => p.id !== planId)
    successMessage.value = 'Plano excluído com sucesso!'
  } catch (error) {
    errorMessage.value = 'Erro ao excluir plano.'
  }
}

const loadPlans = async () => {
  try {
    plans.value = [
      {
        id: 1,
        nome: 'Galaxy Basic',
        vesta_nome: 'galaxy_basic',
        espaco: 1024,
        permissoes: [1, 2, 3, 6, 7],
        permissoes_count: 5
      },
      {
        id: 2,
        nome: 'Galaxy Pro',
        vesta_nome: 'galaxy_pro',
        espaco: 2048,
        permissoes: [1, 2, 3, 4, 5, 6, 7, 8, 9],
        permissoes_count: 9
      },
      {
        id: 3,
        nome: 'Galaxy Ultra',
        vesta_nome: 'galaxy_ultra',
        espaco: 5120,
        permissoes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
        permissoes_count: 14
      }
    ]
  } catch (error) {
    errorMessage.value = 'Erro ao carregar planos.'
  }
}

onMounted(() => {
  availablePermissions.value = availablePermissionsList
  loadPlans()
})
</script>

<style scoped>
.page-galaxy {
  width: 100%;
}

.page-header {
  margin-bottom: 30px;
}

.page-title {
  color: white;
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
  text-shadow: 0 2px 20px rgba(168, 85, 247, 0.5);
  display: flex;
  align-items: center;
}

.page-subtitle {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin: 0;
}

.galaxy-card {
  background: rgba(30, 30, 50, 0.6);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  margin-bottom: 24px;
}

.filters-card {
  background: rgba(30, 30, 50, 0.5);
}

.filters-container {
  display: grid;
  grid-template-columns: 2fr auto auto;
  gap: 16px;
  align-items: end;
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

.filter-input {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 10px 14px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
}

.filter-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.filter-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.table-card {
  padding: 0;
  overflow: hidden;
}

.table-responsive {
  overflow-x: auto;
}

.galaxy-table {
  width: 100%;
  border-collapse: collapse;
  color: white;
}

.galaxy-table thead {
  background: rgba(168, 85, 247, 0.2);
}

.galaxy-table thead th {
  padding: 16px;
  text-align: left;
  font-weight: 600;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 2px solid rgba(168, 85, 247, 0.3);
}

.galaxy-table tbody td {
  padding: 16px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.galaxy-table tbody tr:hover {
  background: rgba(168, 85, 247, 0.1);
}

.text-white {
  color: white;
}

.text-center {
  text-align: center;
}

.empty-state {
  padding: 60px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state p {
  margin: 0;
  font-size: 16px;
}

.badge {
  display: inline-block;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-info {
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(6, 182, 212, 0.3);
}

.action-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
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
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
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

.btn-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

.btn-danger:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(239, 68, 68, 0.4);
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

.alert-danger {
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.4);
  color: #fca5a5;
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

.pagination-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  background: rgba(20, 20, 40, 0.5);
  border-top: 1px solid rgba(168, 85, 247, 0.2);
  flex-wrap: wrap;
  gap: 16px;
}

.pagination-info {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-pagination {
  background: rgba(168, 85, 247, 0.2);
  border: 1px solid rgba(168, 85, 247, 0.3);
  color: white;
  padding: 8px 12px;
  min-width: 36px;
}

.btn-pagination:hover:not(:disabled) {
  background: rgba(168, 85, 247, 0.3);
  border-color: rgba(168, 85, 247, 0.5);
}

.btn-pagination:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.pagination-page {
  color: white;
  font-size: 14px;
  font-weight: 600;
  padding: 0 12px;
}

.pagination-size {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.pagination-select {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 6px;
  padding: 6px 10px;
  color: white;
  font-size: 14px;
  cursor: pointer;
}

.pagination-select:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
}

/* Modal */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.modal-galaxy {
  background: rgba(30, 30, 50, 0.95);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.4);
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  max-width: 900px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.3);
}

.modal-title {
  color: white;
  font-size: 24px;
  font-weight: 700;
  margin: 0;
  display: flex;
  align-items: center;
}

.modal-close {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: white;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.modal-close:hover {
  background: rgba(255, 255, 255, 0.2);
}

.modal-body {
  padding: 24px;
  flex: 1;
  overflow-y: auto;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.form-input {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 12px 14px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
}

.form-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.permissions-section {
  margin-bottom: 24px;
}

.permissions-description {
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  margin: 8px 0 16px 0;
}

.permissions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 12px;
}

.permission-item {
  background: rgba(20, 20, 40, 0.6);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 8px;
  padding: 12px;
  transition: all 0.3s ease;
}

.permission-item:hover {
  border-color: rgba(168, 85, 247, 0.4);
  background: rgba(20, 20, 40, 0.8);
}

.permission-label {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  margin-bottom: 4px;
}

.permission-checkbox {
  width: 18px;
  height: 18px;
  cursor: pointer;
  accent-color: #a855f7;
}

.permission-name {
  color: white;
  font-weight: 600;
  font-size: 14px;
}

.permission-desc {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  display: block;
  margin-top: 4px;
  margin-left: 28px;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
}

@media (max-width: 1024px) {
  .filters-container {
    grid-template-columns: 1fr;
  }
  
  .pagination-container {
    flex-direction: column;
    align-items: stretch;
  }
  
  .pagination-controls {
    justify-content: center;
  }
  
  .form-grid {
    grid-template-columns: 1fr;
  }
  
  .permissions-grid {
    grid-template-columns: 1fr;
  }
}
</style>
