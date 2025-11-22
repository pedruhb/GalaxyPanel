<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-12">
        <!-- Informações do Plano -->
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Meu Plano de Revendedor</h4>
          </div>
          <div class="card-body">
            <div v-if="dashboard" class="p-grid">
              <div class="p-col-12 p-md-4">
                <div class="plan-card">
                  <h5>{{ dashboard.limits.plan.name }}</h5>
                  <p class="plan-description">{{ dashboard.limits.plan.description }}</p>
                  <div class="plan-price">R$ {{ dashboard.limits.plan.price.toFixed(2) }}/mês</div>
                </div>
              </div>

              <div class="p-col-12 p-md-8">
                <div class="p-grid">
                  <div class="p-col-12 p-md-6">
                    <div class="usage-card">
                      <div class="usage-title">Hotéis Criados</div>
                      <div class="usage-value">
                        {{ dashboard.account.used_hotels }}/{{ dashboard.limits.plan.max_hotels }}
                      </div>
                      <ProgressBar
                        :value="(dashboard.account.used_hotels / dashboard.limits.plan.max_hotels) * 100"
                        :showValue="false"
                        :class="getProgressClass(dashboard.account.used_hotels, dashboard.limits.plan.max_hotels)"
                      />
                      <div class="usage-text">
                        {{ dashboard.limits.plan.max_hotels - dashboard.account.used_hotels }} disponíveis
                      </div>
                    </div>
                  </div>

                  <div class="p-col-12 p-md-6">
                    <div class="usage-card">
                      <div class="usage-title">Espaço em Disco</div>
                      <div class="usage-value">
                        {{ formatBytes(dashboard.account.used_disk_space * 1024 * 1024) }}/{{ formatBytes(dashboard.limits.plan.max_disk_space * 1024 * 1024) }}
                      </div>
                      <ProgressBar
                        :value="(dashboard.account.used_disk_space / dashboard.limits.plan.max_disk_space) * 100"
                        :showValue="false"
                        :class="getProgressClass(dashboard.account.used_disk_space, dashboard.limits.plan.max_disk_space)"
                      />
                      <div class="usage-text">
                        {{ formatBytes((dashboard.limits.plan.max_disk_space - dashboard.account.used_disk_space) * 1024 * 1024) }} disponíveis
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="text-center">
              <i class="pi pi-spin pi-spinner" style="font-size: 2rem;"></i>
              <p>Carregando informações do plano...</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="row">
      <!-- Estatísticas Gerais -->
      <div class="col-12 col-md-8">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Estatísticas Gerais</h4>
          </div>
          <div class="card-body">
            <div class="p-grid">
              <div class="p-col-12 p-md-6">
                <div class="stats-card">
                  <div class="stats-number">{{ stats.total_resellers }}</div>
                  <div class="stats-label">Total de Revendedores</div>
                </div>
              </div>
              <div class="p-col-12 p-md-6">
                <div class="stats-card">
                  <div class="stats-number">{{ stats.active_resellers }}</div>
                  <div class="stats-label">Revendedores Ativos</div>
                </div>
              </div>
              <div class="p-col-12 p-md-6">
                <div class="stats-card">
                  <div class="stats-number">{{ stats.total_hotels_created }}</div>
                  <div class="stats-label">Hotéis Criados</div>
                </div>
              </div>
              <div class="p-col-12 p-md-6">
                <div class="stats-card">
                  <div class="stats-number">{{ formatBytes(stats.total_disk_used * 1024 * 1024) }}</div>
                  <div class="stats-label">Disco Utilizado</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Planos Disponíveis -->
      <div class="col-12 col-md-4">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Planos Disponíveis</h4>
          </div>
          <div class="card-body">
            <div v-for="plan in availablePlans" :key="plan.id" class="plan-option">
              <div class="plan-option-header">
                <h6>{{ plan.name }}</h6>
                <div class="plan-option-price">R$ {{ plan.price.toFixed(2) }}/mês</div>
              </div>
              <div class="plan-option-details">
                <small>Hotéis: {{ plan.max_hotels }}</small><br>
                <small>Disco: {{ formatBytes(plan.max_disk_space * 1024 * 1024) }}</small>
              </div>
              <div v-if="dashboard && plan.id === dashboard.account.plan_id" class="current-plan-badge">
                <Badge value="Plano Atual" severity="success" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Ações Rápidas -->
    <div class="row">
      <div class="col-12">
        <div class="card">
          <div class="card-header">
            <h4 class="card-title">Ações Rápidas</h4>
          </div>
          <div class="card-body">
            <div class="p-grid">
              <div class="p-col-12 p-md-3">
                <Button
                  label="Criar Novo Hotel"
                  icon="pi pi-plus"
                  class="p-button-success p-button-lg"
                  :disabled="!dashboard?.limits.can_create_hotel"
                  @click="$router.push('/hotels/create')"
                  style="width: 100%;"
                />
              </div>
              <div class="p-col-12 p-md-3">
                <Button
                  label="Gerenciar Hotéis"
                  icon="pi pi-list"
                  class="p-button-primary p-button-lg"
                  @click="$router.push('/hotels/list')"
                  style="width: 100%;"
                />
              </div>
              <div class="p-col-12 p-md-3">
                <Button
                  label="Ver Estatísticas"
                  icon="pi pi-chart-bar"
                  class="p-button-info p-button-lg"
                  @click="showStatsDialog = true"
                  style="width: 100%;"
                />
              </div>
              <div class="p-col-12 p-md-3">
                <Button
                  label="Suporte"
                  icon="pi pi-question-circle"
                  class="p-button-secondary p-button-lg"
                  @click="showSupportDialog = true"
                  style="width: 100%;"
                />
              </div>
            </div>

            <div v-if="dashboard && !dashboard.limits.can_create_hotel" class="p-mt-3 p-text-center">
              <div class="p-error-message">
                <i class="pi pi-exclamation-triangle"></i>
                <span>Limite de hotéis atingido. Atualize seu plano para criar mais hotéis.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Dialog Estatísticas Detalhadas -->
    <Dialog
      header="Estatísticas Detalhadas"
      v-model:visible="showStatsDialog"
      modal
      :style="{ width: '600px' }"
    >
      <div class="stats-details">
        <h6>Distribuição por Planos</h6>
        <div v-for="[planName, count] of Object.entries(stats.plans_usage)" :key="planName" class="stats-item">
          <span>{{ planName }}</span>
          <Badge :value="count.toString()" severity="info" />
        </div>
      </div>
    </Dialog>

    <!-- Dialog Suporte -->
    <Dialog
      header="Suporte ao Revendedor"
      v-model:visible="showSupportDialog"
      modal
      :style="{ width: '500px' }"
    >
      <div class="support-info">
        <p><strong>Precisa de ajuda?</strong></p>
        <p>Entre em contato com nosso suporte:</p>
        <ul>
          <li><strong>Email:</strong> suporte@galaxypanel.com</li>
          <li><strong>Discord:</strong> discord.gg/galaxypanel</li>
          <li><strong>WhatsApp:</strong> (11) 99999-9999</li>
        </ul>
        <p><strong>Horário de atendimento:</strong><br>
        Segunda a Sexta: 9h às 18h<br>
        Sábado: 9h às 12h</p>
      </div>
    </Dialog>

    <!-- Toast para mensagens -->
    <Toast />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import ProgressBar from 'primevue/progressbar'
