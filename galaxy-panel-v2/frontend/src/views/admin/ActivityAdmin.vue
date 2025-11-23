<template>
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Logs de Atividade - Admin</h6>
            <p class="text-muted card-sub-title">Visualize todas as atividades dos administradores.</p>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Admin</th>
                  <th>Ação</th>
                  <th>Data/Hora</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="log in logs" :key="log.id">
                  <td>{{ log.admin }}</td>
                  <td>{{ log.acao }}</td>
                  <td>{{ log.data }}</td>
                  <td>{{ log.ip }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

const logs = ref([])

onMounted(() => {
  logs.value = [
    { id: 1, admin: 'admin', acao: 'Criou servidor Galaxy Hotel', data: '23/11/2025 10:30', ip: '192.168.1.1' }
  ]
})
</script>
