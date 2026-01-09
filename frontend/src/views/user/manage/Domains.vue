<template>
  <div class="dashboard-galaxy">
    <!-- Header -->
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-globe mr-2"></i>
        Gestão de Domínios
      </h1>
      <p class="dashboard-subtitle">Gerencie domínios e configurações DNS do seu hotel</p>
    </div>

    <!-- Domínio Atual -->
    <div class="current-domain-card mb-4">
      <div class="domain-header">
        <div class="domain-icon">
          <i class="fas fa-link"></i>
        </div>
        <div class="domain-info">
          <h3 class="domain-title">Domínio Atual</h3>
          <p class="domain-url">{{ currentDomain }}</p>
        </div>
      </div>
      <div class="domain-actions">
        <button @click="showChangeDomainModal" class="btn-galaxy-primary">
          <i class="fas fa-exchange-alt"></i>
          Trocar Domínio
        </button>
      </div>
    </div>

    <!-- Gerenciamento de DNS -->
    <div class="action-card">
      <div class="action-header">
        <div class="action-icon">
          <i class="fas fa-network-wired"></i>
        </div>
        <div class="action-info">
          <h3 class="action-title">Gerenciamento de DNS</h3>
          <p class="action-description">Configure os registros DNS para o seu domínio</p>
        </div>
        <button @click="showAddDnsModal" class="btn-galaxy-primary">
          <i class="fas fa-plus"></i>
          Adicionar Registro
        </button>
      </div>
      <div class="action-content">

        <div class="dns-records">
        <div v-for="record in dnsRecords" :key="record.id" class="dns-record">
          <div class="record-info">
            <div class="record-type">{{ record.type }}</div>
            <div class="record-name">{{ record.name }}</div>
            <div class="record-value">{{ record.value }}</div>
          </div>
          <div class="record-actions">
            <button @click="editDnsRecord(record)" class="btn btn-sm btn-warning" title="Editar">
              <i class="fas fa-edit"></i>
            </button>
            <button @click="deleteDnsRecord(record)" class="btn btn-sm btn-danger" title="Excluir">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>

    <!-- Modal de Troca de Domínio -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="changeDomainModal.isOpen" class="modal-overlay" @click.self="closeChangeDomainModal">
          <div class="modal-container">
            <div class="modal-card" @click.stop>
              <div class="modal-header">
                <h3 class="modal-title">
                  <i class="fas fa-globe"></i>
                  Trocar Domínio
                </h3>
                <button @click="closeChangeDomainModal" class="btn-close">
                  <i class="fas fa-times"></i>
                </button>
              </div>

              <form @submit.prevent="handleChangeDomain" class="modal-body">
              <div class="form-row">
                <div class="form-group">
                  <label for="newDomain" class="form-label">
                    <i class="fas fa-globe"></i> Novo Domínio *
                  </label>
                  <input
                    id="newDomain"
                    type="text"
                    class="form-input"
                    v-model="newDomain"
                    placeholder="exemplo.com"
                    required
                  >
                  <small class="form-hint">Não inclua http:// ou https://</small>
                </div>
              </div>

              <div class="form-actions">
                <button type="button" @click="closeChangeDomainModal" class="btn-secondary">
                  <i class="fas fa-times"></i> Cancelar
                </button>
                <button type="submit" :disabled="changingDomain" class="btn-primary">
                  <i v-if="changingDomain" class="fas fa-spinner fa-spin"></i>
                  <i v-else class="fas fa-exchange-alt"></i>
                  Trocar Domínio
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      </Transition>
    </Teleport>

    <!-- Modal de DNS -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="dnsModal.isOpen" class="modal-overlay" @click.self="closeDnsModal">
          <div class="modal-container">
            <div class="modal-card" @click.stop>
              <div class="modal-header">
                <h3 class="modal-title">
                  <i class="fas fa-network-wired"></i>
                  {{ dnsModal.isEdit ? 'Editar Registro DNS' : 'Adicionar Registro DNS' }}
                </h3>
                <button @click="closeDnsModal" class="btn-close">
                  <i class="fas fa-times"></i>
                </button>
              </div>

              <form @submit.prevent="handleDnsRecord" class="modal-body">
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label">
                      <i class="fas fa-list"></i>
                      Tipo *
                    </label>
                    <div class="custom-select-wrapper">
                      <div
                        class="custom-select"
                        data-select="dnsType"
                        @click="toggleSelect('dnsType')"
                        :class="{ 'open': selectOpen.dnsType }"
                      >
                        <div class="custom-select-value">
                          <span v-if="!dnsForm.type" class="placeholder">Selecione um tipo...</span>
                          <span v-else class="selected-value">{{ dnsForm.type }}</span>
                        </div>
                        <div class="custom-select-arrow">
                          <i class="fas fa-chevron-down" :class="{ 'rotated': selectOpen.dnsType }"></i>
                        </div>
                      </div>
                      <div class="custom-select-dropdown" v-show="selectOpen.dnsType">
                        <div
                          class="custom-select-option"
                          v-for="type in dnsTypes"
                          :key="type.value"
                          @click="selectOption('dnsType', type.value)"
                          :class="{ 'selected': dnsForm.type === type.value }"
                        >
                          {{ type.label }}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label for="dnsName" class="form-label">Nome *</label>
                    <input
                      id="dnsName"
                      type="text"
                      class="form-input"
                      v-model="dnsForm.name"
                      placeholder="@ ou subdomain"
                      required
                    >
                    <small class="form-hint">Use @ para o domínio raiz</small>
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label for="dnsValue" class="form-label">Valor *</label>
                    <input
                      id="dnsValue"
                      type="text"
                      class="form-input"
                      v-model="dnsForm.value"
                      placeholder="Endereço IP ou domínio"
                      required
                    >
                    <small class="form-hint">Endereço IP para A, domínio para CNAME/MX</small>
                  </div>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label">
                      <i class="fas fa-clock"></i>
                      TTL
                    </label>
                    <div class="custom-select-wrapper">
                      <div
                        class="custom-select"
                        data-select="dnsTtl"
                        @click="toggleSelect('dnsTtl')"
                        :class="{ 'open': selectOpen.dnsTtl }"
                      >
                        <div class="custom-select-value">
                          <span v-if="!dnsForm.ttl" class="placeholder">Selecione um TTL...</span>
                          <span v-else class="selected-value">{{ getTtlLabel(dnsForm.ttl) }}</span>
                        </div>
                        <div class="custom-select-arrow">
                          <i class="fas fa-chevron-down" :class="{ 'rotated': selectOpen.dnsTtl }"></i>
                        </div>
                      </div>
                      <div class="custom-select-dropdown" v-show="selectOpen.dnsTtl">
                        <div
                          class="custom-select-option"
                          v-for="ttl in ttlOptions"
                          :key="ttl.value"
                          @click="selectOption('dnsTtl', ttl.value)"
                          :class="{ 'selected': dnsForm.ttl === ttl.value }"
                        >
                          {{ ttl.label }}
                        </div>
                      </div>
                    </div>
                    <small class="form-hint">Tempo de vida do registro DNS</small>
                  </div>
                </div>

                <div class="form-actions">
                  <button type="button" @click="closeDnsModal" class="btn-secondary">
                    <i class="fas fa-times"></i> Cancelar
                  </button>
                  <button type="submit" :disabled="savingDns" class="btn-primary">
                    <i v-if="savingDns" class="fas fa-spinner fa-spin"></i>
                    <i v-else class="fas fa-save"></i>
                    {{ dnsModal.isEdit ? 'Salvar' : 'Adicionar' }}
                  </button>
                </div>
        </form>
      </div>
    </div>
    </div>
      </Transition>
    </Teleport>

    <!-- Modal de Confirmação -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="confirmModal.isOpen" class="modal-overlay" @click.self="closeConfirmModal">
          <div class="modal-container">
            <div class="modal-card" @click.stop>
              <div class="modal-header">
                <h3 class="modal-title">
                  <i :class="getConfirmIcon(confirmModal.type)"></i>
                  {{ confirmModal.title }}
                </h3>
                <button @click="closeConfirmModal" class="btn-close">
                  <i class="fas fa-times"></i>
                </button>
              </div>

              <div class="modal-body">
                <p class="modal-description">{{ confirmModal.message }}</p>
                <p v-if="confirmModal.action === 'delete_dns'" class="modal-description-secondary">
                  Esta ação não pode ser desfeita. O registro DNS será removido permanentemente do seu domínio.
                </p>

                <div class="form-actions">
                  <button v-if="confirmModal.showCancel" type="button" @click="closeConfirmModal" class="btn-secondary">
                    <i class="fas fa-times"></i> Cancelar
                  </button>
                  <button @click="handleConfirmAction" class="btn-primary">
                    <i class="fas fa-check"></i> Confirmar
                  </button>
                </div>
        </div>
      </div>
    </div>
    </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'
