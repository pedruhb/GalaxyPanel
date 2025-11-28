<template>
  <div class="dashboard-galaxy">
    <!-- Modal de Edição de Usuário -->
    <GalaxyModal
      :is-open="showEditModal"
      :title="'Editar Usuário - ' + selectedUser?.username"
      :message="'Edite as informações do usuário abaixo:'"
      @close="closeEditModal"
    >
      <form @submit.prevent="handleUpdateUser" class="user-edit-form">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-user"></i> Username
            </label>
            <input
              type="text"
              class="form-input"
              v-model="editForm.username"
              disabled
            >
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-envelope"></i> Email
            </label>
            <input
              type="email"
              class="form-input"
              v-model="editForm.mail"
              required
            >
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-coins"></i> Moedas (Duckets)
            </label>
            <input
              type="number"
              class="form-input"
              v-model="editForm.credits"
              min="0"
            >
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-star"></i> Diamantes
            </label>
            <input
              type="number"
              class="form-input"
              v-model="editForm.diamonds"
              min="0"
            >
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-crown"></i> Rank
            </label>
            <select class="form-input" v-model="editForm.rank">
              <option value="1">Usuário Normal</option>
              <option value="2">VIP</option>
              <option value="3">Moderador</option>
              <option value="4">Administrador</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">
              <i class="fas fa-calendar"></i> Último Login
            </label>
            <input
              type="text"
              class="form-input"
              :value="formatLastLogin(editForm.last_online)"
              disabled
            >
          </div>
        </div>

        <div class="form-actions">
          <button type="button" @click="closeEditModal" class="btn-secondary">
            <i class="fas fa-times"></i> Cancelar
          </button>
          <button type="submit" :disabled="updating" class="btn-primary">
            <i v-if="updating" class="fas fa-spinner fa-spin"></i>
            <i v-else class="fas fa-save"></i>
            {{ updating ? 'Salvando...' : 'Salvar Alterações' }}
          </button>
        </div>
      </form>
    </GalaxyModal>

    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-users mr-2"></i>
        Gestão de Usuários
      </h1>
      <p class="dashboard-subtitle">Gerencie os usuários do seu hotel</p>
    </div>

    <!-- Filtros e Busca -->
    <div class="filters-section mb-4">
      <div class="filters-grid">
        <div class="search-group">
          <i class="fas fa-search search-icon"></i>
          <input
            type="text"
            class="search-input"
            placeholder="Buscar por username, email..."
            v-model="searchQuery"
          >
        </div>
        <div class="filter-group">
          <div class="custom-select-wrapper" style="isolation: isolate; position: relative; z-index: 1000;">
            <div
              class="custom-select"
              data-select="rank"
              @click="toggleSelect('rank')"
              :class="{ 'open': selectOpen.rank }"
            >
              <div class="custom-select-value">
                <span v-if="!rankFilter" class="placeholder">Todos os ranks</span>
                <span v-else class="selected-value">
                  {{ getRankDisplayName(rankFilter) }}
                </span>
              </div>
              <div class="custom-select-arrow">
                <i class="fas fa-chevron-down" :class="{ 'rotated': selectOpen.rank }"></i>
              </div>
            </div>
            <Teleport to="body">
              <div
                v-show="selectOpen.rank"
                class="custom-select-dropdown"
                :style="{
                  width: dropdownWidth + 'px',
                  left: dropdownLeft + 'px',
                  top: dropdownTop + 'px'
                }"
              >
                <div
                  class="custom-select-option"
                  @click="selectOption('rank', '')"
                  :class="{ 'selected': rankFilter === '' }"
                >
                  Todos os ranks
                </div>
                <div
                  class="custom-select-option"
                  @click="selectOption('rank', '1')"
                  :class="{ 'selected': rankFilter === '1' }"
                >
                  Usuário Normal
                </div>
                <div
                  class="custom-select-option"
                  @click="selectOption('rank', '2')"
                  :class="{ 'selected': rankFilter === '2' }"
                >
                  VIP
                </div>
                <div
                  class="custom-select-option"
                  @click="selectOption('rank', '3')"
                  :class="{ 'selected': rankFilter === '3' }"
                >
                  Moderador
                </div>
                <div
                  class="custom-select-option"
                  @click="selectOption('rank', '4')"
                  :class="{ 'selected': rankFilter === '4' }"
                >
                  Administrador
                </div>
              </div>
            </Teleport>
          </div>
        </div>
      </div>
    </div>

    <!-- Estatísticas -->
    <div class="stats-grid mb-4">
      <div class="stat-card">
        <div class="stat-icon">
          <i class="fas fa-users"></i>
        </div>
        <div class="stat-info">
          <h3 class="stat-value">{{ totalUsers }}</h3>
          <p class="stat-label">Total de Usuários</p>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">
          <i class="fas fa-circle"></i>
        </div>
        <div class="stat-info">
          <h3 class="stat-value">{{ onlineUsers }}</h3>
          <p class="stat-label">Usuários Online</p>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">
          <i class="fas fa-user-plus"></i>
        </div>
        <div class="stat-info">
          <h3 class="stat-value">{{ newUsersToday }}</h3>
          <p class="stat-label">Novos Hoje</p>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">
          <i class="fas fa-crown"></i>
        </div>
        <div class="stat-info">
          <h3 class="stat-value">{{ staffCount }}</h3>
          <p class="stat-label">Equipe</p>
        </div>
      </div>
    </div>

    <!-- Tabela de Usuários -->
    <div class="table-wrapper">
      <div class="table-container">
        <table class="table-galaxy">
          <thead class="table-header-sticky">
            <tr>
              <th>Avatar</th>
              <th>Username</th>
              <th>Email</th>
              <th>Moedas</th>
              <th>Diamantes</th>
              <th>Rank</th>
              <th>Último Login</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in paginatedUsers" :key="user.id" class="user-row">
              <td>
                <img :src="getUserAvatarUrl(user.id)" :alt="user.username" class="user-avatar"
                     @error="handleAvatarError">
              </td>
              <td>
                <div class="user-info">
                  <span class="table-text">{{ user.username }}</span>
                  <span class="user-motto">{{ user.motto }}</span>
                </div>
              </td>
              <td><span class="table-text">{{ user.mail }}</span></td>
              <td><span class="table-text">{{ formatNumber(user.credits) }}</span></td>
              <td><span class="table-text">{{ formatNumber(user.diamonds) }}</span></td>
              <td>
                <span :class="getRankBadgeClass(user.rank)" class="badge">
                  {{ getRankName(user.rank) }}
                </span>
              </td>
              <td><span class="table-text-date">{{ formatLastLogin(user.last_online) }}</span></td>
              <td>
                <span :class="getStatusBadgeClass(user.online)" class="badge">
                  {{ user.online ? 'Online' : 'Offline' }}
                </span>
              </td>
              <td>
                <div class="action-buttons">
                  <button @click="editUser(user)" class="btn btn-sm btn-warning" title="Editar">
                    <i class="fas fa-edit"></i>
                    Editar
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Paginação -->
    <div class="pagination-wrapper" v-if="totalFilteredPages > 1">
      <div class="pagination">
        <button
          @click="goToPage(currentPage - 1)"
          :disabled="currentPage === 1"
          class="pagination-btn"
        >
          <i class="fas fa-chevron-left"></i>
        </button>

        <span class="pagination-info">
          Página {{ currentPage }} de {{ totalFilteredPages }} ({{ totalFilteredUsers }} usuários)
        </span>

        <button
          @click="goToPage(currentPage + 1)"
          :disabled="currentPage === totalFilteredPages"
          class="pagination-btn"
        >
          <i class="fas fa-chevron-right"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { Teleport } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

