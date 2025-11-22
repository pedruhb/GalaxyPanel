<template>
  <div class="main-footer text-center">
    <div class="container">
      <div class="row row-sm">
        <div class="col-md-12">
          <span>
            Copyright © {{ currentYear }}
            <a href="#">{{ appTitle }}</a>.
            Criado com ❤️ por <a href="https://discord.gg/xeK9EBrnaR" target="_blank">PHB</a>
            Todos os direitos reservados
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const currentYear = computed(() => new Date().getFullYear())
const appTitle = computed(() => import.meta.env.VITE_APP_TITLE || 'GalaxyPanel')
</script>

<style scoped>
.main-footer {
  background: #f8f9fa;
  border-top: 1px solid #dee2e6;
  padding: 20px 0;
  margin-top: auto;
}

.main-footer span {
  color: #6c757d;
  font-size: 14px;
}

.main-footer a {
  color: #007bff;
  text-decoration: none;
}

.main-footer a:hover {
  text-decoration: underline;
}
</style>
