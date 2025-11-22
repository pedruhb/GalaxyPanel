<template>
  <div class="audit-logs-page">
    <div class="page-header">
      <div class="header-content">
        <h1>Sistema de Auditoria</h1>
        <p>Monitore todas as ações realizadas no sistema</p>
      </div>
      <div class="header-actions">
        <Button
          label="Exportar"
          icon="pi pi-download"
          class="p-button-secondary"
          @click="exportAuditLogs"
          :loading="exporting"
        />
        <Button
          label="Relatório"
          icon="pi pi-chart-bar"
          class="p-button-help"
          @click="generateReport"
        />
      </div>
    </div>

    <!-- Estatísticas -->
    <div class="stats-grid" v-if="stats">
      <div class="stat-card">
        <div class="stat-icon">
          <i class="pi pi-eye"></i>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.total_entries }}</div>
          <div class="stat-label">Total de Entradas</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon warning">
          <i class="pi pi-exclamation-triangle"></i>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.entries_today }}</div>
          <div class="stat-label">Hoje</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon success">
          <i class="pi pi-check-circle"></i>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stats.entries_this_week }}</div>
          <div class="stat-label">Esta Semana</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon danger">
          <i class="pi pi-times-circle"></i>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ suspiciousCount }}</div>
          <div class="stat-label">Atividades Suspeitas</div>
        </div>
      </div>
    </div>

    <!-- Filtros -->
    <div class="filters-section">
      <div class="p-field">
        <label for="search">Buscar</label>
        <InputText
          id="search"
          v-model="filters.search"
          placeholder="Buscar por descrição, usuário..."
          @input="debouncedSearch"
        />
      </div>

      <div class="p-field">
        <label for="user_type">Tipo de Usuário</label>
        <Dropdown
          id="user_type"
          v-model="filters.user_type"
          :options="userTypeOptions"
          option-label="label"
          option-value="value"
          placeholder="Todos os tipos"
          show-clear
          @change="applyFilters"
        />
      </div>

      <div class="p-field">
        <label for="severity">Severidade</label>
        <Dropdown
          id="severity"
          v-model="filters.severity"
          :options="severityOptions"
          option-label="label"
          option-value="value"
          placeholder="Todas as severidades"
          show-clear
          @change="applyFilters"
        />
      </div>

      <div class="p-field">
        <label for="action">Ação</label>
        <Dropdown
          id="action"
          v-model="filters.action"
          :options="actionOptions"
          option-label="label"
          option-value="value"
          placeholder="Todas as ações"
          show-clear
          @change="applyFilters"
        />
      </div>

      <div class="p-field">
        <label for="date_from">Data Inicial</label>
        <Calendar
          id="date_from"
          v-model="filters.date_from"
          date-format="yy-mm-dd"
          placeholder="Selecione a data"
          @date-select="applyFilters"
        />
      </div>

      <div class="p-field">
        <label for="date_to">Data Final</label>
        <Calendar
          id="date_to"
          v-model="filters.date_to"
          date-format="yy-mm-dd"
          placeholder="Selecione a data"
          @date-select="applyFilters"
        />
      </div>
    </div>

    <!-- Tabela de Logs -->
    <div class="logs-table">
      <DataTable
        :value="auditLogs"
        :loading="loading"
        :paginator="true"
        :rows="filters.limit"
        :total-records="totalRecords"
        :lazy="true"
        @page="onPage($event)"
        @sort="onSort($event)"
        sort-field="created_at"
        :sort-order="-1"
        responsive-layout="scroll"
      >
        <template #empty>
          <div class="empty-state">
            <i class="pi pi-search"></i>
            <p>Nenhum log de auditoria encontrado</p>
          </div>
        </template>

        <Column field="created_at" header="Data/Hora" sortable style="width: 180px">
          <template #body="slotProps">
            <div class="date-cell">
              <div class="date">{{ formatDate(slotProps.data.created_at) }}</div>
              <div class="time">{{ formatTime(slotProps.data.created_at) }}</div>
            </div>
          </template>
        </Column>

        <Column field="user_name" header="Usuário" style="width: 150px">
          <template #body="slotProps">
            <div class="user-cell">
              <div class="user-name">{{ slotProps.data.user_name || 'Sistema' }}</div>
              <div class="user-type" :class="slotProps.data.user_type">
                {{ getUserTypeLabel(slotProps.data.user_type) }}
              </div>
            </div>
          </template>
        </Column>

        <Column field="action" header="Ação" style="width: 120px">
          <template #body="slotProps">
            <div class="action-cell">
              <span class="action-badge" :class="slotProps.data.action.toLowerCase()">
                {{ slotProps.data.action }}
              </span>
            </div>
          </template>
        </Column>

        <Column field="resource_type" header="Recurso" style="width: 100px">
          <template #body="slotProps">
            <div class="resource-cell">
              <span class="resource-badge" :class="slotProps.data.resource_type">
                {{ slotProps.data.resource_type }}
              </span>
            </div>
          </template>
        </Column>

        <Column field="description" header="Descrição">
          <template #body="slotProps">
            <div class="description-cell">
              <div class="description-text">{{ slotProps.data.description }}</div>
              <div v-if="slotProps.data.resource_name" class="resource-name">
                <strong>{{ slotProps.data.resource_name }}</strong>
              </div>
              <div v-if="slotProps.data.ip_address" class="ip-address">
                IP: {{ slotProps.data.ip_address }}
              </div>
            </div>
          </template>
        </Column>

        <Column field="severity" header="Severidade" style="width: 100px">
          <template #body="slotProps">
            <div class="severity-cell">
              <span class="severity-badge" :class="slotProps.data.severity">
                {{ getSeverityLabel(slotProps.data.severity) }}
              </span>
            </div>
          </template>
        </Column>

        <Column field="status" header="Status" style="width: 80px">
          <template #body="slotProps">
            <div class="status-cell">
              <span class="status-badge" :class="slotProps.data.status">
                <i :class="getStatusIcon(slotProps.data.status)"></i>
              </span>
            </div>
          </template>
        </Column>

        <Column header="Ações" style="width: 80px">
          <template #body="slotProps">
            <Button
              icon="pi pi-eye"
              class="p-button-rounded p-button-text p-button-sm"
              @click="viewAuditDetails(slotProps.data)"
              v-tooltip="'Ver detalhes'"
            />
          </template>
        </Column>
      </DataTable>
    </div>

    <!-- Modal de Detalhes -->
    <Dialog
      v-model:visible="showDetailsModal"
      modal
      header="Detalhes da Auditoria"
      :style="{ width: '600px' }"
    >
      <div v-if="selectedAudit" class="audit-details">
        <div class="detail-row">
          <label>Data/Hora:</label>
          <span>{{ formatDateTime(selectedAudit.created_at) }}</span>
        </div>

        <div class="detail-row">
          <label>Usuário:</label>
          <span>{{ selectedAudit.user_name || 'Sistema' }} ({{ getUserTypeLabel(selectedAudit.user_type) }})</span>
        </div>

        <div class="detail-row">
          <label>Ação:</label>
          <span>{{ selectedAudit.action }}</span>
        </div>

        <div class="detail-row">
          <label>Recurso:</label>
          <span>{{ selectedAudit.resource_type }} {{ selectedAudit.resource_id ? `(${selectedAudit.resource_id})` : '' }}</span>
        </div>

        <div v-if="selectedAudit.resource_name" class="detail-row">
          <label>Nome do Recurso:</label>
          <span>{{ selectedAudit.resource_name }}</span>
        </div>

        <div class="detail-row">
          <label>Descrição:</label>
          <span>{{ selectedAudit.description }}</span>
        </div>

        <div class="detail-row">
          <label>Severidade:</label>
          <span :class="'severity-text ' + selectedAudit.severity">{{ getSeverityLabel(selectedAudit.severity) }}</span>
        </div>

        <div class="detail-row">
          <label>Status:</label>
          <span :class="'status-text ' + selectedAudit.status">{{ getStatusLabel(selectedAudit.status) }}</span>
        </div>

        <div v-if="selectedAudit.ip_address" class="detail-row">
          <label>Endereço IP:</label>
          <span>{{ selectedAudit.ip_address }}</span>
        </div>

        <div v-if="selectedAudit.user_agent" class="detail-row">
          <label>User Agent:</label>
          <span class="user-agent">{{ selectedAudit.user_agent }}</span>
        </div>

        <div v-if="selectedAudit.old_values" class="detail-row">
          <label>Valores Anteriores:</label>
          <pre class="json-data">{{ JSON.stringify(selectedAudit.old_values, null, 2) }}</pre>
        </div>

        <div v-if="selectedAudit.new_values" class="detail-row">
          <label>Valores Novos:</label>
          <pre class="json-data">{{ JSON.stringify(selectedAudit.new_values, null, 2) }}</pre>
        </div>

        <div v-if="selectedAudit.metadata" class="detail-row">
          <label>Metadados:</label>
          <pre class="json-data">{{ JSON.stringify(selectedAudit.metadata, null, 2) }}</pre>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { useToast } from 'primevue/usetoast'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import Calendar from 'primevue/calendar'