interface User {
  id: number
  username: string
  mail: string
  credits: number
  diamonds: number
  rank: number
  motto: string
  last_online: number
  online: boolean
  account_created: number
}

const { success, error } = useToast()

// Estados
const users = ref<User[]>([])
const loading = ref(false)
const searchQuery = ref('')
const rankFilter = ref('')
const currentPage = ref(1)
const itemsPerPage = ref(20)

// Custom select state
const selectOpen = ref({
  rank: false
})

// Dropdown positioning
const dropdownWidth = ref(0)
const dropdownLeft = ref(0)
const dropdownTop = ref(0)

// Modal de edição
const showEditModal = ref(false)
const updating = ref(false)
const selectedUser = ref<User | null>(null)

const editForm = ref({
  username: '',
  mail: '',
  credits: 0,
  diamonds: 0,
  rank: 1,
  last_online: 0
})

// Computed
const filteredUsers = computed(() => {
  let filtered = users.value

  // Filtro de busca
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(user =>
      user.username.toLowerCase().includes(query) ||
      user.mail.toLowerCase().includes(query)
    )
  }

  // Filtro de rank
  if (rankFilter.value) {
    filtered = filtered.filter(user => user.rank.toString() === rankFilter.value)
  }

  return filtered
})

const paginatedUsers = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredUsers.value.slice(start, end)
})