import axios from 'axios'

const { success, error } = useToast()

// Domain Information
const currentDomain = ref('hotel-exemplo.com')

// DNS Records
const dnsRecords = ref([
  {
    id: 1,
    type: 'A',
    name: '@',
    value: '192.168.1.100',
    ttl: 3600
  },
  {
    id: 2,
    type: 'CNAME',
    name: 'www',
    value: '@',
    ttl: 3600
  },
  {
    id: 3,
    type: 'MX',
    name: '@',
    value: 'mail.hotel-exemplo.com',
    ttl: 3600
  }
])

// Modals
const changeDomainModal = ref({
  isOpen: false
})

const dnsModal = ref({
  isOpen: false,
  isEdit: false
})

const confirmModal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false,
  action: '' as string
})

// Forms
const newDomain = ref('')
const changingDomain = ref(false)

const dnsForm = ref({
  id: 0,
  type: 'A',
  name: '',
  value: '',
  ttl: '3600'
})

const savingDns = ref(false)

// Custom Select States
const selectOpen = ref({
  dnsType: false,
  dnsTtl: false
})

// DNS Types Options
const dnsTypes = ref([
  { value: 'A', label: 'A' },
  { value: 'AAAA', label: 'AAAA' },
  { value: 'CNAME', label: 'CNAME' },
  { value: 'MX', label: 'MX' },
  { value: 'TXT', label: 'TXT' }
])