import Dialog from 'primevue/dialog'
import { auditService } from '@/services/auditService'

const toast = useToast()

// Estado reativo
const loading = ref(false)
const exporting = ref(false)
const showDetailsModal = ref(false)
const selectedAudit = ref(null)
const auditLogs = ref([])
const totalRecords = ref(0)
const stats = ref(null)
const suspiciousCount = ref(0)

// Filtros
const filters = reactive({
  search: '',
  user_type: null,
  severity: null,
  action: null,
  date_from: null,
  date_to: null,
  page: 1,
  limit: 50,
  sort_by: 'created_at',
  sort_order: 'desc'
})

// Opções para dropdowns
const userTypeOptions = [
  { label: 'Administrador', value: 'admin' },
  { label: 'Revendedor', value: 'reseller' },
  { label: 'Usuário', value: 'user' }
]

const severityOptions = [
  { label: 'Baixa', value: 'low' },
  { label: 'Média', value: 'medium' },
  { label: 'Alta', value: 'high' },
  { label: 'Crítica', value: 'critical' }
]

const actionOptions = ref([])

// Métodos
const loadAuditLogs = async () => {
  try {
    loading.value = true

    const params = {
      ...filters,
      date_from: filters.date_from ? filters.date_from.toISOString().split('T')[0] : null,
      date_to: filters.date_to ? filters.date_to.toISOString().split('T')[0] : null
    }

    const response = await auditService.getAuditLogs(params)

    auditLogs.value = response.data.entries
    totalRecords.value = response.data.total

    // Atualizar opções de ação dinamicamente
    if (response.data.stats?.by_action) {
      actionOptions.value = Object.keys(response.data.stats.by_action)
        .map(action => ({ label: action, value: action }))
        .sort((a, b) => a.label.localeCompare(b.label))
    }
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar logs de auditoria',
      life: 3000
    })
  } finally {
    loading.value = false
  }
}