const totalFilteredUsers = computed(() => filteredUsers.value.length)
const totalFilteredPages = computed(() => Math.ceil(totalFilteredUsers.value / itemsPerPage.value))

const totalUsers = computed(() => users.value.length)
const onlineUsers = computed(() => users.value.filter(u => u.online).length)
const newUsersToday = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return users.value.filter(u => new Date(u.account_created * 1000) >= today).length
})
const staffCount = computed(() => users.value.filter(u => u.rank >= 3).length)

const totalPages = computed(() => Math.ceil(filteredUsers.value.length / itemsPerPage.value))

// Funções
const loadUsers = async () => {
  loading.value = true
  try {
    // Simulação - será substituído pela API real
    // const response = await axios.get('/api/users')
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Dados simulados
    users.value = [
      {
        id: 1,
        username: 'TestUser1',
        mail: 'test1@hotel.com',
        credits: 15000,
        diamonds: 500,
        rank: 1,
        motto: 'Bem-vindo ao meu hotel!',
        last_online: Date.now() / 1000 - 3600, // 1 hora atrás
        online: true,
        account_created: Date.now() / 1000 - 86400 * 30 // 30 dias atrás
      },
      {
        id: 2,
        username: 'VIPUser',
        mail: 'vip@hotel.com',
        credits: 50000,
        diamonds: 1500,
        rank: 2,
        motto: 'VIP Member',
        last_online: Date.now() / 1000 - 7200, // 2 horas atrás
        online: false,
        account_created: Date.now() / 1000 - 86400 * 15 // 15 dias atrás
      },
      {
        id: 3,
        username: 'Moderator',
        mail: 'mod@hotel.com',
        credits: 100000,
        diamonds: 2500,
        rank: 3,
        motto: 'Moderador do hotel',
        last_online: Date.now() / 1000 - 1800, // 30 minutos atrás
        online: true,
        account_created: Date.now() / 1000 - 86400 * 60 // 60 dias atrás
      },
      {
        id: 4,
        username: 'Admin',
        mail: 'admin@hotel.com',
        credits: 999999,
        diamonds: 9999,
        rank: 4,
        motto: 'Administrador',
        last_online: Date.now() / 1000 - 300, // 5 minutos atrás
        online: true,
        account_created: Date.now() / 1000 - 86400 * 90 // 90 dias atrás
      }
    ]
  } catch (err) {
    error('Erro ao carregar usuários')
    console.error('Erro ao carregar usuários:', err)
  } finally {
    loading.value = false
  }
}

const editUser = (user: User) => {
  selectedUser.value = user
  editForm.value = {
    username: user.username,
    mail: user.mail,
    credits: user.credits,
    diamonds: user.diamonds,
    rank: user.rank,
    last_online: user.last_online
  }
  showEditModal.value = true
}