import Badge from 'primevue/badge'
import Dialog from 'primevue/dialog'
import Toast from 'primevue/toast'

import { resellerService } from '@/services/resellerService'
import type { ResellerDashboard, ResellerPlan, ResellerStats } from '@/types'

const toast = useToast()
const router = useRouter()

// Estado
const dashboard = ref<ResellerDashboard | null>(null)
const stats = ref<ResellerStats>({
  total_plans: 0,
  active_plans: 0,
  total_resellers: 0,
  active_resellers: 0,
  total_hotels_created: 0,
  total_disk_used: 0,
  plans_usage: {}
})
const availablePlans = ref<ResellerPlan[]>([])
const showStatsDialog = ref(false)
const showSupportDialog = ref(false)

// Métodos
const loadDashboard = async () => {
  try {
    dashboard.value = await resellerService.getDashboard()
  } catch (error) {
    console.error('Erro ao carregar dashboard:', error)
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: 'Erro ao carregar informações do dashboard',
      life: 3000
    })
  }
}

const loadStats = async () => {
  try {
    const statsResult = await resellerService.getStats()
    if (statsResult) {
      stats.value = statsResult
    }
  } catch (error) {
    console.error('Erro ao carregar estatísticas:', error)
  }
}

const loadPlans = async () => {
  try {
    availablePlans.value = await resellerService.getPlans(true)
  } catch (error) {
    console.error('Erro ao carregar planos:', error)
  }
}

