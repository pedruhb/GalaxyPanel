<template>
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Lista de Revendedores</h6>
            <p class="text-muted card-sub-title">Gerencie os revendedores do sistema.</p>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Usuário</th>
                  <th>Email</th>
                  <th>Servidores</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="reseller in resellers" :key="reseller.id">
                  <td>{{ reseller.usuario }}</td>
                  <td>{{ reseller.email }}</td>
                  <td>{{ reseller.servidores_count }}</td>
                  <td><span class="badge badge-success">Ativo</span></td>
                  <td>
                    <button class="btn-action">Editar</button>
                  </td>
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

const resellers = ref([])

onMounted(() => {
  resellers.value = [
    { id: 1, usuario: 'revendedor1', email: 'rev1@email.com', servidores_count: 5 }
  ]
})
</script>