// TTL Options
const ttlOptions = ref([
  { value: '300', label: '5 minutos' },
  { value: '3600', label: '1 hora' },
  { value: '86400', label: '1 dia' }
])

// Loading state
const loading = ref(false)

// Domain Management
const showChangeDomainModal = () => {
  changeDomainModal.value.isOpen = true
}

// Generic modal close with animation

const closeChangeDomainModal = () => {
  changeDomainModal.value.isOpen = false
  newDomain.value = ''
}

const handleChangeDomain = async () => {
  if (!newDomain.value.trim()) return

  changingDomain.value = true

  try {
    // Buscar ID do servidor do usuário primeiro
    const serverResponse = await axios.get('/api/server-info')
    const serverId = serverResponse.data.data.server.id

    const response = await axios.patch('/domain', {
      domain: newDomain.value.trim()
    })

    if (response.data.success) {
      currentDomain.value = newDomain.value
      success('Domínio alterado com sucesso! Pode levar até 24h para propagar.')
      closeChangeDomainModal()
    } else {
      throw new Error(response.data.message || 'Erro ao alterar domínio')
    }
  } catch (err: any) {
    const errorMessage = err.response?.data?.message || err.message || 'Erro ao alterar domínio'
    error(errorMessage)
    console.error('Erro ao alterar domínio:', err)
  } finally {
    changingDomain.value = false
  }
}

// DNS Management
const showAddDnsModal = () => {
  dnsForm.value = {
    id: 0,
    type: 'A',
    name: '',
    value: '',
    ttl: '3600'
  }
  dnsModal.value = {
    isOpen: true,
    isEdit: false
  }
}

const editDnsRecord = (record: any) => {
  dnsForm.value = { ...record }
  dnsModal.value = {
    isOpen: true,
    isEdit: true
  }
}

const closeDnsModal = () => {
  dnsModal.value.isOpen = false
  dnsForm.value = {
    id: 0,
    type: 'A',
    name: '',
    value: '',
    ttl: '3600'
  }
}

const handleDnsRecord = async () => {
  savingDns.value = true

  try {
    if (dnsModal.value.isEdit) {
      // Por enquanto, apenas simular edição (HestiaCP não tem edição direta)
      // Seria necessário deletar e recriar o registro
      error('Edição de registros DNS não implementada ainda')
    } else {
      // Add new record
      await axios.post('/dns', {
        type: dnsForm.value.type,
        name: dnsForm.value.name,
        value: dnsForm.value.value,
        ttl: dnsForm.value.ttl
      })

      success('Registro DNS adicionado com sucesso!')
      closeDnsModal()
      await loadDomainData() // Recarregar dados
    }
  } catch (err) {
    error('Erro ao salvar registro DNS')
    console.error('Erro ao salvar DNS:', err)
  } finally {
    savingDns.value = false
  }
}