const getProgressClass = (used: number, max: number) => {
  const percentage = (used / max) * 100
  if (percentage >= 90) return 'progress-danger'
  if (percentage >= 75) return 'progress-warning'
  return 'progress-success'
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// Inicialização
onMounted(async () => {
  await Promise.all([
    loadDashboard(),
    loadStats(),
    loadPlans()
  ])
})
</script>

<style scoped>
.plan-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 1.5rem;
  border-radius: 8px;
  text-align: center;
}

.plan-card h5 {
  margin-bottom: 0.5rem;
  font-weight: bold;
}

.plan-description {
  font-size: 0.9rem;
  margin-bottom: 1rem;
  opacity: 0.9;
}

.plan-price {
  font-size: 1.5rem;
  font-weight: bold;
}

.usage-card {
  background: #f8f9fa;
  padding: 1.5rem;
  border-radius: 8px;
  border: 1px solid #e9ecef;
  text-align: center;
}

.usage-title {
  font-weight: 600;
  color: #495057;
  margin-bottom: 0.5rem;
}

.usage-value {
  font-size: 1.5rem;
  font-weight: bold;
  color: #007bff;
  margin-bottom: 1rem;
}

.usage-text {
  font-size: 0.875rem;
  color: #6c757d;
  margin-top: 0.5rem;
}

.stats-card {
  background: #fff;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 1.5rem;
  text-align: center;
  margin-bottom: 1rem;
}

.stats-number {
  font-size: 2rem;
  font-weight: bold;
  color: #495057;
}

.stats-label {
  color: #6c757d;
  font-size: 0.875rem;
  margin-top: 0.5rem;
}

.plan-option {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1rem;
  position: relative;
}

.plan-option-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.plan-option-header h6 {
  margin: 0;
  font-weight: bold;
}

.plan-option-price {
  font-weight: bold;
  color: #28a745;
}

.plan-option-details {
  color: #6c757d;
  font-size: 0.875rem;
}

.current-plan-badge {
  position: absolute;
  top: -10px;
  right: 10px;
}

.p-error-message {
  background: #f8d7da;
  color: #721c24;
  padding: 1rem;
  border-radius: 8px;
  border: 1px solid #f5c6cb;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.stats-details h6 {
  margin-bottom: 1rem;
  color: #495057;
}

.stats-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
  border-bottom: 1px solid #e9ecef;
}

.stats-item:last-child {
  border-bottom: none;
}

.support-info ul {
  padding-left: 1.5rem;
}

.support-info li {
  margin-bottom: 0.5rem;
}

.progress-danger :deep(.p-progressbar-value) {
  background: #dc3545;
}

.progress-warning :deep(.p-progressbar-value) {
  background: #ffc107;
}

.progress-success :deep(.p-progressbar-value) {
  background: #28a745;
}
</style>