const loadStats = async () => {
  try {
    const response = await auditService.getStats()
    stats.value = response.data

    // Contar atividades suspeitas
    suspiciousCount.value = (stats.value.suspicious_activity || []).length
  } catch (error) {
    console.error('Erro ao carregar estatísticas:', error)
  }
}

const applyFilters = () => {
  filters.page = 1
  loadAuditLogs()
}

const debouncedSearch = (() => {
  let timeout
  return () => {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      applyFilters()
    }, 500)
  }
})()

const onPage = (event) => {
  filters.page = event.page + 1
  filters.limit = event.rows
  loadAuditLogs()
}

const onSort = (event) => {
  filters.sort_by = event.sortField
  filters.sort_order = event.sortOrder === 1 ? 'asc' : 'desc'
  loadAuditLogs()
}

const viewAuditDetails = (audit) => {
  selectedAudit.value = audit
  showDetailsModal.value = true
}

const exportAuditLogs = async () => {
  try {
    exporting.value = true

    const params = {
      ...filters,
      date_from: filters.date_from ? filters.date_from.toISOString().split('T')[0] : null,
      date_to: filters.date_to ? filters.date_to.toISOString().split('T')[0] : null
    }

    const response = await auditService.exportAuditLogs(params)

    // Criar blob e download
    const blob = new Blob([JSON.stringify(response.data, null, 2)], {
      type: 'application/json'
    })

    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit_logs_${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)

    toast.add({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Logs exportados com sucesso',
      life: 3000
    })
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao exportar logs',
      life: 3000
    })
  } finally {
    exporting.value = false
  }
}

const generateReport = () => {
  // Implementar geração de relatório
  toast.add({
    severity: 'info',
    summary: 'Em desenvolvimento',
    detail: 'Funcionalidade de relatório em desenvolvimento',
    life: 3000
  })
}

// Métodos auxiliares
const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('pt-BR')
}