const deleteDnsRecord = (record: any) => {
  confirmModal.value = {
    isOpen: true,
    title: 'Excluir Registro DNS',
    message: `Tem certeza que deseja excluir o registro ${record.type} ${record.name}?`,
    type: 'confirm',
    showCancel: true,
    action: 'delete_dns',
    data: record
  }
}
  ;(confirmModal.value as any).record = record
}

// Modal de Confirmação
const showConfirmModal = (title: string, message: string, action: string, type: 'confirm' = 'confirm') => {
  confirmModal.value = {
    isOpen: true,
    title,
    message,
    type,
    showCancel: true,
    action
  }
}

const closeConfirmModal = () => {
  confirmModal.value.isOpen = false
  confirmModal.value.action = ''
}

// Custom Select Functions
const toggleSelect = (selectName: string) => {
  // Close all other selects
  Object.keys(selectOpen.value).forEach(key => {
    if (key !== selectName) {
      selectOpen.value[key as keyof typeof selectOpen.value] = false
    }
  })

  // Toggle the selected one
  const wasOpen = selectOpen.value[selectName as keyof typeof selectOpen.value]
  selectOpen.value[selectName as keyof typeof selectOpen.value] = !wasOpen

  // Calculate dropdown position if opening
  if (!wasOpen) {
    nextTick(() => {
      const selectEl = document.querySelector(`[data-select="${selectName}"]`) as HTMLElement
      if (selectEl) {
        const rect = selectEl.getBoundingClientRect()
        const dropdownWidth = rect.width
        const dropdownLeft = rect.left
        const dropdownTop = rect.bottom + 8

        selectEl.style.setProperty('--dropdown-width', `${dropdownWidth}px`)
        selectEl.style.setProperty('--dropdown-left', `${dropdownLeft}px`)
        selectEl.style.setProperty('--dropdown-top', `${dropdownTop}px`)
      }
    })
  }
}

const selectOption = (selectName: string, value: string) => {
  if (selectName === 'dnsType') {
    dnsForm.value.type = value
  } else if (selectName === 'dnsTtl') {
    dnsForm.value.ttl = value
  }
  selectOpen.value[selectName as keyof typeof selectOpen.value] = false
}

