<template>
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Planos de Revendedores</h6>
            <p class="text-muted card-sub-title">Gerencie os planos disponíveis para revendedores.</p>
          </div>
          <button class="btn ripple btn-main-primary mb-4">
            <i class="fas fa-plus mr-2"></i>
            Adicionar Plano
          </button>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Espaço (MB)</th>
                  <th>Máx. Servidores</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Plano Basic</td>
                  <td>1024</td>
                  <td>5</td>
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
// Página básica de planos de revendedores
</script>