const formatTime = (dateString) => {
  return new Date(dateString).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const formatDateTime = (dateString) => {
  return new Date(dateString).toLocaleString('pt-BR')
}

const getUserTypeLabel = (type) => {
  const labels = {
    admin: 'Admin',
    reseller: 'Revendedor',
    user: 'Usuário'
  }
  return labels[type] || type
}

const getSeverityLabel = (severity) => {
  const labels = {
    low: 'Baixa',
    medium: 'Média',
    high: 'Alta',
    critical: 'Crítica'
  }
  return labels[severity] || severity
}

const getStatusLabel = (status) => {
  const labels = {
    success: 'Sucesso',
    failed: 'Falhou',
    warning: 'Aviso'
  }
  return labels[status] || status
}

const getStatusIcon = (status) => {
  const icons = {
    success: 'pi pi-check',
    failed: 'pi pi-times',
    warning: 'pi pi-exclamation-triangle'
  }
  return icons[status] || 'pi pi-question'
}

// Inicialização
onMounted(() => {
  loadStats()
  loadAuditLogs()
})
</script>

<style scoped>
.audit-logs-page {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 30px;
}

.header-content h1 {
  margin: 0 0 5px 0;
  font-size: 28px;
  font-weight: 600;
}

.header-content p {
  margin: 0;
  color: #666;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  gap: 15px;
}

.stat-icon {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0f0f0;
  color: #666;
  font-size: 20px;
}

.stat-icon.warning {
  background: #fff3cd;
  color: #856404;
}

.stat-icon.success {
  background: #d4edda;
  color: #155724;
}

.stat-icon.danger {
  background: #f8d7da;
  color: #721c24;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 5px;
}

.stat-label {
  color: #666;
  font-size: 14px;
}

.filters-section {
  background: white;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

.p-field {
  display: flex;
  flex-direction: column;
}

.p-field label {
  margin-bottom: 5px;
  font-weight: 500;
  color: #333;
}

.logs-table {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.empty-state {
  text-align: center;
  padding: 40px;
  color: #666;
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 10px;
  display: block;
}

.date-cell {
  text-align: center;
}

.date {
  font-weight: 500;
}

.time {
  font-size: 12px;
  color: #666;
}

.user-cell {
  text-align: center;
}

.user-name {
  font-weight: 500;
}

.user-type {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 10px;
  margin-top: 2px;
  display: inline-block;
}

.user-type.admin {
  background: #e3f2fd;
  color: #1976d2;
}

.user-type.reseller {
  background: #f3e5f5;
  color: #7b1fa2;
}

.user-type.user {
  background: #e8f5e8;
  color: #388e3c;
}

.action-cell {
  text-align: center;
}

.action-badge {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
}

.action-badge.login {
  background: #e3f2fd;
  color: #1976d2;
}

.action-badge.create {
  background: #e8f5e8;
  color: #388e3c;
}

.action-badge.update {
  background: #fff3e0;
  color: #f57c00;
}

.action-badge.delete {
  background: #ffebee;
  color: #d32f2f;
}

.resource-cell {
  text-align: center;
}

.resource-badge {
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 500;
  text-transform: capitalize;
  background: #f5f5f5;
  color: #333;
}

.description-cell {
  max-width: 300px;
}

.description-text {
  margin-bottom: 5px;
}

.resource-name {
  font-size: 12px;
  color: #666;
  margin-bottom: 3px;
}

.ip-address {
  font-size: 11px;
  color: #999;
  font-family: monospace;
}

.severity-cell {
  text-align: center;
}

.severity-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
}

.severity-badge.low {
  background: #e8f5e8;
  color: #2e7d32;
}

.severity-badge.medium {
  background: #fff3e0;
  color: #f57c00;
}

.severity-badge.high {
  background: #fff3cd;
  color: #856404;
}

.severity-badge.critical {
  background: #f8d7da;
  color: #721c24;
}

.status-cell {
  text-align: center;
}

.status-badge {
  padding: 6px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.status-badge.success {
  background: #d4edda;
  color: #155724;
}

.status-badge.failed {
  background: #f8d7da;
  color: #721c24;
}

.status-badge.warning {
  background: #fff3cd;
  color: #856404;
}

.audit-details {
  max-height: 60vh;
  overflow-y: auto;
}

.detail-row {
  display: flex;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 1px solid #f0f0f0;
}

.detail-row:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.detail-row label {
  font-weight: 600;
  min-width: 140px;
  color: #333;
  flex-shrink: 0;
}

.detail-row span {
  flex: 1;
  word-break: break-word;
}

.severity-text.critical,
.severity-text.high {
  font-weight: 600;
  color: #d32f2f;
}

.severity-text.medium {
  color: #f57c00;
}

.severity-text.low {
  color: #388e3c;
}

.status-text.success {
  color: #388e3c;
  font-weight: 500;
}

.status-text.failed {
  color: #d32f2f;
  font-weight: 500;
}

.status-text.warning {
  color: #f57c00;
  font-weight: 500;
}

.user-agent {
  font-family: monospace;
  font-size: 12px;
  background: #f8f9fa;
  padding: 5px;
  border-radius: 3px;
  word-break: break-all;
}

.json-data {
  background: #f8f9fa;
  padding: 10px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 12px;
  max-height: 200px;
  overflow-y: auto;
  white-space: pre-wrap;
  border: 1px solid #dee2e6;
}
</style>