const closeEditModal = () => {
  showEditModal.value = false
  selectedUser.value = null
}

const handleUpdateUser = async () => {
  if (!selectedUser.value) return

  updating.value = true
  try {
    // Simulação - será substituído pela API real
    // await axios.put(`/api/users/${selectedUser.value.id}`, editForm.value)
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Atualizar usuário na lista
    const index = users.value.findIndex(u => u.id === selectedUser.value!.id)
    if (index !== -1) {
      users.value[index] = {
        ...users.value[index],
        mail: editForm.value.mail,
        credits: editForm.value.credits,
        diamonds: editForm.value.diamonds,
        rank: editForm.value.rank
      }
    }

    success('Usuário atualizado com sucesso!')
    closeEditModal()
  } catch (err) {
    error('Erro ao atualizar usuário')
    console.error('Erro ao atualizar usuário:', err)
  } finally {
    updating.value = false
  }
}

// Funções auxiliares
const formatNumber = (num: number) => {
  return new Intl.NumberFormat('pt-BR').format(num)
}

const formatLastLogin = (timestamp: number) => {
  if (!timestamp) return 'Nunca'

  const now = Date.now() / 1000
  const diff = now - timestamp

  if (diff < 60) return 'Agora mesmo'
  if (diff < 3600) return `${Math.floor(diff / 60)}min atrás`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h atrás`
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d atrás`

  return new Date(timestamp * 1000).toLocaleDateString('pt-BR')
}

const getRankName = (rank: number) => {
  switch (rank) {
    case 1: return 'Usuário'
    case 2: return 'VIP'
    case 3: return 'Moderador'
    case 4: return 'Admin'
    default: return 'Desconhecido'
  }
}

const getRankBadgeClass = (rank: number) => {
  switch (rank) {
    case 1: return 'badge badge-secondary'
    case 2: return 'badge badge-primary'
    case 3: return 'badge badge-info'
    case 4: return 'badge badge-danger'
    default: return 'badge badge-secondary'
  }
}

const getStatusBadgeClass = (online: boolean) => {
  return online ? 'badge badge-success' : 'badge badge-secondary'
}

const goToPage = (page: number) => {
  if (page >= 1 && page <= totalFilteredPages.value) {
    currentPage.value = page
  }
}

// Função para obter URL do avatar do usuário
const getUserAvatarUrl = (userId: number) => {
  // Simulação - seria a URL real do avatar do Habbo
  return `https://www.habbo.com/habbo-imaging/avatarimage?user=${userId}&direction=4&head_direction=4&size=l&gesture=sml&headonly=1`
}

// Função para lidar com erro de carregamento do avatar
const handleAvatarError = (event: Event) => {
  const img = event.target as HTMLImageElement
  img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTYiIGN5PSIxNiIgcj0iMTYiIGZpbGw9IiMxZjI5MzciLz4KPHBhdGggZD0iTTE2IDE2QzE4LjIwOTEgMTYgMjAgMTQuMjA5MSAyMCAxMkMxOS45OTE4IDkuNzkwODYgMTguMjA5MSA4IDE2IDhDMTMuNzkwOSA4IDExLjk5MTggOS43OTA4NiAxMiAxMkMxMiAwLjIwOTE0IDEzLjc5MDkgMiAxNiAyQzE4LjIwOTEgMiAyMCAzLjc5MDkgMjAgNkMyMCA4LjIwOTE0IDE4LjIwOTEgMTAgMTYgMTBaTTE2IDIwQzEzLjEzNCAyMCAxMCAxNi44NjYgMTAgMTJDMTAgNy4xMzQwMSAxMy4xMzQgNCAxNiA0QzE4Ljg2NiA0IDIyIDcuMTM0MDEgMjIgMTJDMjIgMTYuODY2IDE4Ljg2NiAyMCAxNiAyMFoiIGZpbGw9IiM2MzY2ZjEiLz4KPC9zdmc+'
}

