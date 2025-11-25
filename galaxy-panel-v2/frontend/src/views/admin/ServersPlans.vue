<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'

interface Plan {
  id: number
  nome: string
  espaco: number
  max_servidores: number
  status: 'ativo' | 'inativo'
}

// Modal state
const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'confirm' as 'confirm' | 'warning' | 'info',
  showCancel: true
})

// Reactive data
const plans = ref<Plan[]>([])
const filteredPlans = ref<Plan[]>([])
const successMessage = ref('')
const errorMessage = ref('')
const saving = ref(false)

// Modal states
const showCreateModal = ref(false)
const showEditModal = ref(false)

// Current plan for editing
const currentPlan = ref({
  id: 0,
  nome: '',
  espaco: 0,
  max_servidores: 0
})

// Filters
const filters = ref({
  search: ''
})

// Pagination
const currentPage = ref(1)
const itemsPerPage = ref(10)

// Computed properties
const paginatedPlans = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredPlans.value.slice(start, end)
})

const totalItems = computed(() => filteredPlans.value.length)
const totalPages = computed(() => Math.ceil(totalItems.value / itemsPerPage.value))
const startIndex = computed(() => (currentPage.value - 1) * itemsPerPage.value)
const endIndex = computed(() => Math.min(currentPage.value * itemsPerPage.value, totalItems.value))

// Methods
const loadPlans = async () => {
  try {
    // Simulação de dados - será substituído pela API
    plans.value = [
      { id: 1, nome: 'Plano Básico', espaco: 1024, max_servidores: 5, status: 'ativo' },
      { id: 2, nome: 'Plano Premium', espaco: 2560, max_servidores: 15, status: 'ativo' },
      { id: 3, nome: 'Plano Ultra', espaco: 5120, max_servidores: 20, status: 'ativo' }
    ]
    applyFilters()
  } catch (error) {
    errorMessage.value = 'Erro ao carregar planos.'
  }
}

const applyFilters = () => {
  let result = [...plans.value]

  if (filters.value.search) {
    result = result.filter(plan =>
      plan.nome.toLowerCase().includes(filters.value.search.toLowerCase())
    )
  }

  filteredPlans.value = result
  currentPage.value = 1
}

const getStatusBadgeClass = (status: string) => {
  return status === 'ativo' ? 'badge-success' : 'badge-danger'
}

// Modal methods
const openCreateModal = () => {
  currentPlan.value = { id: 0, nome: '', espaco: 0, max_servidores: 0 }
  showCreateModal.value = true
}

const openEditModal = (plan: Plan) => {
  currentPlan.value = { ...plan }
  showEditModal.value = true
}

const closeModal = () => {
  showCreateModal.value = false
  showEditModal.value = false
}

const submitPlan = async () => {
  if (saving.value) return

  try {
    saving.value = true
    if (showCreateModal.value) {
      // Criar novo plano
      const newPlan: Plan = {
        id: Date.now(),
        ...currentPlan.value,
        status: 'ativo'
      }
      plans.value.push(newPlan)
      successMessage.value = 'Plano criado com sucesso!'
    } else {
      // Editar plano existente
      const index = plans.value.findIndex(p => p.id === currentPlan.value.id)
      if (index !== -1) {
        plans.value[index] = { ...currentPlan.value }
        successMessage.value = 'Plano atualizado com sucesso!'
      }
    }
    applyFilters()
    closeModal()
  } catch (error) {
    errorMessage.value = 'Erro ao salvar plano.'
  } finally {
    saving.value = false
  }
}

// Galaxy Modal methods
const closeConfirmModal = () => {
  modal.value.isOpen = false
}

const handleModalConfirm = () => {
  modal.value.isOpen = false
}

const confirmDeletePlan = (plan: Plan) => {
  modal.value = {
    isOpen: true,
    title: 'Confirmar Exclusão',
    message: `Tem certeza que deseja excluir o plano "${plan.nome}"?`,
    type: 'warning',
    showCancel: true
  }
}

onMounted(() => {
  loadPlans()
})
</script>

<style scoped>
/* Estilos específicos da página */
.badge-success {
  background: rgba(34, 197, 94, 0.2);
  color: #86efac;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.badge-danger {
  background: rgba(239, 68, 68, 0.2);
  color: #fca5a5;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.empty-state {
  padding: 40px 20px;
  text-align: center;
  color: rgba(255, 255, 255, 0.6);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  display: block;
}

.empty-state p {
  margin: 0;
  font-size: 16px;
}
</style>