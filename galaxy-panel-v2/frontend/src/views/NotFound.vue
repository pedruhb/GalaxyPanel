<template>
  <div class="error-page">
    <div class="container">
      <div class="row justify-content-center">
        <div class="col-lg-6 col-md-8">
          <div class="card">
            <div class="card-body text-center">
              <div class="display-1 text-primary mb-4">
                4<i class="fas fa-rocket text-warning"></i>4
              </div>
              <h1 class="h3 mb-3">Página Não Encontrada</h1>
              <p class="text-muted mb-4">
                A página que você está procurando não existe ou foi movida.
              </p>
              <router-link to="/admin/dashboard" class="btn btn-main-primary">
                <i class="fas fa-home mr-2"></i>
                Voltar ao Dashboard
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Página 404 - Not Found
</script>

<style scoped>
.error-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  background: #eaedf7;
}

.container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 15px;
}

.row {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -15px;
}

.justify-content-center {
  justify-content: center;
}

.col-lg-6 {
  flex: 0 0 50%;
  max-width: 50%;
  padding: 0 15px;
}

.col-md-8 {
  flex: 0 0 66.666667%;
  max-width: 66.666667%;
}

.card {
  border: none;
  border-radius: 8px;
  box-shadow: 0 10px 30px 0 rgba(24, 28, 33, 0.1);
}

.card-body {
  padding: 2rem;
}

.display-1 {
  font-size: 5rem;
  font-weight: 300;
  line-height: 1;
}

.text-primary {
  color: #6259ca !important;
}

.text-warning {
  color: #f59e0b !important;
}

.mb-4 {
  margin-bottom: 1.5rem;
}

.mb-3 {
  margin-bottom: 1rem;
}

.h3 {
  font-size: 1.75rem;
  font-weight: 500;
}

.text-muted {
  color: #6c757d;
}

.mr-2 {
  margin-right: 0.5rem;
}

@media (max-width: 768px) {
  .col-lg-6, .col-md-8 {
    flex: 0 0 100%;
    max-width: 100%;
  }
}
</style>