const getRankDisplayName = (rank: string) => {
  switch (rank) {
    case '1': return 'Usuário Normal'
    case '2': return 'VIP'
    case '3': return 'Moderador'
    case '4': return 'Administrador'
    default: return 'Todos os ranks'
  }
}

// Custom select functions
const toggleSelect = (field: string) => {
  const wasOpen = selectOpen.value[field as keyof typeof selectOpen.value]
  selectOpen.value[field as keyof typeof selectOpen.value] = !wasOpen

  // Calculate dropdown position
  if (!wasOpen) {
    nextTick(() => {
      const selectEl = document.querySelector(`[data-select="${field}"]`) as HTMLElement
      if (selectEl) {
        const rect = selectEl.getBoundingClientRect()
        dropdownWidth.value = rect.width
        dropdownLeft.value = rect.left
        dropdownTop.value = rect.bottom + 4 // Small gap from select
      }
    })
  }
}

const selectOption = (field: string, value: string) => {
  if (field === 'rank') {
    rankFilter.value = value
  }
  selectOpen.value[field as keyof typeof selectOpen.value] = false
}

// Close dropdown when clicking outside
const handleClickOutside = (event: Event) => {
  const target = event.target as HTMLElement
  if (!target.closest('.custom-select-wrapper')) {
    Object.keys(selectOpen.value).forEach(key => {
      selectOpen.value[key as keyof typeof selectOpen.value] = false
    })
  }
}

// Watchers
watch([searchQuery, rankFilter], () => {
  currentPage.value = 1 // Reset to first page when filters change
})

// Lifecycle
onMounted(() => {
  loadUsers()
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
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

/* Filtros */
.filters-section {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
}

.filters-grid {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 16px;
  align-items: center;
}

.search-group {
  position: relative;
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
}

.search-input {
  width: 100%;
  padding: 14px 16px 14px 40px;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
}

.search-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}


/* Custom Select Styles */
.custom-select-wrapper {
  position: relative;
  width: 100%;
}

.custom-select {
  background: linear-gradient(135deg, rgba(20, 20, 40, 0.9) 0%, rgba(30, 30, 60, 0.9) 100%);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 14px 16px;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  min-width: 200px;
}

.custom-select::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(168, 85, 247, 0.1), transparent);
  transition: left 0.5s;
  z-index: 1;
}

.custom-select:hover::before {
  left: 100%;
}

.custom-select:hover {
  border-color: rgba(168, 85, 247, 0.5);
  box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.08);
}

.custom-select.open {
  border-color: rgba(168, 85, 247, 0.8);
  box-shadow: 0 0 0 4px rgba(168, 85, 247, 0.15), 0 0 20px rgba(168, 85, 247, 0.1);
}

.custom-select-value {
  flex: 1;
  overflow: hidden;
  z-index: 2;
}

.custom-select-value .placeholder {
  color: rgba(255, 255, 255, 0.5);
  font-style: italic;
}

.custom-select-value .selected-value {
  color: white;
  font-weight: 500;
}

.custom-select-arrow {
  margin-left: 12px;
  transition: transform 0.3s ease;
  z-index: 2;
}

.custom-select-arrow .rotated {
  transform: rotate(180deg);
}

.custom-select-arrow i {
  color: rgba(168, 85, 247, 0.8);
  font-size: 14px;
}

.custom-select-dropdown {
  position: fixed;
  background: linear-gradient(135deg, rgba(20, 20, 40, 0.95) 0%, rgba(30, 30, 60, 0.95) 100%);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(168, 85, 247, 0.1);
  z-index: 2147483647;
  max-height: 200px;
  overflow-y: auto;
  animation: dropdownSlideIn 0.3s ease;
  pointer-events: all;
  transform: translateZ(0);
  will-change: transform;
}

.custom-select-dropdown::-webkit-scrollbar {
  width: 6px;
}

.custom-select-dropdown::-webkit-scrollbar-track {
  background: rgba(168, 85, 247, 0.1);
  border-radius: 3px;
}

