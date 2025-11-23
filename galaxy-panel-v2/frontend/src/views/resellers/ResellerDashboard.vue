<template>
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Dashboard do Revendedor</h6>
            <p class="text-muted card-sub-title">Bem-vindo ao seu painel de revendedor.</p>
          </div>

          <div class="alert alert-info">
            <i class="fas fa-info-circle mr-2"></i>
            Esta é uma página básica do dashboard do revendedor. O sistema completo será implementado no backend.
          </div>

          <div class="row">
            <div class="col-md-4">
              <div class="card-item">
                <div class="card-item-icon card-icon">
                  <i class="fas fa-server text-primary"></i>
                </div>
                <div class="card-item-title mb-2">
                  <label class="main-content-label tx-13 font-weight-bold mb-1">Servidores</label>
                </div>
                <div class="card-item-body">
                  <div class="card-item-stat">
                    <h4 class="font-weight-bold">3</h4>
                  </div>
                </div>
              </div>
            </div>

            <div class="col-md-4">
              <div class="card-item">
                <div class="card-item-icon card-icon">
                  <i class="fas fa-users text-success"></i>
                </div>
                <div class="card-item-title mb-2">
                  <label class="main-content-label tx-13 font-weight-bold mb-1">Clientes</label>
                </div>
                <div class="card-item-body">
                  <div class="card-item-stat">
                    <h4 class="font-weight-bold">15</h4>
                  </div>
                </div>
              </div>
            </div>

            <div class="col-md-4">
              <div class="card-item">
                <div class="card-item-icon card-icon">
                  <i class="fas fa-dollar-sign text-warning"></i>
                </div>
                <div class="card-item-title mb-2">
                  <label class="main-content-label tx-13 font-weight-bold mb-1">Receita</label>
                </div>
                <div class="card-item-body">
                  <div class="card-item-stat">
                    <h4 class="font-weight-bold">R$ 450</h4>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Dashboard básico do revendedor
</script>

<style scoped>
.main-content-label {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 0.25rem;
}

.card-sub-title {
  font-size: 13px;
  color: #64748b;
  margin-bottom: 1rem;
}

.alert {
  padding: 12px 16px;
  margin-bottom: 20px;
  border: 1px solid transparent;
  border-radius: 4px;
}

.alert-info {
  color: #0c5460;
  background-color: #d1ecf1;
  border-color: #bee5eb;
}

.text-primary {
  color: #6259ca !important;
}

.text-success {
  color: #10b981 !important;
}

.text-warning {
  color: #f59e0b !important;
}

.mr-2 {
  margin-right: 0.5rem;
}

.card-item {
  background: white;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
}

.card-item-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  background: rgba(98, 89, 202, 0.1);
}

.card-item-title {
  flex: 1;
}

.card-item-body {
  text-align: right;
}

.card-item-stat h4 {
  font-size: 24px;
  font-weight: bold;
  color: #6259ca;
  margin: 0;
}

.tx-13 {
  font-size: 13px;
}

.font-weight-bold {
  font-weight: bold;
}

.mb-1 {
  margin-bottom: 0.25rem;
}

.mb-2 {
  margin-bottom: 0.5rem;
}
</style>