const getTtlLabel = (value: string) => {
  const option = ttlOptions.value.find(opt => opt.value === value)
  return option ? option.label : value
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

const handleConfirmAction = async () => {
  const action = confirmModal.value.action
  const record = (confirmModal.value as any).record

  if (action === 'delete_dns' && record) {
    try {
      await axios.delete(`/dns/${record.id}`)
      success('Registro DNS excluído com sucesso!')
      await loadDomainData() // Recarregar dados
    } catch (err) {
      error('Erro ao excluir registro DNS')
      console.error('Erro ao excluir DNS:', err)
    }
  }

  closeConfirmModal()
}

// Helper functions for confirm modal
const getConfirmIcon = (type: string) => {
  switch (type) {
    case 'error':
      return 'fas fa-exclamation-triangle'
    case 'warning':
      return 'fas fa-exclamation-circle'
    case 'success':
      return 'fas fa-check-circle'
    case 'info':
    default:
      return 'fas fa-info-circle'
  }
}

const getConfirmIconClass = (type: string) => {
  switch (type) {
    case 'error':
      return 'icon-error'
    case 'warning':
      return 'icon-warning'
    case 'success':
      return 'icon-success'
    case 'info':
    default:
      return 'icon-info'
  }
}

// Load initial data
const loadDomainData = async () => {
  try {
    loading.value = true

    // Carregar informações do servidor (domínio atual)
    const serverResponse = await axios.get('/api/server-info')
    const server = serverResponse.data.data.server
    currentDomain.value = server.hotel_url

    // Carregar registros DNS
    const dnsResponse = await axios.get('/dns')
    dnsRecords.value = dnsResponse.data.data.records.map((record: any, index: number) => ({
      id: record.id || index,
      type: record.TYPE || record.type || 'A',
      name: record.RECORD || record.name || '',
      value: record.VALUE || record.value || '',
      ttl: record.TTL || record.ttl || '3600'
    }))

  } catch (err) {
    error('Erro ao carregar dados do domínio')
    console.error('Erro ao carregar dados do domínio:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadDomainData()
  document.addEventListener('click', handleClickOutside)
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

/* Current Domain Card */
.current-domain-card {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: all 0.3s ease;
}

.current-domain-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 40px rgba(168, 85, 247, 0.4);
  border-color: rgba(168, 85, 247, 0.5);
}

.domain-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.domain-icon {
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

.domain-info {
  flex: 1;
}

.domain-title {
  color: white;
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 4px 0;
}

.domain-url {
  color: #a855f7;
  font-size: 20px;
  font-weight: 700;
  margin: 0 0 4px 0;
}

.domain-status {
  display: inline-block;
  padding: 4px 8px;
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.status-active {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
}

.domain-actions {
  display: flex;
  gap: 12px;
}



.dns-records {
  display: grid;
  gap: 12px;
}

.dns-record {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(168, 85, 247, 0.2);
  border-radius: 12px;
  transition: all 0.3s ease;
}

.dns-record:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.4);
}

.record-info {
  display: flex;
  align-items: center;
  gap: 16px;
  flex: 1;
}

.record-type {
  width: 60px;
  padding: 4px 8px;
  background: rgba(168, 85, 247, 0.2);
  color: #a855f7;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
}

.record-name,
.record-value {
  color: white;
  font-size: 14px;
  font-weight: 500;
}

.record-value {
  color: rgba(255, 255, 255, 0.8);
  font-weight: 400;
}

.record-actions {
  display: flex;
  gap: 8px;
}


/* Forms */
.domain-form,
.dns-form {
  max-width: none;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-label {
  display: block;
  color: white;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 8px;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  outline: none;
  transition: all 0.3s ease;
}

.form-input:focus {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-help {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  margin-top: 4px;
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}


/* Responsividade */
@media (max-width: 1024px) {
  .current-domain-card {
    flex-direction: column;
    text-align: center;
    gap: 20px;
  }
}

@media (max-width: 768px) {
  .dashboard-title {
    font-size: 28px;
  }


  .dns-record {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .record-info {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    width: 100%;
  }

  .record-type {
    align-self: flex-start;
  }

  .form-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .domain-actions {
    justify-content: center;
  }

  .custom-modal-container {
    width: 95%;
    margin: 20px;
  }
}

@media (max-width: 480px) {
  .current-domain-card {
    padding: 20px;
  }

  .domain-header {
    flex-direction: column;
    gap: 12px;
  }


  .btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    text-decoration: none;
  }

  .btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }


  .btn-sm {
    padding: 8px 12px;
    font-size: 12px;
  }

  .btn-galaxy-primary {
    background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
    border: 1px solid rgba(168, 85, 247, 0.5);
    color: white;
    padding: 10px 20px;
    border-radius: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .btn-galaxy-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
  }

  .btn {
    width: 100%;
    justify-content: center;
  }

/* Modal buttons - Global scope for teleported modals */
:global(.btn-secondary),
:global(.btn-primary) {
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

:global(.btn-secondary) {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

:global(.btn-secondary:hover) {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

:global(.btn-primary) {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
  color: white;
  border: 1px solid rgba(168, 85, 247, 0.5);
}

:global(.btn-primary:hover:not(:disabled)) {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
}

:global(.btn-primary:disabled) {
  opacity: 0.6;
  cursor: not-allowed;
}

  .form-actions {
    flex-direction: column;
  }

  .custom-modal-footer {
    padding: 20px;
    flex-direction: column;
  }

  .custom-modal-header {
    padding: 16px;
  }

  .custom-modal-body {
    padding: 16px;
  }

  .custom-modal-footer {
    padding: 16px;
    flex-direction: column;
  }
}

/* Estilos para descrições do modal */
.modal-description {
  color: rgba(255, 255, 255, 0.95);
  font-size: 16px;
  line-height: 1.5;
  margin-bottom: 0;
}

.modal-description-secondary {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  margin-top: 8px;
  font-style: italic;
  line-height: 1.4;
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
  z-index: 1000;
  max-height: 200px;
  overflow-y: auto;
  animation: dropdownSlideIn 0.3s ease;
  width: var(--dropdown-width);
  left: var(--dropdown-left);
  top: var(--dropdown-top);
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


/* Transições do Modal */
.modal-enter-active {
  transition: opacity 0.3s ease;
}

.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-card {
  animation: modalSlideIn 0.3s ease;
}

.modal-leave-active .modal-card {
  animation: modalSlideOut 0.2s ease;
}

@keyframes modalSlideIn {
  from {
    transform: translateY(-50px) scale(0.9);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

@keyframes modalSlideOut {
  from {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
  to {
    transform: translateY(-50px) scale(0.9);
    opacity: 0;
  }
}

</style>