.custom-select-dropdown::-webkit-scrollbar-thumb {
  background: rgba(168, 85, 247, 0.5);
  border-radius: 3px;
}

.custom-select-dropdown::-webkit-scrollbar-thumb:hover {
  background: rgba(168, 85, 247, 0.7);
}

.custom-select-option {
  padding: 12px 16px;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  transition: all 0.2s ease;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.custom-select-option:last-child {
  border-bottom: none;
}

.custom-select-option:hover {
  background: rgba(168, 85, 247, 0.15);
  color: white;
}

.custom-select-option.selected {
  background: rgba(168, 85, 247, 0.2);
  color: white;
  border-left: 3px solid rgba(168, 85, 247, 0.8);
  font-weight: 600;
}

@keyframes dropdownSlideIn {
  from {
    opacity: 0;
    transform: translateY(-10px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* Estatísticas */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
}

.stat-card {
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

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 40px rgba(168, 85, 247, 0.4);
  border-color: rgba(168, 85, 247, 0.5);
}

.stat-icon {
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

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: white;
  margin: 0 0 4px 0;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5);
}

.stat-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
  margin: 0;
}

/* Tabela */
.table-wrapper {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  overflow: hidden;
  margin-bottom: 24px;
}

.table-container {
  overflow-x: auto;
}

.table-galaxy {
  width: 100%;
  border-collapse: collapse;
}

.table-galaxy thead {
  background: rgba(168, 85, 247, 0.1);
}

.table-header-sticky {
  position: sticky;
  top: 0;
  z-index: 10;
  background: rgba(168, 85, 247, 0.15);
  backdrop-filter: blur(10px);
}

.table-galaxy th {
  background: transparent;
  color: white;
  font-weight: 600;
  font-size: 14px;
  padding: 16px 12px;
  text-align: left;
  border-bottom: 1px solid rgba(168, 85, 247, 0.3);
}

.table-galaxy td {
  padding: 16px 12px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
}

.table-galaxy tbody tr:hover {
  background: rgba(168, 85, 247, 0.05);
}

.table-text {
  color: white;
  font-size: 14px;
}

.table-text-date {
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
}

.user-avatar {
  width: 60px;
  height: 60px;
  object-fit: cover;
  border-radius: 8px;
}

.user-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.user-motto {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  font-style: italic;
}

.user-row:hover {
  background: rgba(168, 85, 247, 0.05);
}

/* Badges */
.badge {
  display: inline-block;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-primary {
  background: linear-gradient(135deg, #a855f7 0%, #9333ea 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(168, 85, 247, 0.3);
}

.badge-info {
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(6, 182, 212, 0.3);
}

.badge-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
}

.badge-secondary {
  background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(107, 114, 128, 0.3);
}

.badge-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

/* Botões de ação */
.action-buttons {
  display: flex;
  gap: 8px;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border: none;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(168, 85, 247, 0.4);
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

/* Modal */
.user-edit-form {
  max-width: none;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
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

.form-input {
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
  outline: none;
}

.form-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

/* Paginação */
.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

.pagination {
  display: flex;
  align-items: center;
  gap: 16px;
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 12px 24px;
}

.pagination-btn {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: white;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
}

.pagination-btn:hover:not(:disabled) {
  background: rgba(168, 85, 247, 0.2);
  border-color: rgba(168, 85, 247, 0.5);
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-info {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  font-weight: 600;
}

/* Responsividade */
@media (max-width: 1024px) {
  .filters-grid {
    grid-template-columns: 1fr;
  }

  .filter-select {
    min-width: auto;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .table-galaxy th,
  .table-galaxy td {
    padding: 12px 8px;
    font-size: 13px;
  }
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }

  .form-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .dashboard-title {
    font-size: 28px;
  }

  .filters-section {
    padding: 20px;
  }

  .stat-card {
    padding: 20px;
  }

  .pagination {
    padding: 10px 20px;
  }
}
</style>
